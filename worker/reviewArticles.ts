import {
  LANGUAGE_NAME,
  LOCALES,
  createLocaleRecord,
  editionPrompt,
  kvFor,
  normalize,
  parseArticle,
  photoInstructions,
  pickImages,
  readConfig,
  readImageCatalog,
  readTours,
  topicForTour,
  writeArticles,
  type ArticleImage,
  type AutomationEnv,
  type GeneratedArticle,
  type Locale,
  type LocaleRecord,
  type TourRecord,
} from './blogAutomation';
import { siteDay } from '../shared/blogAutomation';
import { generateAutomationText } from '../functions/api/ai';
import { loadTestimonials, type Testimonial } from '../functions/api/testimonials';
import {
  abbreviateName,
  isReviewLocale,
  wordCount,
  type GuestReviewDetails,
  type ReviewMedia,
} from '../shared/guestReview';

/**
 * A guest's own story, written up as a blog article.
 *
 * Only when the guest said yes (`consent.article`), and only once the team has
 * approved their review — an unmoderated public form must not be able to make
 * the site spend AI money or publish anything. From then on it is automatic:
 * the hourly cron writes one queued article per tick, and the admin can write
 * one at once from the reviews panel.
 *
 * What the article is built from:
 *   • what the guest SAID — the transcript, kept as the spine of the piece:
 *     their experiences, their verdict, their best lines;
 *   • the tour they took, from the operator's own description, as the limit
 *     of what may be claimed about it;
 *   • their photos and videos, if they also allowed those (`consent.media`);
 *     otherwise the tour's own pictures;
 *   • their name cut to first name and initial, whatever they signed with.
 *
 * Written first in the language the guest used, then adapted into the others,
 * all four saved together or none — the same rule as the daily stories.
 */

export const REVIEW_QUEUE_KEY = 'review-article-queue';
/** Enough of a story to write 600 words from without inventing one. */
export const MIN_ARTICLE_WORDS = 25;
const MAX_ATTEMPTS = 3;
const STALE_MS = 30 * 60 * 1000;

export type ReviewArticleStatus = 'waiting' | 'writing' | 'done' | 'failed';

export interface ReviewArticleJob {
  /** The testimonial's id. */
  id: string;
  status: ReviewArticleStatus;
  queuedAt: string;
  startedAt?: string;
  finishedAt?: string;
  attempts: number;
  error?: string;
  articleId?: string;
  slug?: string;
  title?: string;
  visible?: boolean;
}

type GuestTestimonial = Testimonial & GuestReviewDetails;

export const readQueue = async (env: AutomationEnv): Promise<ReviewArticleJob[]> => {
  const raw = await kvFor(env).get(REVIEW_QUEUE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.jobs) ? (parsed.jobs as ReviewArticleJob[]) : [];
  } catch {
    return [];
  }
};

const writeQueue = async (env: AutomationEnv, jobs: ReviewArticleJob[]) =>
  kvFor(env).put(REVIEW_QUEUE_KEY, JSON.stringify({ jobs: jobs.slice(0, 300) }));

/** Re-read, change one job, write back: the queue is small and touched rarely. */
const updateJob = async (env: AutomationEnv, id: string, patch: Partial<ReviewArticleJob>) => {
  const jobs = await readQueue(env);
  const next = jobs.map((job) => (job.id === id ? { ...job, ...patch } : job));
  await writeQueue(env, next);
  return next.find((job) => job.id === id);
};

export const enqueueReviewArticle = async (env: AutomationEnv, id: string, now = Date.now()) => {
  const jobs = await readQueue(env);
  if (jobs.some((job) => job.id === id)) return;
  await writeQueue(env, [{ id, status: 'waiting', queuedAt: new Date(now).toISOString(), attempts: 0 }, ...jobs]);
};

/** Whether this review, as stored now, may become an article. */
export const articleBlocker = (review: GuestTestimonial | undefined): string => {
  if (!review) return 'The review was deleted.';
  if (review.consent?.article !== true) return 'The guest did not allow an article.';
  if (review.approved === false) return 'Waiting for the review to be approved.';
  if (wordCount(review.transcript || review.review || '') < MIN_ARTICLE_WORDS) {
    return 'The guest said too little to write an article from.';
  }
  return '';
};

