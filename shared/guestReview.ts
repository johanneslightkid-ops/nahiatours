/**
 * The guest review, as the server, the guest's wizard and the admin panel all
 * see it. Shared so the three cannot drift apart on a field name or a limit.
 *
 * The flow (src/components/review/GuestReviewWizard.tsx → /api/review):
 *
 *   1. The guest talks (or types). Their words are the TRANSCRIPT.
 *   2. They may add a selfie for the review card and photos or videos of the day.
 *   3. They pick a STYLE; the site's AI turns the transcript into a short
 *      review in that style. They can edit it or ask again.
 *   4. They send it. It waits, unapproved, for the team.
 *
 * Two separate permissions, both off until the guest ticks them:
 *   • `article` — their story may become a longer blog article, written up by
 *     AI from what they said. The article names them by first name and
 *     initial only (`abbreviateName`), however they signed the review.
 *   • `media`   — their photos and videos may be shown on the site and in that
 *     article. Without it the files are for the team's eyes only.
 */

export const REVIEW_STYLES = ['formal', 'funny', 'business'] as const;
export type ReviewStyle = (typeof REVIEW_STYLES)[number];
export const isReviewStyle = (value: unknown): value is ReviewStyle =>
  typeof value === 'string' && (REVIEW_STYLES as readonly string[]).includes(value);

export const REVIEW_LOCALES = ['en', 'es', 'fr', 'de'] as const;
export type ReviewLocale = (typeof REVIEW_LOCALES)[number];
export const isReviewLocale = (value: unknown): value is ReviewLocale =>
  typeof value === 'string' && (REVIEW_LOCALES as readonly string[]).includes(value);

export const REVIEW_LIMITS = {
  name: 80,
  email: 160,
  /** The finished review: a card, not an essay. */
  review: 1200,
  /** What the guest said: three minutes of talking is about 450 words. */
  transcript: 6000,
  /** Minutes of audio Whisper will transcribe for one review. */
  audioSeconds: 8 * 60,
  /** AI drafts of the review per session ("try again" included). */
  composes: 12,
  /** Files per session: one portrait plus the day's photos and videos. */
  uploads: 13,
  media: 12,
  /** Images are shrunk in the browser first, so this is generous. */
  imageBytes: 12 * 1024 * 1024,
  /** A Worker buffers the upload; a short phone clip fits, a whole film does not. */
  videoBytes: 45 * 1024 * 1024,
  /** Review sessions one address may open per day. */
  sessionsPerDay: 12,
} as const;

export interface ReviewMedia {
  url: string;
  type: 'image' | 'video';
}

/** What the guest agreed to. Both default to no. */
export interface ReviewConsent {
  article: boolean;
  media: boolean;
}

/** The private part of a guest review: never served to the public. */
export interface GuestReviewDetails {
  style?: ReviewStyle;
  /** The language the guest used the wizard in. */
  language?: ReviewLocale;
  transcript?: string;
  tourId?: number;
  tourTitle?: string;
  /** The uncropped selfie or photo the card thumbnail was cut from. */
  photo?: string;
  media?: ReviewMedia[];
  consent?: ReviewConsent;
  /** The review session it came from, for tracing an upload folder. */
  session?: string;
}

/** Fields a visitor may see on a published review. Everything else stays in the admin. */
export const PUBLIC_REVIEW_FIELDS = [
  'id',
  'name',
  'review',
  'rating',
  'profileImage',
  'createdAt',
  'approved',
  'style',
  'tourId',
  'tourTitle',
] as const;

/**
 * The name an article may print: the first given name and the initial of the
 * family name. "María Fernanda González Pérez" → "María P.",
 * "anne-marie de la cruz" → "Anne-Marie C.", "Jim" → "Jim". Predictable over
 * clever — a guest who sees the rule once can tell what will be shown.
 */
const capitalise = (word: string) =>
  word
    .split('-')
    .map((part) => (part ? part.charAt(0).toLocaleUpperCase() + part.slice(1) : part))
    .join('-');

export const abbreviateName = (fullName: string): string => {
  const words = fullName
    .replace(/[^\p{L}\p{M}'’\-\s]/gu, ' ')
    .split(/\s+/)
    .map((word) => word.replace(/^['’\-]+|['’\-]+$/g, ''))
    .filter(Boolean);
  if (!words.length) return '';
  const first = capitalise(words[0]);
  if (words.length === 1) return first;
  const initial = words[words.length - 1].charAt(0).toLocaleUpperCase();
  return `${first} ${initial}.`;
};

const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(.*)$/i;

/**
 * A square, face-aware crop for the review card. Cloudinary's automatic
 * gravity keeps the face (or the most interesting part of a landscape) in
 * frame, so a guest who sends a holiday photo instead of a selfie still gets a
 * thumbnail with them in it. Anything that is not a Cloudinary URL is left as
 * it is; the card crops it with CSS.
 */
export const reviewThumbnail = (url: string, size = 320): string => {
  const match = CLOUDINARY_UPLOAD.exec(url);
  if (!match) return url;
  const [, base, rest] = match;
  if (/^c_fill,g_auto/.test(rest)) return url;
  const transform = `c_fill,g_auto,w_${size},h_${size},q_auto,f_auto`;
  // A video's thumbnail is a frame from it, as a JPEG.
  if (/\/video\/upload\/$/i.test(base)) {
    return `${base}so_auto,${transform}/${rest.replace(/\.[a-z0-9]+$/i, '.jpg')}`;
  }
  return `${base}${transform}/${rest}`;
};

/** A still for a video: Cloudinary renders a frame when the extension is .jpg. */
export const videoPoster = (url: string): string | undefined => {
  const match = CLOUDINARY_UPLOAD.exec(url);
  if (!match || !/\/video\/upload\/$/i.test(match[1])) return undefined;
  return `${match[1]}so_auto,q_auto,f_auto/${match[2].replace(/\.[a-z0-9]+$/i, '.jpg')}`;
};

export const isVideoUrl = (url: string): boolean =>
  /\/video\/upload\//i.test(url) || /\.(mp4|mov|m4v|webm)(\?|#|$)/i.test(url);

/** How many words a transcript needs before it is worth an AI draft. */
export const MIN_TRANSCRIPT_WORDS = 4;
export const wordCount = (text: string): number => (text.trim().match(/\S+/g) ?? []).length;
