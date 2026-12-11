import { getAdminPassword } from './authStore';
import type { ReviewConsent, ReviewLocale, ReviewMedia, ReviewStyle } from '../../shared/guestReview';

/**
 * The guest review wizard's line to /api/review (functions/api/review.ts).
 * Every step after `start` carries the session it opened.
 */

export interface ReviewSessionInfo {
  session: string;
  can: { transcribe: boolean; upload: boolean; compose: boolean };
  limits: { videoBytes: number; imageBytes: number; media: number };
}

export class ReviewError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const post = async <T>(body: Record<string, unknown>, session?: string): Promise<T> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session) headers['X-Review-Session'] = session;
  const password = getAdminPassword();
  if (password) headers['X-Admin-Password'] = password;
  const response = await fetch('/api/review', { method: 'POST', headers, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new ReviewError(data.error || `HTTP ${response.status}`, response.status);
  return data as T;
};

export const startReviewSession = () => post<ReviewSessionInfo & { ok: true }>({ action: 'start' });

export const transcribeForReview = async (session: string, audio: string, language: string) =>
  (await post<{ text: string }>({ action: 'transcribe', audio, language }, session)).text;

export const composeReview = async (
  session: string,
  input: { transcript: string; style: ReviewStyle; rating: number; language: ReviewLocale; tourTitle?: string }
) => (await post<{ review: string }>({ action: 'compose', ...input }, session)).review;

export interface SubmittedReview {
  pending: boolean;
  articleQueued: boolean;
}

export const submitGuestReview = (
  session: string,
  input: {
    name: string;
    email: string;
    rating: number;
    review: string;
    style: ReviewStyle;
    language: ReviewLocale;
    transcript: string;
    tourId?: number;
    tourTitle?: string;
    portrait?: string;
    media: string[];
    consent: ReviewConsent;
  }
) => post<SubmittedReview>({ action: 'submit', ...input }, session);

export interface UploadedFile extends ReviewMedia {
  thumbnail: string;
}

/**
 * One file, with progress. XHR rather than fetch: fetch still cannot report
 * upload progress, and a video on a hotel's Wi-Fi needs a bar that moves.
 */
export const uploadReviewFile = (
  session: string,
  file: Blob,
  fileName: string,
  kind: 'portrait' | 'media',
  onProgress?: (fraction: number) => void
): Promise<UploadedFile> =>
  new Promise((resolve, reject) => {
    const form = new FormData();
    form.set('file', file, fileName);
    form.set('kind', kind);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/review');
    xhr.setRequestHeader('X-Review-Session', session);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      let data: any = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* not JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.ok) resolve(data as UploadedFile);
      else reject(new ReviewError(data.error || `HTTP ${xhr.status}`, xhr.status));
    };
    xhr.onerror = () => reject(new ReviewError('The connection dropped during the upload.', 0));
    xhr.send(form);
  });

/**
 * A phone photo is 3–8 MB and 4000 px wide; a review card shows 320 px and an
 * article 1200. Shrunk to 2000 px JPEG before it leaves the phone, it uploads
 * in a second instead of a minute. Anything the browser cannot draw (HEIC
 * outside Safari) goes as it is — Cloudinary reads it.
 */
export const shrinkImage = async (file: File, maxSide = 2000, quality = 0.85): Promise<Blob> => {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    // Browsers apply the photo's EXIF rotation when decoding by default.
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
};

// ── Admin ───────────────────────────────────────────────────────────────────

export interface ReviewArticleJob {
  id: string;
  status: 'waiting' | 'writing' | 'done' | 'failed';
  queuedAt: string;
  startedAt?: string;
  finishedAt?: string;
  attempts: number;
  error?: string;
  articleId?: string;
  slug?: string;
  title?: string;
  visible?: boolean;
  /** Why the cron will not write it yet, if it will not. */
  blocker?: string;
}

export const loadReviewArticleJobs = async (): Promise<ReviewArticleJob[]> =>
  (await post<{ jobs: ReviewArticleJob[] }>({ action: 'jobs' })).jobs;

export const writeReviewArticle = async (id: string): Promise<ReviewArticleJob> =>
  (await post<{ job: ReviewArticleJob }>({ action: 'write-article', id })).job;