const guestMediaImages = (review: GuestTestimonial): ArticleImage[] => {
  if (review.consent?.media !== true) return [];
  const media = (Array.isArray(review.media) ? review.media : []).filter(
    (item): item is ReviewMedia => !!item && typeof item.url === 'string' && /^https:\/\//i.test(item.url)
  );
  // Photos first so the article opens on a picture; at most two clips.
  const photos = media.filter((item) => item.type === 'image').slice(0, 5);
  const videos = media.filter((item) => item.type === 'video').slice(0, 2);
  return [
    ...photos.map((item, index) => ({
      url: item.url,
      description: `Photo ${index + 1} taken by the guest on the day (content unknown — describe it only in general terms)`,
    })),
    ...videos.map((item, index) => ({
      url: item.url,
      description: `A short video clip ${index + 1} the guest filmed on the day (content unknown)`,
    })),
  ];
};

const guestStoryPrompt = (
  review: GuestTestimonial,
  displayName: string,
  tour: TourRecord | null,
  images: ArticleImage[],
  source: Locale
) => {
  const language = LANGUAGE_NAME[source];
  const said = (review.transcript || review.review || '').trim();
  return `Write a blog article for a real tour operator in Punta Cana, Dominican Republic, from what a real guest told us about their day. The guest agreed to have their account turned into an article.

Write it in ${language}.

THE GUEST
Name to use: ${displayName} — never any other name, surname or initial for them.
Their rating: ${review.rating}/5
Their short review (already published with their approval): ${review.review}

WHAT THEY SAID (transcribed speech: expect filler words, repetition and the odd misheard word)
"""
${said}
"""

THE TOUR (operator's verified description — the limit of what is known about it)
${tour ? `Tour name: ${tour.title}\nOperator description: ${tour.description || 'No further itinerary details were supplied.'}` : 'The guest did not say which tour. Keep the piece about their day as they told it, without naming a specific excursion.'}

HOW TO WRITE IT
- First person, as ${displayName}. Their account is the spine of the article: keep every real experience, opinion and moment they mentioned, in the order that makes the day flow, and keep their verdict exactly as positive or critical as they gave it. Keep one or two of their own best phrases, lightly tidied.
- Enhance and extend around it: set the scene, slow down the moments they mentioned, describe what such a day is like, add general Dominican and Caribbean context that is clearly general, and practical advice that follows from what they experienced.
- NEVER present something as having happened to them unless they said it. No invented people, conversations, mishaps or highlights. No invented tour facts: no prices, durations, pickup times, inclusions, menus, age or height limits, safety promises. Guides or staff they named by first name may be kept; nobody else is named — companions are "my wife", "our kids", "my friends".
- Nothing personal beyond what they said: no surname, no home address, no contact details, no ages unless they gave them.
- No advertising voice, no star counts, no "book now". No hashtags. Do not mention AI, transcripts, prompts or these instructions.
- About 600 to 900 words in BODY, short paragraphs that read well on a phone. End BODY with a short section headed (in ${language}) like "What I would tell a friend", with 3 to 5 practical bullets drawn from their experience.

PHOTOS
${photoInstructions(images)}

OUTPUT — return only these labels, in this order, then the finished article:
TITLE: <specific, human title — not a slogan>
TRAVELLERS: <one line: ${displayName} and who they travelled with, only as far as they said it>
CAPTION: <one sentence, at most 25 words>
TAGS: <4 to 6 concise lowercase subject tags, comma-separated>
PRELUDE: <2 to 3 opening sentences in their voice>
BODY:
<the article in Markdown>`;
};

/**
 * Write the article for one review now. Throws with a reason the admin can
 * read; the caller records it on the job.
 */
