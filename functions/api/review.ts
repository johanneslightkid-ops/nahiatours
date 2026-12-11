import { verifyAdminRequest } from '../../shared/adminAuth';
import {
  MIN_TRANSCRIPT_WORDS,
  REVIEW_LIMITS,
  isReviewLocale,
  isReviewStyle,
  reviewThumbnail,
  wordCount,
  type GuestReviewDetails,
  type ReviewLocale,
  type ReviewMedia,
  type ReviewStyle,
} from '../../shared/guestReview';
import { generateAutomationText } from './ai';
import { MAX_AUDIO_BASE64_LENGTH, transcribeAudio } from './transcribe';
import { kvOf, loadTestimonials, storeTestimonials, type Testimonial } from './testimonials';
import { uploadToCloudinary } from './upload';
import {
  MIN_ARTICLE_WORDS,
  articleBlocker,
  enqueueReviewArticle,
  readQueue,
  writeReviewArticleNow,
} from '../../worker/reviewArticles';

/**
 * The guest review, step by step (src/components/review/GuestReviewWizard.tsx).
 *
 * A visitor has no password, and three of the steps cost money — Whisper per
 * minute of audio, the AI per draft, Cloudinary per file. So the wizard first
 * opens a REVIEW SESSION: a random id and token kept in KV for two days, which
 * every later step must present (X-Review-Session) and which carries its own
 * allowance — minutes of audio, AI drafts, files. One address may open a
 * handful of sessions a day. Nothing a session does publishes anything: the
 * review it finally submits waits, unapproved, like every other one.
 *
 * POST JSON { action }:
 *   start       → { session, can: { transcribe, upload, compose } }
 *   transcribe  { audio, language }                  → { text }
 *   compose     { transcript, style, rating, language, tourTitle? } → { review }
 *   submit      { name, email?, rating, review, style, language, transcript,
 *                 tourId?, tourTitle?, portrait?, media[], consent }
 * POST multipart (file, kind=portrait|media)          → { url, type, thumbnail }
 *
 * Admin (X-Admin-Password):
 *   jobs           → the article queue
 *   write-article  { id } → writes that review's article now
 */

const SESSION_TTL_SECONDS = 2 * 24 * 3600;
const FOLDER = 'guest-reviews';

