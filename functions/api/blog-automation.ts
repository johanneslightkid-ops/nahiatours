import { verifyAdminRequest } from '../../shared/adminAuth';
import {
  DEFAULT_BLOG_AUTOMATION_CONFIG,
  nextAutomationRun,
  normalizeBlogAutomationConfig,
  type BlogAutomationConfig,
} from '../../shared/blogAutomation';
import { TRAVELER_REGIONS } from '../../shared/travelerPersonas';
import { planNextArticle, runBlogAutomationOnce } from '../../worker/blogAutomation';

/**
 * Admin side of the daily blog article.
 *
 *   load  — the saved settings, the last run, when the next one is due and
 *           who will tell it (no tokens spent).
 *   save  — schedule, publishing, article style and traveller regions.
 *   run   — write one article now, whatever the schedule says. Takes one to
 *           three minutes: four languages, one AI call each.
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });

const REGION_IDS = new Set<string>(TRAVELER_REGIONS.map((region) => region.id));

/** The extras the panel shows beside the settings. Never fatal. */
const describeNext = async (env: Record<string, any>, config: BlogAutomationConfig) => {
  const now = Date.now();
  const next = nextAutomationRun(config, now);
  try {
    const plan = await planNextArticle(env, config, now);
    return {
      nextRunAt: next ? new Date(next).toISOString() : null,
      next: { kind: plan.kind, tour: plan.tour.title, summary: plan.summary },
    };
  } catch (error) {
    return {
      nextRunAt: next ? new Date(next).toISOString() : null,
      next: null,
      planError: error instanceof Error ? error.message : String(error),
    };
  }
};

export async function onRequest(context: { request: Request; env: Record<string, any> }) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);

  const auth = await verifyAdminRequest(env, request);
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status);

  const kv = env.DATA_KV_F ?? env.DATA_KV;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') {
    return json({ ok: false, error: 'Automatic blog generation requires the site KV namespace.' }, 503);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'Expected a valid JSON request body.' }, 400);
  }

  try {
    const raw = await kv.get('blog-automation');
    let current = DEFAULT_BLOG_AUTOMATION_CONFIG;
    if (raw !== null) {
      try {
        current = normalizeBlogAutomationConfig(JSON.parse(raw));
      } catch {
        return json({ ok: false, error: 'Saved automation settings are invalid JSON; correct them in site KV before continuing.' }, 500);
      }
    }

    if (body.action === 'load') {
      return json({ ok: true, config: current, ...(await describeNext(env, current)) });
    }

    if (body.action === 'run') {
      try {
        const config = await runBlogAutomationOnce(env, Date.now(), true);
        return json({ ok: true, config, ...(await describeNext(env, config)) });
      } catch (error) {
        // A 200 with ok:false, like /api/ai: the request worked, the writing
        // did not, and the panel shows the provider's own reason.
        const raw = await kv.get('blog-automation');
        const config = raw ? normalizeBlogAutomationConfig(JSON.parse(raw)) : current;
        return json({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
          config,
          ...(await describeNext(env, config)),
        });
      }
    }

    if (body.action !== 'save') return json({ ok: false, error: 'Unknown blog automation action.' }, 400);
    if (typeof body.enabled !== 'boolean') return json({ ok: false, error: 'Choose whether automatic generation is enabled.' }, 400);
    if (body.intervalHours !== 6 && body.intervalHours !== 12 && body.intervalHours !== 24) {
      return json({ ok: false, error: 'Generation interval must be 6, 12, or 24 hours.' }, 400);
    }
    if (body.publishHour !== undefined && !(Number.isInteger(body.publishHour) && Number(body.publishHour) >= 0 && Number(body.publishHour) <= 23)) {
      return json({ ok: false, error: 'The publishing hour must be between 0 and 23.' }, 400);
    }
    if (body.style !== undefined && body.style !== 'traveler-story' && body.style !== 'editorial' && body.style !== 'mixed') {
      return json({ ok: false, error: 'Unknown article style.' }, 400);
    }
    if (body.regions !== undefined) {
      if (!Array.isArray(body.regions) || !body.regions.every((id) => REGION_IDS.has(String(id)))) {
        return json({ ok: false, error: 'Unknown traveller region.' }, 400);
      }
      if (!body.regions.length) return json({ ok: false, error: 'Choose at least one region travellers come from.' }, 400);
    }

    const config = normalizeBlogAutomationConfig({
      ...current,
      enabled: body.enabled,
      intervalHours: body.intervalHours,
      ...(body.publishHour !== undefined ? { publishHour: body.publishHour } : {}),
      ...(typeof body.autoPublish === 'boolean' ? { autoPublish: body.autoPublish } : {}),
      ...(body.style !== undefined ? { style: body.style } : {}),
      ...(body.regions !== undefined ? { regions: body.regions } : {}),
    });
    await kv.put('blog-automation', JSON.stringify(config));
    return json({ ok: true, config, ...(await describeNext(env, config)) });
  } catch (error) {
    console.error('[blog automation] Failed to load or save settings:', error);
    return json({
      ok: false,
      error: error instanceof Error ? error.message : 'Could not access blog automation settings.',
    }, 503);
  }
}
