import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FaBriefcase,
  FaCamera,
  FaCheck,
  FaFeatherAlt,
  FaImages,
  FaLaughBeam,
  FaMicrophone,
  FaPen,
  FaRedo,
  FaStar,
  FaStop,
  FaTimes,
  FaUserCircle,
} from 'react-icons/fa';
import type { IconType } from 'react-icons';
import { useDictation } from '../../lib/useDictation';
import { getTours, type Tour } from '../../services/toursService';
import {
  ReviewError,
  composeReview,
  shrinkImage,
  startReviewSession,
  submitGuestReview,
  transcribeForReview,
  uploadReviewFile,
  type ReviewSessionInfo,
} from '../../services/guestReviewService';
import {
  MIN_TRANSCRIPT_WORDS,
  REVIEW_LIMITS,
  REVIEW_STYLES,
  abbreviateName,
  isReviewLocale,
  wordCount,
  type ReviewLocale,
  type ReviewStyle,
} from '../../../shared/guestReview';
import { reviewCopy } from './reviewCopy';

/**
 * The guest review, made to take a minute on a phone with sand on it.
 *
 *   1. TALK   — stars, one big microphone button (or type), which tour, and
 *               whether their story may also become a blog article.
 *   2. PHOTOS — a selfie for the review card; photos and videos of the day,
 *               with a separate yes for showing them. Skippable.
 *   3. REVIEW — tap a style (formal / funny / business) and the AI turns what
 *               they said into the review, shown as it will appear; edit it,
 *               ask again, or keep their own words. Name, optional email, send.
 *   4. DONE   — what happens next, in one or two sentences.
 *
 * Nothing is decided for the guest: both permissions start unticked, the AI
 * draft is shown before it is sent, and their own words are always an option.
 */

type Step = 0 | 1 | 2 | 3;

interface UploadItem {
  key: string;
  name: string;
  type: 'image' | 'video';
  preview: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  url?: string;
  thumbnail?: string;
  error?: string;
}

interface Props {
  locale: string;
  onClose: () => void;
  /** Told when a review was sent, so the list can refresh. */
  onSubmitted?: (pending: boolean) => void;
}

const STYLE_ICON: Record<ReviewStyle, IconType> = {
  formal: FaFeatherAlt,
  funny: FaLaughBeam,
  business: FaBriefcase,
};

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const newKey = () => Math.random().toString(36).slice(2, 10);