interface ReviewSession {
  token: string;
  createdAt: string;
  audioSeconds: number;
  composes: number;
  uploads: number;
  submitted?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const fail = (error: string, status = 400) => json({ ok: false, error }, status);

const sessionKey = (id: string) => `review-session:${id}`;

const randomHex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const sha256 = async (text: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

/** Same length, every byte compared: a wrong token takes as long as a right one. */
const sameText = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const readSession = async (
  env: Record<string, any>,
  request: Request
): Promise<{ id: string; session: ReviewSession } | null> => {
  const header = request.headers.get('X-Review-Session') || '';
  const [id, token] = header.split(':');
  if (!id || !token || !/^[a-f0-9-]{36}$/.test(id)) return null;
  const raw = await kvOf(env).get(sessionKey(id));
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as ReviewSession;
    return sameText(session.token, token) ? { id, session } : null;
  } catch {
    return null;
  }
};

const saveSession = (env: Record<string, any>, id: string, session: ReviewSession) =>
  kvOf(env).put(sessionKey(id), JSON.stringify(session), { expirationTtl: SESSION_TTL_SECONDS });

const clean = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.replace(/\u0000/g, '').trim().slice(0, max) : '';

const cloudinaryReady = (env: Record<string, any>) =>
  !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

/** A URL this session's own uploads produced, and nothing else. */
const ownUpload = (env: Record<string, any>, sessionId: string, url: unknown): ReviewMedia | null => {
  if (typeof url !== 'string' || url.length > 600) return null;
  const cloud = String(env.CLOUDINARY_CLOUD_NAME || '').replace(/[^a-z0-9_-]/gi, '');
  const pattern = new RegExp(
    `^https://res\\.cloudinary\\.com/${cloud}/(image|video)/upload/(?:[^/?#]+/)*?${FOLDER}/${sessionId}/[^/?#]+$`
  );
  const match = cloud ? pattern.exec(url) : null;
  return match ? { url, type: match[1] === 'video' ? 'video' : 'image' } : null;
};

// ── Start ───────────────────────────────────────────────────────────────────

const start = async (env: Record<string, any>, request: Request) => {
  const kv = kvOf(env);
  const address = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const rateKey = `review-rate:${day}:${(await sha256(`${day}:${address}`)).slice(0, 24)}`;
  const count = Number((await kv.get(rateKey)) || 0);
  if (count >= REVIEW_LIMITS.sessionsPerDay) {
    return fail('Too many reviews started from this connection today. Please try again tomorrow.', 429);
  }
  await kv.put(rateKey, String(count + 1), { expirationTtl: 2 * 24 * 3600 });

  const id = crypto.randomUUID();
  const session: ReviewSession = {
    token: randomHex(24),
    createdAt: new Date().toISOString(),
    audioSeconds: 0,
    composes: 0,
    uploads: 0,
  };
  await saveSession(env, id, session);
  return json({
    ok: true,
    session: `${id}:${session.token}`,
    can: { transcribe: !!env.AI, upload: cloudinaryReady(env), compose: true },
    limits: { videoBytes: REVIEW_LIMITS.videoBytes, imageBytes: REVIEW_LIMITS.imageBytes, media: REVIEW_LIMITS.media },
  });
};

// ── Transcribe ──────────────────────────────────────────────────────────────

const transcribe = async (env: Record<string, any>, id: string, session: ReviewSession, body: any) => {
  if (!env.AI) return fail('Speech recognition is not available here. Please type instead.', 503);
  const audio = typeof body.audio === 'string' ? body.audio : '';
  if (!audio) return fail('No audio arrived.');
  if (audio.length > MAX_AUDIO_BASE64_LENGTH) return fail('That recording is too long. Record up to three minutes at a time.', 413);
  // 16 kHz, 16-bit mono WAV: 32 000 bytes a second.
  const seconds = Math.ceil((audio.length * 0.75) / 32000);
  if (session.audioSeconds + seconds > REVIEW_LIMITS.audioSeconds) {
    return fail('That is all the recording time for one review. Please type the rest.', 429);
  }
  // Counted before the call: a failed transcription still used Whisper.
  await saveSession(env, id, { ...session, audioSeconds: session.audioSeconds + seconds });
  try {
    const text = await transcribeAudio(env, audio, isReviewLocale(body.language) ? body.language : undefined);
    return json({ ok: true, text: text.slice(0, REVIEW_LIMITS.transcript) });
  } catch (error) {
    return fail(`Could not transcribe: ${error instanceof Error ? error.message : String(error)}`, 502);
  }
};

// ── Upload ──────────────────────────────────────────────────────────────────

const IMAGE_TYPES = /^image\/(jpe?g|png|webp|heic|heif|gif)$/i;
const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|3gpp|x-m4v)$/i;

const upload = async (env: Record<string, any>, id: string, session: ReviewSession, request: Request) => {
  if (!cloudinaryReady(env)) return fail('Photo uploads are not available on this site right now.', 503);
  if (session.submitted) return fail('This review has already been sent.', 409);
  if (session.uploads >= REVIEW_LIMITS.uploads) return fail('That is all the files one review can take.', 429);
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > REVIEW_LIMITS.videoBytes + 1024 * 1024) {
    return fail(`That file is too large — videos up to ${Math.round(REVIEW_LIMITS.videoBytes / 1048576)} MB please.`, 413);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return fail('No file arrived.');
  const isImage = IMAGE_TYPES.test(file.type);
  const isVideo = VIDEO_TYPES.test(file.type);
  if (!isImage && !isVideo) return fail('Only photos and videos, please.', 415);
  const max = isVideo ? REVIEW_LIMITS.videoBytes : REVIEW_LIMITS.imageBytes;
  if (file.size > max) {
    return fail(`That file is too large — ${isVideo ? 'videos' : 'photos'} up to ${Math.round(max / 1048576)} MB please.`, 413);
  }
  const kind = form?.get('kind') === 'portrait' ? 'portrait' : 'media';
  if (kind === 'portrait' && !isImage) return fail('The review photo has to be a photo.', 415);

  await saveSession(env, id, { ...session, uploads: session.uploads + 1 });
  try {
    const result = await uploadToCloudinary(env, file, `${FOLDER}/${id}`, { tags: `guest-review,${kind}` });
    const type: ReviewMedia['type'] = result.resource_type === 'video' ? 'video' : 'image';
    return json({ ok: true, url: result.secure_url, type, thumbnail: reviewThumbnail(result.secure_url) });
  } catch (error) {
    return fail(`The upload did not work: ${error instanceof Error ? error.message : String(error)}`, 502);
  }
};