const writeGuestArticle = async (
  env: AutomationEnv,
  review: GuestTestimonial,
  now: Date
): Promise<{ articleId: string; slug: string; title: string; visible: boolean }> => {
  const displayName = abbreviateName(review.name) || 'A guest';
  const source: Locale = isReviewLocale(review.language) ? review.language : 'en';

  const tours = await readTours(env, 'en');
  const tour =
    (typeof review.tourId === 'number' ? tours.find((entry) => entry.id === review.tourId) : undefined) ??
    (review.tourTitle ? tours.find((entry) => normalize(entry.title) === normalize(String(review.tourTitle))) : undefined) ??
    null;

  let images = guestMediaImages(review);
  if (!images.length && tour) {
    images = pickImages(await readImageCatalog(env).catch(() => []), tour, '', topicForTour(tour), now.getTime() % 997);
  }

  const first = parseArticle(
    (await generateAutomationText(env, guestStoryPrompt(review, displayName, tour, images, source), 3600)).text,
    false
  );
  if (!first.travelers) first.travelers = displayName;

  const voice = `It is a first-person account by a real guest, ${displayName}. Keep the first person, the name exactly as "${displayName}", their opinions and their verdict; only the language changes.`;
  const editions = { [source]: first } as Record<Locale, GeneratedArticle>;
  for (const locale of LOCALES) {
    if (locale === source) continue;
    const result = await generateAutomationText(env, editionPrompt(first, source, locale, 'traveler-story', null, voice), 3600);
    const edition = parseArticle(result.text, false);
    if (normalize(`${edition.title} ${edition.body}`) === normalize(`${first.title} ${first.body}`)) {
      throw new Error(`The AI returned the ${source.toUpperCase()} text instead of a ${locale.toUpperCase()} edition.`);
    }
    if (!edition.travelers) edition.travelers = first.travelers;
    editions[locale] = edition;
  }

  const localized = {} as Record<Locale, TourRecord[]>;
  for (const locale of LOCALES) localized[locale] = locale === 'en' ? tours : await readTours(env, locale).catch(() => []);
  const tourTitleIn = (locale: Locale) =>
    tour ? localized[locale].find((entry) => entry.id === tour.id)?.title || tour.title : '';

  // Published like the daily stories are: the admin's "publish automatically"
  // choice in Historias diarias decides, so there is one switch for both.
  const visible = (await readConfig(kvFor(env))).autoPublish;
  const id = `guest-${now.getTime()}-${crypto.randomUUID().slice(0, 8)}`;
  const records = {} as Record<Locale, LocaleRecord>;
  for (const locale of LOCALES) {
    const record = createLocaleRecord(
      editions[locale],
      locale,
      tourTitleIn(locale),
      tour?.id ?? 0,
      id,
      siteDay(now.getTime()),
      images,
      visible,
      { kind: 'guest-story', testimonialId: review.id }
    );
    records[locale] = tour ? record : { ...record, relatedTourIds: [] };
  }
  await writeArticles(env, records);
  return { articleId: id, slug: records.en.slug, title: editions.en.title, visible };
};

/**
 * Write the article for review `id` now, recording the outcome on its job.
 * The admin's button. Refuses what the cron would also refuse.
 */
export const writeReviewArticleNow = async (
  env: AutomationEnv,
  id: string,
  now = Date.now()
): Promise<ReviewArticleJob> => {
  const reviews = (await loadTestimonials(env)) as GuestTestimonial[];
  const review = reviews.find((entry) => entry.id === id);
  const blocker = articleBlocker(review);
  if (blocker) throw new Error(blocker);

  const jobs = await readQueue(env);
  const existing = jobs.find((job) => job.id === id);
  if (existing?.status === 'writing' && existing.startedAt && now - Date.parse(existing.startedAt) < STALE_MS) {
    throw new Error('This article is already being written. Give it a few minutes.');
  }
  if (!existing) await enqueueReviewArticle(env, id, now);
  const attempts = (existing?.attempts ?? 0) + 1;
  await updateJob(env, id, { status: 'writing', startedAt: new Date(now).toISOString(), attempts, error: '' });

  try {
    const result = await writeGuestArticle(env, review!, new Date(now));
    return (await updateJob(env, id, {
      status: 'done',
      finishedAt: new Date().toISOString(),
      error: '',
      ...result,
    }))!;
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 1200);
    await updateJob(env, id, { status: 'failed', finishedAt: new Date().toISOString(), error: message });
    throw new Error(message);
  }
};

/**
 * The cron's share: at most one article per tick, for the oldest approved
 * review that is waiting (or failed fewer than three times, or stuck).
 */
export const runScheduledReviewArticles = async (env: AutomationEnv, now = Date.now()): Promise<void> => {
  const jobs = await readQueue(env);
  if (!jobs.length) return;
  const reviews = (await loadTestimonials(env)) as GuestTestimonial[];
  const byId = new Map(reviews.map((review) => [review.id, review]));

  // Reviews the admin deleted take their job with them.
  const live = jobs.filter((job) => byId.has(job.id));
  if (live.length !== jobs.length) await writeQueue(env, live);

  const candidates = [...live].reverse().filter((job) => {
    if (articleBlocker(byId.get(job.id))) return false;
    if (job.status === 'waiting') return true;
    if (job.status === 'failed') return job.attempts < MAX_ATTEMPTS;
    if (job.status === 'writing') return !job.startedAt || now - Date.parse(job.startedAt) > STALE_MS;
    return false;
  });
  const next = candidates[0];
  if (!next) return;
  try {
    await writeReviewArticleNow(env, next.id, now);
  } catch (error) {
    console.error('[review articles] Could not write the article:', error instanceof Error ? error.message : error);
  }
};