const GuestReviewWizard: React.FC<Props> = ({ locale, onClose, onSubmitted }) => {
  const language: ReviewLocale = isReviewLocale(locale) ? locale : 'en';
  const t = reviewCopy(language);

  const [step, setStep] = useState<Step>(0);
  const [session, setSession] = useState<ReviewSessionInfo | null>(null);
  const [sessionError, setSessionError] = useState('');
  const sessionRef = useRef<ReviewSessionInfo | null>(null);
  sessionRef.current = session;

  // Step 1
  const [rating, setRating] = useState(5);
  const [tours, setTours] = useState<Tour[]>([]);
  const [tourId, setTourId] = useState<number | ''>('');
  const [transcript, setTranscript] = useState('');
  const [articleConsent, setArticleConsent] = useState(false);

  // Step 2
  const [portrait, setPortrait] = useState<UploadItem | null>(null);
  const [media, setMedia] = useState<UploadItem[]>([]);
  const [mediaConsent, setMediaConsent] = useState(false);
  const uploadQueue = useRef<Promise<void>>(Promise.resolve());

  // Step 3
  const [style, setStyle] = useState<ReviewStyle | null>(null);
  const [draft, setDraft] = useState('');
  const [composing, setComposing] = useState(false);
  const [composeError, setComposeError] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [result, setResult] = useState<{ pending: boolean; articleQueued: boolean } | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);

  const openSession = useCallback(async () => {
    setSessionError('');
    try {
      const info = await startReviewSession();
      setSession(info);
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : String(error));
    }
  }, []);

  useEffect(() => {
    void openSession();
  }, [openSession]);

  useEffect(() => {
    let live = true;
    getTours(language)
      .then((list) => live && setTours(list))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [language]);

  // The page underneath stays where it was; the dialog gets the focus.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  // Object URLs for previews are released when the wizard goes.
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const dictation = useDictation(transcript, setTranscript, language, {
    transcribe: async (audio, lang) => {
      const current = sessionRef.current;
      if (!current) throw new Error(t.sessionFailed);
      return transcribeForReview(current.session, audio, lang);
    },
    messages: {
      denied: t.micDenied,
      stopped: t.micStopped,
      cannotStart: t.micCannotStart,
      cannotTranscribe: t.micCannotTranscribe,
      noMicrophone: t.micNoMicrophone,
    },
  });
  const micAvailable =
    dictation.mode === 'live' || (dictation.mode === 'record' && (session ? session.can.transcribe : true));

  const dirty = transcript.trim().length > 0 || media.length > 0 || !!portrait;
  const requestClose = () => {
    if (step !== 3 && dirty && !window.confirm(t.confirmClose)) return;
    if (dictation.listening) dictation.stop();
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      requestClose();
    }
  };

  // ── Uploads, one at a time so the session's count stays exact ──────────

  const runUpload = (item: UploadItem, file: Blob, kind: 'portrait' | 'media') => {
    const patch = (change: Partial<UploadItem>) => {
      if (kind === 'portrait') setPortrait((prev) => (prev?.key === item.key ? { ...prev, ...change } : prev));
      else setMedia((prev) => prev.map((entry) => (entry.key === item.key ? { ...entry, ...change } : entry)));
    };
    uploadQueue.current = uploadQueue.current.then(async () => {
      const current = sessionRef.current;
      if (!current) {
        patch({ status: 'error', error: t.sessionFailed });
        return;
      }
      try {
        const uploaded = await uploadReviewFile(current.session, file, item.name, kind, (fraction) =>
          patch({ progress: fraction })
        );
        patch({ status: 'done', progress: 1, url: uploaded.url, thumbnail: uploaded.thumbnail });
      } catch (error) {
        patch({ status: 'error', error: error instanceof Error ? error.message : String(error) });
      }
    });
  };

  const prepare = async (file: File): Promise<{ item: UploadItem; blob: Blob } | null> => {
    const type: UploadItem['type'] = file.type.startsWith('video/') ? 'video' : 'image';
    const preview = URL.createObjectURL(file);
    previews.current.push(preview);
    const item: UploadItem = { key: newKey(), name: file.name || `${type}.${type === 'video' ? 'mp4' : 'jpg'}`, type, preview, progress: 0, status: 'uploading' };
    const limit = type === 'video' ? session?.limits.videoBytes ?? REVIEW_LIMITS.videoBytes : session?.limits.imageBytes ?? REVIEW_LIMITS.imageBytes;
    const blob = type === 'image' ? await shrinkImage(file) : file;
    if (blob.size > limit) {
      return { item: { ...item, status: 'error', error: t.tooLarge(Math.round(limit / 1048576)) }, blob };
    }
    if (blob !== file) item.name = item.name.replace(/\.[a-z0-9]+$/i, '') + '.jpg';
    return { item, blob };
  };

  const pickPortrait = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const prepared = await prepare(file);
    if (!prepared) return;
    setPortrait(prepared.item);
    if (prepared.item.status === 'uploading') runUpload(prepared.item, prepared.blob, 'portrait');
  };

  const pickMedia = async (files: FileList | null) => {
    const list = Array.from(files ?? [])
      .filter((file) => file.type.startsWith('image/') || file.type.startsWith('video/'))
      .slice(0, Math.max(0, (session?.limits.media ?? REVIEW_LIMITS.media) - media.length));
    for (const file of list) {
      const prepared = await prepare(file);
      if (!prepared) continue;
      setMedia((prev) => [...prev, prepared.item]);
      if (prepared.item.status === 'uploading') runUpload(prepared.item, prepared.blob, 'media');
    }
  };

  /** One of the day's photos as the review picture: the guest's explicit choice. */
  const useAsPortrait = (item: UploadItem) => {
    if (item.type !== 'image' || item.status !== 'done') return;
    setPortrait({ ...item, key: `p-${item.key}` });
  };

  const uploadsBusy = media.some((item) => item.status === 'uploading') || portrait?.status === 'uploading';

  // ── Compose ─────────────────────────────────────────────────────────────

  const tour = tours.find((entry) => entry.id === tourId);

  const compose = async (chosen: ReviewStyle) => {
    if (!session) return;
    setStyle(chosen);
    setComposing(true);
    setComposeError('');
    setEditing(false);
    try {
      const text = await composeReview(session.session, {
        transcript,
        style: chosen,
        rating,
        language,
        tourTitle: tour?.title,
      });
      setDraft(text);
    } catch (error) {
      setComposeError(error instanceof ReviewError ? error.message : t.composeFailed);
    } finally {
      setComposing(false);
    }
  };

  const useOwnWords = () => {
    setDraft(transcript.trim().slice(0, REVIEW_LIMITS.review));
    setComposeError('');
    setEditing(true);
  };

  // Arriving on the review step, the first style is written straight away:
  // the guest sees a review, not a choice, and can tap another style after.
  useEffect(() => {
    if (step === 2 && !draft && !composing && !style && session) void compose('formal');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, session]);

  // ── Send ────────────────────────────────────────────────────────────────

  const send = async () => {
    if (!session || sending) return;
    setSendError('');
    if (!name.trim()) {
      setSendError(t.nameLabel);
      document.getElementById('review-name')?.focus();
      return;
    }
    setSending(true);
    try {
      const done = await submitGuestReview(session.session, {
        name: name.trim(),
        email: email.trim(),
        rating,
        review: draft.trim(),
        style: style ?? 'formal',
        language,
        transcript: transcript.trim(),
        ...(tour ? { tourId: tour.id, tourTitle: tour.title } : {}),
        ...(portrait?.status === 'done' && portrait.url ? { portrait: portrait.url } : {}),
        media: media.filter((item) => item.status === 'done' && item.url).map((item) => item.url!),
        consent: { article: articleConsent, media: mediaConsent },
      });
      setResult(done);
      setStep(3);
      onSubmitted?.(done.pending);
    } catch (error) {
      setSendError(error instanceof Error ? error.message : String(error));
    } finally {
      setSending(false);
    }
  };

  const enoughWords = wordCount(transcript) >= MIN_TRANSCRIPT_WORDS;
  const shortName = useMemo(() => abbreviateName(name), [name]);

  // ── Pieces ──────────────────────────────────────────────────────────────

  const button =
    'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-base font-bold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50';
  const primary = `${button} bg-ink text-paper hover:bg-ink-soft`;
  const secondary = `${button} border-2 border-ink/15 bg-paper text-ink hover:border-ink/40`;
  const checkbox = 'mt-1 h-5 w-5 shrink-0 rounded border-ink/30 text-jungle focus:ring-jungle';

  const Stars = (
    <div>
      <p className="mb-2 text-sm font-bold text-ink-soft">{t.ratingLabel}</p>
      <div className="flex items-center gap-1" role="radiogroup" aria-label={t.ratingLabel}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} — ${t.ratingNames[value - 1]}`}
            onClick={() => setRating(value)}
            className="p-1 transition-transform active:scale-90"
          >
            <FaStar className={`h-8 w-8 ${value <= rating ? 'text-mango' : 'text-ink/20'}`} />
          </button>
        ))}
        <span className="ml-2 text-sm font-bold text-ink">{t.ratingNames[rating - 1]}</span>
      </div>
    </div>
  );

  const Mic = micAvailable ? (
    <div className="flex flex-col items-center text-center">
      <button
        type="button"
        onClick={dictation.toggle}
        disabled={dictation.transcribing || (dictation.mode === 'record' && !session)}
        aria-pressed={dictation.listening}
        aria-label={dictation.listening ? t.micStop : t.micIdle}
        className={`relative flex h-24 w-24 items-center justify-center rounded-full text-paper transition-transform active:scale-95 disabled:opacity-60 ${
          dictation.listening ? 'bg-hibiscus' : 'bg-jungle hover:bg-jungle-dark'
        }`}
      >
        {dictation.listening && (
          <span className="absolute inset-0 animate-ping rounded-full bg-hibiscus/40" aria-hidden="true" />
        )}
        {dictation.listening ? <FaStop className="relative h-8 w-8" /> : <FaMicrophone className="relative h-10 w-10" />}
      </button>
      <p className="mt-3 text-lg font-extrabold text-ink" aria-live="polite">
        {dictation.transcribing
          ? t.micWorking
          : dictation.listening
            ? dictation.mode === 'record'
              ? t.micListening(clock(dictation.seconds))
              : t.micLive
            : t.micIdle}
      </p>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">{t.micHint}</p>
      {dictation.error && <p className="mt-2 text-sm font-semibold text-hibiscus-dark">{dictation.error}</p>}
    </div>
  ) : (
    <p className="rounded-2xl bg-sky/10 px-4 py-3 text-sm text-ink-soft">{t.micUnavailable}</p>
  );

  const renderTile = (item: UploadItem, onRemove: () => void, isPortrait: boolean) => (
    <div key={item.key} className="relative aspect-square overflow-hidden rounded-2xl bg-ink/5">
      {item.type === 'video' ? (
        <video src={item.preview} muted playsInline preload="metadata" className="h-full w-full object-cover" />
      ) : (
        <img src={item.preview} alt="" className="h-full w-full object-cover" />
      )}
      {item.status === 'uploading' && (
        <div className="absolute inset-x-2 bottom-2 h-1.5 overflow-hidden rounded-full bg-paper/70">
          <div
            className="h-full origin-left bg-jungle transition-transform"
            style={{ transform: `scaleX(${Math.max(0.05, item.progress)})` }}
          />
        </div>
      )}
      {item.status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-ink/70 p-2 text-center text-xs font-semibold text-paper">
          {item.error}
        </div>
      )}
      {isPortrait && (
        <span className="absolute left-1.5 top-1.5 rounded-full bg-mango px-2 py-0.5 text-[10px] font-bold text-ink">
          {t.reviewPhotoBadge}
        </span>
      )}
      {!isPortrait && item.type === 'image' && item.status === 'done' && portrait?.url !== item.url && (
        <button
          type="button"
          onClick={() => useAsPortrait(item)}
          className="absolute bottom-1.5 left-1.5 rounded-full bg-paper/90 px-2 py-1 text-[11px] font-bold text-ink"
        >
          {t.useAsReviewPhoto}
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={t.remove}
        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-paper"
      >
        <FaTimes className="h-3 w-3" />
      </button>
    </div>
  );

  const portraitSrc = portrait ? portrait.thumbnail || portrait.preview : '';

  const Preview = (
    <figure className="rounded-[28px] border border-ink/15 bg-paper p-5 shadow-sm">
      <figcaption className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-light">{t.previewLabel}</figcaption>
      <div className="mb-3 flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <FaStar key={value} className={`h-4 w-4 ${value <= rating ? 'text-mango' : 'text-ink/20'}`} />
        ))}
      </div>
      {composing ? (
        <div className="space-y-2" aria-live="polite">
          <p className="text-sm font-semibold text-ink-soft">{t.writing}</p>
          <div className="h-3 w-full animate-pulse rounded bg-ink/10" />
          <div className="h-3 w-11/12 animate-pulse rounded bg-ink/10" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-ink/10" />
        </div>
      ) : editing ? (
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value.slice(0, REVIEW_LIMITS.review))}
          rows={6}
          className="w-full rounded-2xl border border-ink/20 bg-white p-3 text-base leading-relaxed text-ink focus:border-jungle focus:ring-jungle"
          autoFocus
        />
      ) : draft ? (
        <p className="whitespace-pre-line leading-relaxed text-ink-soft italic">“{draft}”</p>
      ) : (
        <p className="text-sm text-ink-light">{t.pickStyleFirst}</p>
      )}
      <div className="mt-4 flex items-center gap-3 border-t border-ink/10 pt-4">
        {portraitSrc ? (
          <img src={portraitSrc} alt="" className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <FaUserCircle className="h-12 w-12 text-ink/20" />
        )}
        <div className="min-w-0">
          <p className="truncate font-bold text-ink">{name.trim() || t.yourName}</p>
          {tour && <p className="truncate text-sm text-ink-light">{tour.title}</p>}
        </div>
      </div>
    </figure>
  );

  // ── Steps ───────────────────────────────────────────────────────────────

  const body = (() => {
    if (step === 0) {
      return (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{t.talkTitle}</h2>
          {Stars}
          {Mic}
          <div>
            <label htmlFor="review-words" className="mb-1 block text-sm font-bold text-ink-soft">
              {t.wordsLabel}
            </label>
            <textarea
              id="review-words"
              value={transcript}
              onChange={(event) => setTranscript(event.target.value.slice(0, REVIEW_LIMITS.transcript))}
              placeholder={t.wordsPlaceholder}
              rows={4}
              className="w-full rounded-2xl border border-ink/20 bg-white p-3 text-base leading-relaxed text-ink focus:border-jungle focus:ring-jungle"
            />
          </div>
          <p className="flex gap-3 rounded-2xl bg-lagoon/10 px-4 py-3 text-sm leading-relaxed text-ink-soft">
            <span aria-hidden="true">✨</span>
            <span>{t.aiNote}</span>
          </p>
          {tours.length > 0 && (
            <div>
              <label htmlFor="review-tour" className="mb-1 block text-sm font-bold text-ink-soft">
                {t.tourLabel}
              </label>
              <select
                id="review-tour"
                value={tourId}
                onChange={(event) => setTourId(event.target.value ? Number(event.target.value) : '')}
                className="w-full rounded-2xl border border-ink/20 bg-white px-3 py-3 text-base text-ink focus:border-jungle focus:ring-jungle"
              >
                <option value="">{t.tourNone}</option>
                {tours.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <label className="flex cursor-pointer gap-3 rounded-2xl border border-ink/10 bg-paper px-4 py-3">
            <input
              type="checkbox"
              className={checkbox}
              checked={articleConsent}
              onChange={(event) => setArticleConsent(event.target.checked)}
            />
            <span>
              <span className="block text-sm font-bold text-ink">{t.articleConsent}</span>
              <span className="block text-xs text-ink-soft">{t.articleConsentHint}</span>
            </span>
          </label>
        </div>
      );
    }

    if (step === 1) {
      const uploadsOn = session?.can.upload !== false;
      return (
        <div className="space-y-7">
          <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{t.photosTitle}</h2>
          {!uploadsOn && <p className="rounded-2xl bg-sky/10 px-4 py-3 text-sm text-ink-soft">{t.uploadsOff}</p>}
          {uploadsOn && (
            <>
              <section aria-labelledby="review-portrait">
                <h3 id="review-portrait" className="text-lg font-extrabold text-ink">
                  {t.portraitTitle}
                </h3>
                <p className="mb-3 text-sm text-ink-soft">{t.portraitHint}</p>
                <div className="flex items-center gap-4">
                  {portrait ? (
                    <div className="relative h-24 w-24 shrink-0">
                      <img src={portrait.preview} alt="" className="h-24 w-24 rounded-full object-cover" />
                      {portrait.status === 'uploading' && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/40 text-xs font-bold text-paper">
                          {Math.round(portrait.progress * 100)}%
                        </span>
                      )}
                    </div>
                  ) : (
                    <FaUserCircle className="h-24 w-24 shrink-0 text-ink/15" />
                  )}
                  <div className="flex flex-col gap-2">
                    <label className={`${secondary} cursor-pointer`}>
                      <FaCamera />
                      {portrait ? t.changePhoto : t.takeSelfie}
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        className="sr-only"
                        onChange={(event) => {
                          void pickPortrait(event.target.files);
                          event.target.value = '';
                        }}
                      />
                    </label>
                    {portrait ? (
                      <button type="button" className="text-sm font-bold text-ink-soft underline" onClick={() => setPortrait(null)}>
                        {t.removePhoto}
                      </button>
                    ) : (
                      <label className="cursor-pointer text-sm font-bold text-ink-soft underline">
                        {t.choosePhoto}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(event) => {
                            void pickPortrait(event.target.files);
                            event.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
                {portrait?.status === 'error' && <p className="mt-2 text-sm font-semibold text-hibiscus-dark">{portrait.error}</p>}
              </section>

              <section aria-labelledby="review-media">
                <h3 id="review-media" className="text-lg font-extrabold text-ink">
                  {t.mediaTitle}
                </h3>
                <p className="mb-3 text-sm text-ink-soft">{t.mediaHint}</p>
                {media.length > 0 && (
                  <div className="mb-3 grid grid-cols-3 gap-2">
                    {media.map((item) =>
                      renderTile(
                        item,
                        () => setMedia((prev) => prev.filter((entry) => entry.key !== item.key)),
                        !!portrait?.url && portrait.url === item.url
                      )
                    )}
                  </div>
                )}
                {media.length < (session?.limits.media ?? REVIEW_LIMITS.media) && (
                  <label className={`${secondary} w-full cursor-pointer`}>
                    <FaImages />
                    {t.addMedia}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      className="sr-only"
                      onChange={(event) => {
                        void pickMedia(event.target.files);
                        event.target.value = '';
                      }}
                    />
                  </label>
                )}
                <label className="mt-4 flex cursor-pointer gap-3 rounded-2xl border border-ink/10 bg-paper px-4 py-3">
                  <input
                    type="checkbox"
                    className={checkbox}
                    checked={mediaConsent}
                    onChange={(event) => setMediaConsent(event.target.checked)}
                  />
                  <span>
                    <span className="block text-sm font-bold text-ink">
                      {articleConsent ? t.mediaConsentArticle : t.mediaConsent}
                    </span>
                    <span className="block text-xs text-ink-soft">{t.mediaPrivate}</span>
                  </span>
                </label>
              </section>
            </>
          )}
        </div>
      );
    }

    if (step === 2) {
      return (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{t.reviewTitle}</h2>
          <div>
            <p className="text-sm font-bold text-ink-soft">{t.styleLabel}</p>
            <p className="mb-3 text-xs text-ink-light">{t.styleHint}</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.styleLabel}>
              {REVIEW_STYLES.map((option) => {
                const Icon = STYLE_ICON[option];
                const active = style === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={composing}
                    onClick={() => void compose(option)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border-2 px-2 py-3 text-center transition-transform active:scale-95 disabled:opacity-60 ${
                      active ? 'border-jungle bg-jungle/10' : 'border-ink/10 bg-paper hover:border-ink/30'
                    }`}
                  >
                    <Icon className={`h-6 w-6 ${active ? 'text-jungle-dark' : 'text-ink-soft'}`} />
                    <span className="text-sm font-extrabold text-ink">{t.styles[option].name}</span>
                    <span className="text-[11px] leading-tight text-ink-light">{t.styles[option].hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {Preview}

          {composeError && (
            <p className="rounded-2xl bg-hibiscus/10 px-4 py-3 text-sm font-semibold text-hibiscus-dark">
              {t.composeFailed} {composeError}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {draft && !composing && (
              <button type="button" className={`${secondary} min-h-[40px] px-4 text-sm`} onClick={() => setEditing((on) => !on)}>
                {editing ? <FaCheck /> : <FaPen />}
                {editing ? t.done : t.edit}
              </button>
            )}
            {style && !composing && (
              <button type="button" className={`${secondary} min-h-[40px] px-4 text-sm`} onClick={() => void compose(style)}>
                <FaRedo />
                {t.again}
              </button>
            )}
            {!composing && (
              <button type="button" className="px-2 text-sm font-bold text-ink-soft underline" onClick={useOwnWords}>
                {t.ownWords}
              </button>
            )}
          </div>

          <div className="space-y-4 rounded-[28px] bg-paper-warm p-5">
            <div>
              <label htmlFor="review-name" className="mb-1 block text-sm font-bold text-ink">
                {t.nameLabel}
              </label>
              <input
                id="review-name"
                value={name}
                onChange={(event) => setName(event.target.value.slice(0, REVIEW_LIMITS.name))}
                placeholder={t.namePlaceholder}
                autoComplete="name"
                className="w-full rounded-2xl border border-ink/20 bg-white px-3 py-3 text-base text-ink focus:border-jungle focus:ring-jungle"
              />
              <p className="mt-1 text-xs text-ink-soft">
                {t.nameNote} {articleConsent && shortName ? t.nameNoteArticle(shortName) : ''}
              </p>
            </div>
            <div>
              <label htmlFor="review-email" className="mb-1 block text-sm font-bold text-ink">
                {t.emailLabel}
              </label>
              <input
                id="review-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value.slice(0, REVIEW_LIMITS.email))}
                className="w-full rounded-2xl border border-ink/20 bg-white px-3 py-3 text-base text-ink focus:border-jungle focus:ring-jungle"
              />
              <p className="mt-1 text-xs text-ink-soft">{t.emailHint}</p>
            </div>
          </div>
          {sendError && (
            <p className="rounded-2xl bg-hibiscus/10 px-4 py-3 text-sm font-semibold text-hibiscus-dark" role="alert">
              {sendError}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="py-6 text-center">
        <span className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-jungle text-paper">
          <FaCheck className="h-9 w-9" />
        </span>
        <h2 className="font-display text-3xl font-extrabold text-ink">{t.thanks(name.trim().split(/\s+/)[0] ?? '')}</h2>
        <p className="mx-auto mt-3 max-w-sm text-ink-soft">{result?.pending === false ? t.publishedNote : t.pendingNote}</p>
        {result?.articleQueued && shortName && (
          <p className="mx-auto mt-3 max-w-sm text-sm text-ink-soft">{t.articleNote(shortName)}</p>
        )}
        <div className="mx-auto mt-8 max-w-sm text-left">{Preview}</div>
      </div>
    );
  })();

  // ── Footer ──────────────────────────────────────────────────────────────

  const footer = (() => {
    if (step === 3) {
      return (
        <button type="button" className={`${primary} w-full`} onClick={onClose}>
          {t.finish}
        </button>
      );
    }
    const back =
      step > 0 ? (
        <button type="button" className={secondary} onClick={() => setStep((step - 1) as Step)}>
          {t.back}
        </button>
      ) : null;
    if (step === 0) {
      return (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-ink-light">{!enoughWords && transcript ? t.needMore : ''}</p>
          <button
            type="button"
            className={primary}
            disabled={!enoughWords || dictation.transcribing || !session}
            onClick={() => {
              if (dictation.listening) dictation.stop();
              setStep(1);
            }}
          >
            {t.next}
          </button>
        </div>
      );
    }
    if (step === 1) {
      const nothing = !portrait && media.length === 0;
      return (
        <div className="flex items-center justify-between gap-3">
          {back}
          <button type="button" className={primary} disabled={uploadsBusy} onClick={() => setStep(2)}>
            {uploadsBusy ? t.uploading : nothing ? t.skip : t.next}
          </button>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-between gap-3">
        {back}
        <button
          type="button"
          className={`${primary} bg-jungle hover:bg-jungle-dark`}
          disabled={sending || composing || wordCount(draft) < 2 || uploadsBusy}
          onClick={() => void send()}
        >
          {sending ? t.sending : t.send}
        </button>
      </div>
    );
  })();

  // Rendered into <body>: the home sections create their own stacking
  // contexts, and from inside one the floating WhatsApp button and the logo
  // would sit on top of the dialog's buttons.
  return createPortal(
    <div className="fixed inset-0 z-[9000] flex items-end justify-center bg-ink/60 sm:items-center sm:p-6" onMouseDown={(event) => {
      if (event.target === event.currentTarget) requestClose();
    }}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-wizard-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="flex max-h-[100dvh] w-full max-w-lg flex-col overflow-hidden bg-paper outline-none sm:max-h-[92vh] sm:rounded-[32px]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3">
          <div className="min-w-0">
            <p id="review-wizard-title" className="text-xs font-bold uppercase tracking-wide text-ink-light">
              {step < 3 ? `${t.stepOf(step + 1, 3)} · ${t.steps[step as 0 | 1 | 2]}` : t.open}
            </p>
            {step < 3 && (
              <div className="mt-1.5 flex gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <span key={index} className={`h-1.5 w-10 rounded-full ${index <= step ? 'bg-jungle' : 'bg-ink/10'}`} />
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label={t.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5"
          >
            <FaTimes />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6">
          {sessionError && step < 3 && (
            <div className="mb-5 rounded-2xl bg-hibiscus/10 px-4 py-3 text-sm text-hibiscus-dark" role="alert">
              <p className="font-bold">{t.sessionFailed}</p>
              <p>{sessionError}</p>
              <button type="button" className="mt-2 font-bold underline" onClick={() => void openSession()}>
                {t.retry}
              </button>
            </div>
          )}
          {body}
        </div>

        <footer className="border-t border-ink/10 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>
      </div>
    </div>,
    document.body
  );
};

export default GuestReviewWizard;