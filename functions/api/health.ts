/**
 * What is actually deployed here.
 *
 * Two questions cost a working day each this month, and neither could be
 * answered from a browser:
 *
 *   1. "beautiful-tours.com is showing the other site." Which branch built
 *      what is being served? Nothing in the page says. Three sites share this
 *      repository and one Cloudflare account, and the only way to tell them
 *      apart was to look at the design and guess.
 *   2. "The blog generator says there is no AI binding." Is that true of this
 *      deployment, or is it reporting a stale build? Bindings live in
 *      wrangler.toml, are applied at deploy time, and are invisible afterwards
 *      without dashboard access.
 *
 * So this endpoint says. It is deliberately public and deliberately boring: a
 * Worker name, the commit it was built from, when, and which bindings arrived
 * with it — reported as booleans, never as values. Knowing that a KV namespace
 * is bound tells an attacker nothing; it tells an operator everything.
 *
 * NOTHING SECRET GOES IN HERE. Not a key, not a namespace id, not a password,
 * not the contents of a var. If a future field cannot be printed on a postcard
 * it does not belong in this file.
 */

/**
 * Where the four fields come from, and why none of them needs a build step.
 *
 *   SITE and SITE_BRANCH are [vars] in each branch's own wrangler.toml. They
 *   are the answer to "which branch built this", and they are trustworthy
 *   precisely because they are committed next to the `name` they describe: a
 *   deploy from the wrong branch carries the wrong branch's answer, which is
 *   exactly what it should say.
 *
 *   BUILD_COMMIT and BUILD_TIME are passed by the deploy workflow with
 *   `wrangler deploy --var`, so they cost nothing at build time and are absent
 *   rather than wrong on a deploy that did not set them.
 */
import { normalizeBlogAutomationConfig } from '../../shared/blogAutomation';

/**
 * Whether the daily article writer is on and how its last run went — the
 * question "is the automatic blog working?" otherwise needs the admin
 * password. Timestamps, a status word, counts, and the provider's error with
 * anything key-shaped masked; never a prompt, a key or an article.
 */
const mask = (value: unknown): string =>
  String(value ?? '')
    .replace(/\b(sk|pk|rk)-[A-Za-z0-9_\-]{6,}/gi, '$1-…')
    .replace(/[A-Za-z0-9_\-]{32,}/g, '…')
    .slice(0, 240);

const automationStatus = async (kv: any) => {
  if (!kv || typeof kv.get !== 'function') return null;
  try {
    const raw = await kv.get('blog-automation');
    const queueRaw = await kv.get('review-article-queue');
    const saved = raw ? JSON.parse(raw) : null;
    const config = normalizeBlogAutomationConfig(saved);
    const jobs: any[] = queueRaw ? JSON.parse(queueRaw)?.jobs ?? [] : [];
    return {
      saved: Boolean(saved),
      enabled: config.enabled,
      intervalHours: config?.intervalHours ?? 24,
      publishHour: config?.publishHour ?? 8,
      autoPublish: config?.autoPublish !== false,
      lastStatus: config?.lastStatus ?? 'idle',
      lastRunStartedAt: config?.lastRunStartedAt || null,
      lastRunAt: config?.lastRunAt || null,
      lastProvider: config?.lastProvider || null,
      lastModel: config?.lastModel || null,
      lastError: config?.lastError ? mask(config.lastError) : null,
      failedAttempts: config?.failedAttempts ?? 0,
      runCount: config?.runCount ?? 0,
      guestArticles: {
        waiting: jobs.filter((job) => job?.status === 'waiting').length,
        done: jobs.filter((job) => job?.status === 'done').length,
        failed: jobs.filter((job) => job?.status === 'failed').length,
      },
    };
  } catch (error) {
    return { error: mask(error instanceof Error ? error.message : error) };
  }
};

const text = (v: unknown, fallback: string): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fallback;

export async function onRequest(context: { request: Request; env: Record<string, any> }) {
  const { request, env } = context;
  const url = new URL(request.url);

  const site = text(env.SITE, 'unknown');
  const branch = text(env.SITE_BRANCH, 'unknown');
  const commit = text(env.BUILD_COMMIT, 'unknown');
  const builtAt = text(env.BUILD_TIME, 'unknown');

  const kv = env.DATA_KV_F ?? env.DATA_KV;

  return new Response(
    JSON.stringify(
      {
        ok: true,
        host: url.hostname,
        // Which build is answering. This is the whole point of the endpoint:
        // open it on two domains and you know instantly whether they are
        // serving the same thing.
        build: { site, branch, commit, builtAt },
        bindings: {
          // `true` means /api/ai can generate with no credentials at all.
          ai: Boolean(env.AI),
          // `true` means admin edits persist. `false` means the site reads the
          // JSON bundled in the build and every save is lost.
          kv: Boolean(kv && typeof kv.get === 'function'),
          kvBinding: env.DATA_KV_F ? 'DATA_KV_F' : env.DATA_KV ? 'DATA_KV' : null,
          assets: Boolean(env.ASSETS && typeof env.ASSETS.fetch === 'function'),
        },
        // Set means this deployment redirects every other hostname to that
        // one — the setting that would make a second site look like the first.
        canonicalHost: typeof env.CANONICAL_HOST === 'string' ? env.CANONICAL_HOST : null,
        // The daily blog article (worker/blogAutomation.ts) and guest-story
        // articles (worker/reviewArticles.ts), both written by the hourly cron.
        blogAutomation: await automationStatus(kv),
        time: new Date().toISOString(),
      },
      null,
      2
    ),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        // Never cached: a stale answer about which build is live is worse than
        // no answer, because it is believed.
        'Cache-Control': 'no-store',
      },
    }
  );
}
