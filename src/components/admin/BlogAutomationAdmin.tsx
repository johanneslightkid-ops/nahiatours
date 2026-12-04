import React, { useEffect, useState } from 'react';
import {
  DEFAULT_BLOG_AUTOMATION_CONFIG,
  type BlogAutomationConfig,
  type BlogAutomationInterval,
  type BlogAutomationStyle,
} from '../../../shared/blogAutomation';
import { TRAVELER_REGIONS, type TravelerRegionId } from '../../../shared/travelerPersonas';
import {
  loadBlogAutomation,
  runBlogAutomationNow,
  saveBlogAutomation,
  type AutomationState,
} from '../../services/blogAutomationService';

/**
 * Admin → Blog → Historias diarias.
 *
 * One article a day (or every 6/12 h), in all four languages, about the next
 * tour in the rotation and told by a different traveller each time. The panel
 * says what happened last, what comes next and who will tell it, so the
 * operator never has to guess whether the robot is working.
 */

const formatDate = (value: string | null): string => {
  if (!value) return 'Todavía no se ha ejecutado';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Fecha no disponible'
    : new Intl.DateTimeFormat('es-DO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Santo_Domingo' }).format(date);
};

const STATUS_LABEL: Record<BlogAutomationConfig['lastStatus'], string> = {
  never: 'Sin ejecuciones',
  running: 'Escribiendo…',
  success: 'Completado',
  failed: 'Falló',
};

const STYLE_OPTIONS: Array<{ value: BlogAutomationStyle; label: string; hint: string }> = [
  {
    value: 'traveler-story',
    label: 'Historias de viajeros',
    hint: 'Un viajero distinto cada día cuenta su día en la excursión: de dónde viene, con quién viaja, por qué vino.',
  },
  {
    value: 'mixed',
    label: 'Mixto',
    hint: 'Dos historias de viajeros y luego un artículo editorial (guía, lista, preguntas frecuentes).',
  },
  {
    value: 'editorial',
    label: 'Solo editorial',
    hint: 'Guías, listas y preguntas frecuentes escritas por la agencia.',
  },
];

const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

