import React, { useEffect, useMemo, useState } from 'react';
import {
  FaCheck,
  FaExternalLinkAlt,
  FaEye,
  FaEyeSlash,
  FaPlus,
  FaSave,
  FaStar,
  FaTrash,
  FaUndo,
  FaVideo,
} from 'react-icons/fa';
import { MdAutoStories } from 'react-icons/md';
import {
  getTestimonials,
  saveTestimonials,
  TestimonialRecord,
} from '../../services/testimonialService';
import { useI18n } from '../../contexts/I18nContext';
import {
  loadReviewArticleJobs,
  writeReviewArticle,
  type ReviewArticleJob,
} from '../../services/guestReviewService';
import { abbreviateName, reviewThumbnail, videoPoster } from '../../../shared/guestReview';

/**
 * Reseñas — the panel that did not exist.
 *
 * Reviews could be left and could be read, and there was nowhere at all to
 * correct a typo, remove one, or publish one somebody had sent. They arrive
 * unapproved now, so this is also the only place they become visible.
 *
 * There is no translate strip here, on purpose. Reviews are ONE list that
 * every language shows (the API keeps no per-language copy), in the words the
 * guest wrote them in. "Translating" it into German would overwrite the
 * guest's own review with the German version for everybody.
 */

const blank = (): TestimonialRecord => ({
  id: `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  name: '',
  email: '',
  review: '',
  rating: 5,
  createdAt: new Date().toISOString().slice(0, 10),
  approved: true,
});

const Stars: React.FC<{ value: number; onChange?: (v: number) => void }> = ({ value, onChange }) => (
  <div className="flex items-center gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        onClick={() => onChange?.(n)}
        disabled={!onChange}
        aria-label={`${n} estrella${n > 1 ? 's' : ''}`}
        className={`text-lg transition ${n <= value ? 'text-sunset' : 'text-ink/20'} ${
          onChange ? 'hover:scale-110' : 'cursor-default'
        }`}
      >
        <FaStar />
      </button>
    ))}
  </div>
);

const STYLE_LABEL: Record<string, string> = { formal: 'Formal', funny: 'Divertido', business: 'Profesional' };
const LANGUAGE_LABEL: Record<string, string> = { en: 'Inglés', es: 'Español', fr: 'Francés', de: 'Alemán' };

const chip = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold';

/**
 * What the review wizard brought with a review: the style the guest chose,
 * what they actually said, their photos and videos, the two permissions, and
 * the blog article their story may become.
 */
const GuestDetails: React.FC<{
  review: TestimonialRecord;
  savedReview?: TestimonialRecord;
  job?: ReviewArticleJob;
  writing: boolean;
  onWrite: () => void;
  onUsePhoto: (url: string) => void;
}> = ({ review, savedReview, job, writing, onWrite, onUsePhoto }) => {
  const media = review.media ?? [];
  const consent = review.consent;
  if (!review.transcript && !media.length && !consent && !review.style) return null;
  const approvedSaved = savedReview ? savedReview.approved !== false : false;

  const articleState = (() => {
    if (!consent?.article) return null;
    if (writing || job?.status === 'writing') return { tone: 'text-lagoon-dark', text: 'Escribiendo el artículo… (1–2 minutos)' };
    if (job?.status === 'done') {
      return { tone: 'text-jungle-dark', text: `Artículo escrito${job.visible === false ? ' (borrador)' : ''}: “${job.title}”` };
    }
    if (job?.status === 'failed') return { tone: 'text-hibiscus-dark', text: `Falló (${job.attempts}×): ${job.error}` };
    if (!job) return { tone: 'text-ink-soft', text: 'Lo que contó es demasiado corto para un artículo.' };
    if (!approvedSaved) return { tone: 'text-sunset-dark', text: 'Se escribirá cuando publiques y guardes la reseña.' };
    return { tone: 'text-ink-soft', text: 'En cola: se escribe en la próxima hora, o ahora con el botón.' };
  })();

  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-lagoon/25 bg-lagoon/5 p-4">
      <div className="flex flex-wrap gap-2">
        {review.style && <span className={`${chip} bg-grape/10 text-grape-dark`}>Estilo: {STYLE_LABEL[review.style] ?? review.style}</span>}
        {review.language && <span className={`${chip} bg-sky/10 text-sky-dark`}>{LANGUAGE_LABEL[review.language] ?? review.language}</span>}
        {review.tourTitle && <span className={`${chip} bg-mango/15 text-ink`}>{review.tourTitle}</span>}
        <span className={`${chip} ${consent?.article ? 'bg-jungle/10 text-jungle-dark' : 'bg-ink/5 text-ink-light'}`}>
          Artículo: {consent?.article ? 'sí' : 'no'}
        </span>
        <span className={`${chip} ${consent?.media ? 'bg-jungle/10 text-jungle-dark' : 'bg-ink/5 text-ink-light'}`}>
          Fotos públicas: {consent?.media ? 'sí' : 'no'}
        </span>
      </div>

      {review.transcript && (
        <details className="group">
          <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.08em] text-ink-light">
            Lo que dijo, sin editar ({review.transcript.split(/\s+/).filter(Boolean).length} palabras)
          </summary>
          <p className="mt-2 whitespace-pre-line rounded-xl bg-white p-3 text-sm leading-relaxed text-ink-soft">
            {review.transcript}
          </p>
        </details>
      )}

      {media.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.08em] text-ink-light">
            Fotos y vídeos ({media.length}){!consent?.media && ' — privados: solo para el equipo'}
          </p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {media.map((item) => (
              <div key={item.url} className="relative aspect-square overflow-hidden rounded-xl bg-ink/5">
                <a href={item.url} target="_blank" rel="noreferrer" className="block h-full w-full">
                  <img
                    src={item.type === 'video' ? videoPoster(item.url) ?? '' : reviewThumbnail(item.url, 240)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {item.type === 'video' && (
                    <FaVideo className="absolute left-1.5 top-1.5 h-4 w-4 text-white drop-shadow" aria-label="vídeo" />
                  )}
                </a>
                {item.type === 'image' && (
                  <button
                    type="button"
                    onClick={() => onUsePhoto(item.url)}
                    title="Usar como foto de la reseña"
                    className="absolute bottom-1 right-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink"
                  >
                    Foto reseña
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {articleState && (
        <div className="flex flex-col gap-2 border-t border-lagoon/20 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className={`flex items-start gap-2 text-sm font-semibold ${articleState.tone}`}>
            <MdAutoStories className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {articleState.text}
              <span className="block text-xs font-normal text-ink-light">
                Firmado como “{abbreviateName(review.name) || 'Un huésped'}”
                {consent?.media ? ', con sus fotos.' : ', con fotos de la excursión.'}
              </span>
            </span>
          </p>
          <div className="flex shrink-0 gap-2">
            {job?.status === 'done' && job.slug && (
              <a
                href={`/blog#${job.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2 text-xs font-bold text-ink-soft hover:border-lagoon"
              >
                <FaExternalLinkAlt /> Ver
              </a>
            )}
            {job && (
              <button
                type="button"
                onClick={onWrite}
                disabled={writing || !approvedSaved || job.status === 'writing'}
                title={approvedSaved ? '' : 'Publica y guarda la reseña primero'}
                className="inline-flex items-center gap-2 rounded-full bg-lagoon-dark px-4 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                <MdAutoStories />
                {job.status === 'done' ? 'Escribir otro' : writing ? 'Escribiendo…' : 'Escribir ahora'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const TestimonialsAdmin: React.FC = () => {
  const { locale } = useI18n();
  const [items, setItems] = useState<TestimonialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  const [saved, setSaved] = useState(false);
  /** The list as it was last loaded, so "descartar cambios" has something to go back to. */
  const [original, setOriginal] = useState<TestimonialRecord[]>([]);
  const [jobs, setJobs] = useState<Record<string, ReviewArticleJob>>({});
  const [writingId, setWritingId] = useState('');

  const loadJobs = async () => {
    const list = await loadReviewArticleJobs().catch(() => [] as ReviewArticleJob[]);
    setJobs(Object.fromEntries(list.map((job) => [job.id, job])));
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      const loaded = await getTestimonials(locale);
      setItems(loaded);
      setOriginal(loaded);
      setLoading(false);
    })();
    void loadJobs();
  }, [locale]);

  const writeArticle = async (id: string) => {
    setWritingId(id);
    setProblem('');
    try {
      const job = await writeReviewArticle(id);
      setJobs((prev) => ({ ...prev, [id]: job }));
    } catch (error) {
      setProblem(`No se pudo escribir el artículo: ${error instanceof Error ? error.message : String(error)}`);
      void loadJobs();
    } finally {
      setWritingId('');
    }
  };

  const dirty = useMemo(
    () => JSON.stringify(items) !== JSON.stringify(original),
    [items, original]
  );

  const pending = items.filter((t) => t.approved === false).length;

  const update = (id: string, patch: Partial<TestimonialRecord>) =>
    setItems((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const remove = (id: string) => setItems((prev) => prev.filter((t) => t.id !== id));

  const save = async () => {
    setSaving(true);
    setProblem('');
    try {
      // Empty rows are the cost of an "add" button; they are dropped rather
      // than written, so a half-finished entry cannot reach the site.
      const cleaned = items.filter((t) => t.name.trim() && t.review.trim());
      await saveTestimonials(cleaned, locale);
      setItems(cleaned);
      setOriginal(cleaned);
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (error) {
      // The save used to swallow its own failure and report success. Never
      // again: if this did not reach KV, it says so.
      setProblem(
        `No se pudo guardar: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      setSaving(false);
    }
  };

  const field =
    'w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-base text-ink outline-none transition focus:border-lagoon';
  const card = 'rounded-3xl border border-ink/12 bg-white p-5 shadow-sm';

  if (loading) {
    return <p className="p-8 text-center text-sm text-ink-light">Cargando reseñas…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl border border-ink/12 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-2xl font-bold text-ink sm:text-3xl">Reseñas</h2>
          <p className="mt-1 text-sm text-ink-light">
            {items.length} en total
            {pending > 0 && (
              <>
                {' · '}
                <strong className="text-sunset-dark">
                  {pending} esperando aprobación
                </strong>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setItems((prev) => [blank(), ...prev])}
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm font-bold text-ink-soft transition hover:border-lagoon hover:text-ink"
          >
            <FaPlus /> Añadir reseña
          </button>
          {dirty && (
            <button
              type="button"
              onClick={() => setItems(original)}
              className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm font-bold text-ink-soft transition hover:border-hibiscus"
            >
              <FaUndo /> Descartar cambios
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-2 rounded-full bg-jungle-dark px-6 py-2.5 text-sm font-bold uppercase tracking-[0.1em] text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {saved ? <><FaCheck /> Guardado</> : <><FaSave /> {saving ? 'Guardando…' : 'Guardar'}</>}
          </button>
        </div>
      </div>

      {problem && (
        <p className="rounded-2xl border border-hibiscus/40 bg-hibiscus/10 p-5 text-sm text-hibiscus-dark">
          {problem}
        </p>
      )}

      {items.length === 0 && (
        <p className="rounded-3xl border border-dashed border-ink/20 p-10 text-center text-sm text-ink-light">
          Todavía no hay reseñas. Añade una, o espera a que un visitante deje la suya.
        </p>
      )}

      {items.map((t) => {
        const hidden = t.approved === false;
        return (
          <section
            key={t.id}
            className={`${card} ${hidden ? 'border-sunset/50 bg-sunset/5' : ''}`}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Stars value={t.rating} onChange={(v) => update(t.id, { rating: v })} />
                <span className="text-xs text-ink-light">{t.createdAt}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => update(t.id, { approved: hidden })}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                    hidden
                      ? 'border-jungle bg-jungle/10 text-jungle-dark hover:brightness-95'
                      : 'border-ink/20 text-ink-soft hover:border-sunset'
                  }`}
                >
                  {hidden ? <><FaEye /> Publicar</> : <><FaEyeSlash /> Ocultar</>}
                </button>
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2 text-xs font-bold text-hibiscus-dark transition hover:border-hibiscus"
                >
                  <FaTrash /> Eliminar
                </button>
              </div>
            </div>

            {hidden && (
              <p className="mb-4 rounded-xl bg-sunset/15 px-4 py-2.5 text-xs font-semibold text-ink-soft">
                Esta reseña todavía no se ve en el sitio. La dejó un visitante y
                espera tu aprobación.
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-ink-light">
                  Nombre
                </span>
                <input
                  className={field}
                  value={t.name}
                  onChange={(e) => update(t.id, { name: e.target.value })}
                  placeholder="Quién la escribió"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-ink-light">
                  Correo <span className="font-normal normal-case">(no se publica)</span>
                </span>
                <input
                  className={field}
                  value={t.email}
                  onChange={(e) => update(t.id, { email: e.target.value })}
                  placeholder="opcional"
                />
              </label>
            </div>

            <label className="mt-3 block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-ink-light">
                Reseña
              </span>
              <textarea
                className={`${field} min-h-[8rem] leading-relaxed`}
                value={t.review}
                onChange={(e) => update(t.id, { review: e.target.value })}
                placeholder="Lo que contaron sobre el día"
              />
            </label>

            <label className="mt-3 block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-ink-light">
                Foto (URL)
              </span>
              <div className="flex items-center gap-3">
                {t.profileImage && (
                  <img
                    src={t.profileImage}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                )}
                <input
                  className={field}
                  value={t.profileImage || ''}
                  onChange={(e) => update(t.id, { profileImage: e.target.value })}
                  placeholder="https://…"
                />
              </div>
            </label>

            <GuestDetails
              review={t}
              savedReview={original.find((entry) => entry.id === t.id)}
              job={jobs[t.id]}
              writing={writingId === t.id}
              onWrite={() => void writeArticle(t.id)}
              onUsePhoto={(url) => update(t.id, { profileImage: reviewThumbnail(url) })}
            />
          </section>
        );
      })}
    </div>
  );
};

export default TestimonialsAdmin;