// ── Compose ─────────────────────────────────────────────────────────────────

const LANGUAGE: Record<ReviewLocale, string> = { en: 'English', es: 'Spanish', fr: 'French', de: 'German' };

const STYLE_BRIEF: Record<ReviewStyle, string> = {
  formal: 'FORMAL — polished and courteous, complete sentences, warm but composed.',
  funny:
    'FUNNY — light-hearted and witty, with a playful turn of phrase or two, still clearly their real experience. The humour is warm and never mocks anyone, including the staff, other guests or Dominicans. At most one emoji.',
  business:
    'SERIOUS / BUSINESS — factual, concise and professional, like a recommendation to a colleague: what was good, anything worth knowing, a clear verdict.',
};

export const composePrompt = (input: {
  transcript: string;
  style: ReviewStyle;
  rating: number;
  language: ReviewLocale;
  tourTitle: string;
}) => `A guest of a tour operator in Punta Cana, Dominican Republic, spoke (or typed) their feedback. Turn it into the short review they would post on the operator's website.

STYLE: ${STYLE_BRIEF[input.style]}
THEIR RATING: ${input.rating} out of 5 — the tone must agree with it.
${input.tourTitle ? `TOUR: ${input.tourTitle}\n` : ''}
RULES
- Write in the language the guest used. If that is unclear, write in ${LANGUAGE[input.language]}.
- First person, in their voice. Keep their real points, their opinion and any guide or staff names they mentioned.
- Shorten and summarise: drop filler words, repetition and false starts; fix grammar and obvious mis-transcriptions.
- Add nothing they did not say: no invented details, no praise they did not give, no star counts, no hashtags, no sign-off or name. If they criticised something, keep it, said politely.
- 40 to 110 words. Plain text only: no title, no quotation marks around it, no Markdown.

WHAT THEY SAID
"""
${input.transcript}
"""

Return only the review text.`;