const BlogAutomationAdmin: React.FC = () => {
  const [config, setConfig] = useState<BlogAutomationConfig>(DEFAULT_BLOG_AUTOMATION_CONFIG);
  const [state, setState] = useState<Omit<AutomationState, 'config'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  const apply = ({ config: next, ...rest }: AutomationState) => {
    setConfig(next);
    setState(rest);
  };

  useEffect(() => {
    loadBlogAutomation()
      .then(apply)
      .catch((error: unknown) => setProblem(error instanceof Error ? error.message : String(error)))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    setProblem('');
    setNotice('');
    try {
      apply(await saveBlogAutomation({
        enabled: config.enabled,
        intervalHours: config.intervalHours,
        publishHour: config.publishHour,
        autoPublish: config.autoPublish,
        style: config.style,
        regions: config.regions,
      }));
      setNotice('Preferencias guardadas.');
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };

  const runNow = async () => {
    setRunning(true);
    setProblem('');
    setNotice('');
    try {
      const result = await runBlogAutomationNow();
      apply(result);
      if (result.error) setProblem(result.error);
      else {
        setNotice(
          result.config.autoPublish
            ? `Publicado en los cuatro idiomas: «${result.config.lastArticleTitle}».`
            : `Guardado como borrador en los cuatro idiomas: «${result.config.lastArticleTitle}». Revísalo en «Gestionar artículos».`
        );
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setRunning(false);
    }
  };

  const toggleRegion = (id: TravelerRegionId) =>
    setConfig((current) => {
      const has = current.regions.includes(id);
      const regions = has ? current.regions.filter((region) => region !== id) : [...current.regions, id];
      return { ...current, regions: regions.length ? regions : current.regions };
    });

  const busy = loading || saving || running;
  const inputClass = 'rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm text-ink focus:border-lagoon focus:outline-none focus:ring-2 focus:ring-lagoon/20';
  const usesTravelers = config.style !== 'editorial';

  return (
    <div className="space-y-6">
      <header className="flex items-start gap-3">
        <span aria-hidden="true" className="rounded-2xl bg-lagoon/10 px-3 py-2 text-sm font-black text-lagoon-dark">IA</span>
        <div>
          <h2 className="text-2xl font-bold text-ink">Historias diarias del blog</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-ink-light">
            Cada día se escribe un artículo nuevo en inglés, español, francés y alemán sobre la siguiente excursión del catálogo.
            En modo «Historias de viajeros» lo cuenta un viajero distinto cada vez: una pareja de Toronto en su aniversario,
            una familia de Monterrey en vacaciones escolares, tres amigas de Lyon celebrando un cumpleaños… La historia se
            escribe primero en el idioma del viajero y luego se adapta a los demás. Usa el proveedor de IA activo
            (por ejemplo ChatGPT) con las demás como respaldo.
          </p>
        </div>
      </header>

      <section className="grid gap-5 rounded-2xl border border-ink/10 bg-white p-5 md:grid-cols-2">
        <label className="flex cursor-pointer items-start gap-3 md:col-span-2">
          <input
            type="checkbox"
            checked={config.enabled}
            disabled={busy}
            onChange={(event) => setConfig((current) => ({ ...current, enabled: event.target.checked }))}
            className="mt-1 h-4 w-4 accent-lagoon-dark"
          />
          <span>
            <strong className="block text-ink">Escribir artículos automáticamente</strong>
            <span className="mt-1 block text-xs text-ink-light">Desactivado por defecto. Guarda para que empiece.</span>
          </span>
        </label>

        <label className="space-y-1 text-sm font-semibold text-ink">
          <span className="block">Frecuencia</span>
          <select
            value={config.intervalHours}
            disabled={busy}
            onChange={(event) => setConfig((current) => ({
              ...current,
              intervalHours: Number(event.target.value) as BlogAutomationInterval,
            }))}
            className={inputClass}
          >
            <option value={24}>Un artículo al día</option>
            <option value={12}>Cada 12 horas</option>
            <option value={6}>Cada 6 horas</option>
          </select>
        </label>

        <label className="space-y-1 text-sm font-semibold text-ink">
          <span className="block">Hora de publicación (hora de Santo Domingo)</span>
          <select
            value={config.publishHour}
            disabled={busy || config.intervalHours !== 24}
            onChange={(event) => setConfig((current) => ({ ...current, publishHour: Number(event.target.value) }))}
            className={inputClass}
          >
            {Array.from({ length: 24 }, (_, hour) => (
              <option key={hour} value={hour}>{hourLabel(hour)}</option>
            ))}
          </select>
          <span className="block text-xs font-normal text-ink-light">
            {config.intervalHours === 24
              ? 'Sale en la primera hora en punto a partir de esta hora.'
              : 'Con 6 o 12 horas se cuenta desde el último artículo.'}
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3 md:col-span-2">
          <input
            type="checkbox"
            checked={config.autoPublish}
            disabled={busy}
            onChange={(event) => setConfig((current) => ({ ...current, autoPublish: event.target.checked }))}
            className="mt-1 h-4 w-4 accent-lagoon-dark"
          />
          <span>
            <strong className="block text-ink">Publicar directamente en el blog</strong>
            <span className="mt-1 block text-xs text-ink-light">
              Desmárcalo para guardarlos como borradores ocultos y publicarlos tú desde «Gestionar artículos».
            </span>
          </span>
        </label>

        <fieldset className="space-y-2 md:col-span-2">
          <legend className="text-sm font-semibold text-ink">Tipo de artículo</legend>
          <div className="grid gap-3 md:grid-cols-3">
            {STYLE_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={`cursor-pointer rounded-2xl border p-4 text-sm transition ${
                  config.style === option.value ? 'border-lagoon-dark bg-lagoon/10' : 'border-ink/15 hover:border-lagoon'
                }`}
              >
                <input
                  type="radio"
                  name="automation-style"
                  value={option.value}
                  checked={config.style === option.value}
                  disabled={busy}
                  onChange={() => setConfig((current) => ({ ...current, style: option.value }))}
                  className="sr-only"
                />
                <strong className="block text-ink">{option.label}</strong>
                <span className="mt-1 block text-xs text-ink-light">{option.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {usesTravelers && (
          <fieldset className="space-y-2 md:col-span-2">
            <legend className="text-sm font-semibold text-ink">¿De dónde vienen los viajeros?</legend>
            <p className="text-xs text-ink-light">
              Se alternan cada día, con más peso para Estados Unidos. Nunca se repite la región, el tipo de grupo
              ni el motivo del viaje de los últimos días.
            </p>
            <div className="flex flex-wrap gap-2">
              {TRAVELER_REGIONS.map((region) => {
                const on = config.regions.includes(region.id);
                return (
                  <button
                    key={region.id}
                    type="button"
                    aria-pressed={on}
                    disabled={busy || (on && config.regions.length === 1)}
                    onClick={() => toggleRegion(region.id)}
                    className={`rounded-full px-4 py-2 text-sm font-bold transition disabled:opacity-60 ${
                      on ? 'bg-lagoon-dark text-white' : 'border border-ink/15 bg-white text-ink-soft hover:border-lagoon'
                    }`}
                  >
                    {region.label.es}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-lagoon-dark px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {loading ? 'Cargando…' : saving ? 'Guardando…' : 'Guardar preferencias'}
        </button>
        <button
          type="button"
          onClick={() => void runNow()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full border border-lagoon-dark px-5 py-2.5 text-sm font-bold text-lagoon-dark transition hover:bg-lagoon/10 disabled:opacity-50"
        >
          {running ? 'Escribiendo en 4 idiomas… (1–3 min)' : 'Escribir uno ahora'}
        </button>
        {running && <span className="text-xs text-ink-light">No cierres esta pestaña.</span>}
      </div>
      {notice && <p role="status" className="rounded-xl bg-jungle/10 p-3 text-sm font-semibold text-jungle-dark">{notice}</p>}
      {problem && <p role="alert" className="whitespace-pre-wrap rounded-xl bg-hibiscus/10 p-3 text-sm font-semibold text-hibiscus-dark">{problem}</p>}

      <section className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 rounded-2xl border border-ink/10 bg-white p-5">
          <h3 className="font-bold text-ink">Siguiente artículo</h3>
          <p className="text-sm text-ink-soft">
            {config.enabled
              ? state?.nextRunAt ? formatDate(state.nextRunAt) : 'en la próxima hora en punto'
              : 'Pausado — actívalo y guarda.'}
          </p>
          {state?.next && (
            <>
              <p className="text-sm text-ink-soft">Excursión: <strong>{state.next.tour}</strong></p>
              <p className="text-sm text-ink-soft">
                {state.next.kind === 'traveler-story' ? 'Lo cuenta: ' : 'Formato: '}
                <span className="text-ink">{state.next.summary}</span>
              </p>
            </>
          )}
          {state?.planError && <p className="text-sm text-hibiscus-dark">{state.planError}</p>}
        </div>

        <div className="space-y-2 rounded-2xl border border-ink/10 bg-white p-5">
          <h3 className="font-bold text-ink">Última ejecución</h3>
          <p className="text-sm text-ink-soft">
            Estado: <strong>{STATUS_LABEL[config.lastStatus]}</strong>
            {' · '}{formatDate(config.lastRunStartedAt)}
          </p>
          {config.lastRunAt && <p className="text-sm text-ink-soft">Último artículo: {formatDate(config.lastRunAt)}</p>}
          {config.lastArticleTitle && (
            <p className="text-sm text-ink-soft">
              <strong>{config.lastArticleTitle}</strong> · {config.lastTourTitle}
            </p>
          )}
          {config.lastTraveler && <p className="text-sm text-ink-soft">Viajeros: {config.lastTraveler}</p>}
          {config.lastProvider && (
            <p className="text-xs text-ink-light">Escrito con: {config.lastProvider} · {config.lastModel}</p>
          )}
          {config.lastError && (
            <p className="whitespace-pre-wrap rounded-xl bg-hibiscus/10 p-3 text-sm font-semibold text-hibiscus-dark">
              {config.lastError}
            </p>
          )}
          <p className="text-xs text-ink-light">Artículos escritos: {config.runCount}.</p>
        </div>
      </section>

      <p className="text-xs leading-relaxed text-ink-light">
        Los viajeros son personajes compuestos, inspirados en el tipo de huéspedes que hacen cada excursión. El blog lo
        indica en cada historia, para que nadie la lea como una reseña real. Los textos no inventan precios, horarios ni
        lo que incluye la excursión: se limitan a la descripción del catálogo. Las fotos salen del banco de imágenes o,
        si no hay coincidencias, de la galería de la propia excursión.
      </p>
    </div>
  );
};

export default BlogAutomationAdmin;