/** What the models wrap a short answer in, removed. */
export const cleanComposed = (text: string): string =>
  text
    .replace(/<(think|thinking|analysis|reasoning)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/^\s*(?:\*\*)?(?:review|reseña|avis|bewertung)(?:\*\*)?\s*:\s*/i, '')
    .replace(/^```[a-z]*\s*|```\s*$/gim, '')
    .replace(/\*\*|__|^#+\s*/gm, '')
    .trim()
    .replace(/^["“„«]\s*|\s*["”“»]$/g, '')
    .trim()
    .slice(0, REVIEW_LIMITS.review);

const compose = async (env: Record<string, any>, id: string, session: ReviewSession, body: any) => {
  const transcript = clean(body.transcript, REVIEW_LIMITS.transcript);
  if (wordCount(transcript) < MIN_TRANSCRIPT_WORDS) return fail('Tell us a little more first — a sentence or two is enough.');
  if (session.composes >= REVIEW_LIMITS.composes) {
    return fail('That is all the drafts for one review — edit the last one by hand, or send it as it is.', 429);
  }
  const style: ReviewStyle = isReviewStyle(body.style) ? body.style : 'formal';
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
  const language: ReviewLocale = isReviewLocale(body.language) ? body.language : 'en';
  await saveSession(env, id, { ...session, composes: session.composes + 1 });
  try {
    const result = await generateAutomationText(
      env,
      composePrompt({ transcript, style, rating, language, tourTitle: clean(body.tourTitle, 160) }),
      600,
      {
        system: 'You edit guest reviews for a tour operator. Return only the finished review text — no preamble, no notes, no reasoning.',
        temperature: style === 'funny' ? 0.85 : 0.55,
      }
    );
    const review = cleanComposed(result.text);
    if (wordCount(review) < 5) throw new Error('The AI returned an empty review.');
    return json({ ok: true, review, style });
  } catch (error) {
    return fail(`The review could not be written just now: ${error instanceof Error ? error.message : String(error)}`, 502);
  }
};

// ── Submit ──────────────────────────────────────────────────────────────────

const submit = async (env: Record<string, any>, request: Request, id: string, session: ReviewSession, body: any) => {
  if (session.submitted) return fail('This review has already been sent — thank you!', 409);
  const name = clean(body.name, REVIEW_LIMITS.name);
  const review = clean(body.review, REVIEW_LIMITS.review);
  if (!name) return fail('Please tell us your name.');
  if (wordCount(review) < 2) return fail('The review is empty.');
  const email = clean(body.email, REVIEW_LIMITS.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('That email address does not look right.');

  const media = (Array.isArray(body.media) ? body.media : [])
    .map((url: unknown) => ownUpload(env, id, url))
    .filter((item: ReviewMedia | null): item is ReviewMedia => !!item)
    .slice(0, REVIEW_LIMITS.media);
  const portrait = body.portrait ? ownUpload(env, id, body.portrait) : null;
  const consent = { article: body.consent?.article === true, media: body.consent?.media === true };
  const transcript = clean(body.transcript, REVIEW_LIMITS.transcript);
  const tourId = Number(body.tourId);
  const details: GuestReviewDetails = {
    style: isReviewStyle(body.style) ? body.style : undefined,
    language: isReviewLocale(body.language) ? body.language : undefined,
    transcript,
    ...(Number.isSafeInteger(tourId) && tourId > 0 ? { tourId } : {}),
    ...(clean(body.tourTitle, 160) ? { tourTitle: clean(body.tourTitle, 160) } : {}),
    ...(portrait?.type === 'image' ? { photo: portrait.url } : {}),
    media,
    consent,
    session: id,
  };

  const rating = Number(body.rating);
  const entry: Testimonial & GuestReviewDetails = {
    id: `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    email,
    review,
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(1, Math.round(rating))) : 5,
    ...(portrait?.type === 'image' ? { profileImage: reviewThumbnail(portrait.url) } : {}),
    createdAt: new Date().toISOString().slice(0, 10),
    approved: (await verifyAdminRequest(env, request)).ok,
    ...details,
  };

  await storeTestimonials(env, [entry, ...(await loadTestimonials(env))]);
  await saveSession(env, id, { ...session, submitted: entry.id });

  const articleQueued = consent.article && wordCount(transcript || review) >= MIN_ARTICLE_WORDS;
  if (articleQueued) await enqueueReviewArticle(env, entry.id);

  return json({
    ok: true,
    pending: !entry.approved,
    articleQueued,
    testimonial: {
      id: entry.id,
      name: entry.name,
      review: entry.review,
      rating: entry.rating,
      profileImage: entry.profileImage,
      createdAt: entry.createdAt,
      approved: entry.approved,
      style: entry.style,
      tourTitle: entry.tourTitle,
    },
  });
};

// ── Admin ───────────────────────────────────────────────────────────────────

const admin = async (env: Record<string, any>, request: Request, body: any) => {
  const auth = await verifyAdminRequest(env, request);
  if (!auth.ok) return fail(auth.error, auth.status);
  if (body.action === 'jobs') {
    const [jobs, reviews] = await Promise.all([readQueue(env), loadTestimonials(env)]);
    const byId = new Map(reviews.map((review) => [review.id, review]));
    return json({
      ok: true,
      jobs: jobs.map((job) => ({ ...job, blocker: job.status === 'done' ? '' : articleBlocker(byId.get(job.id) as any) })),
    });
  }
  const id = clean(body.id, 80);
  if (!id) return fail('Which review?');
  try {
    return json({ ok: true, job: await writeReviewArticleNow(env, id) });
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error), 422);
  }
};

export async function onRequest(context: { request: Request; env: Record<string, any> }) {
  const { request, env } = context;
  if (request.method !== 'POST') return fail('Method not allowed', 405);
  if (!kvOf(env)) return fail('This deployment has no KV namespace bound, so it cannot keep a review.', 503);

  try {
    const contentType = request.headers.get('Content-Type') || '';
    const body: any = contentType.includes('multipart/form-data') ? { action: 'upload' } : await request.json().catch(() => null);
    if (!body || typeof body.action !== 'string') return fail('Expected { action }.');

    if (body.action === 'start') return await start(env, request);
    if (body.action === 'jobs' || body.action === 'write-article') return await admin(env, request, body);

    const found = await readSession(env, request);
    if (!found) return fail('This review session has expired. Please start again.', 401);
    const { id, session } = found;
    switch (body.action) {
      case 'transcribe':
        return await transcribe(env, id, session, body);
      case 'upload':
        return await upload(env, id, session, request);
      case 'compose':
        return await compose(env, id, session, body);
      case 'submit':
        return await submit(env, request, id, session, body);
      default:
        return fail(`Unknown action "${body.action}".`);
    }
  } catch (error) {
    return fail(String(error instanceof Error ? error.message : error), 500);
  }
}
