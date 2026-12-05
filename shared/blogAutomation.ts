import { DEFAULT_TRAVELER_REGIONS, TRAVELER_REGIONS, type TravelerRegionId } from './travelerPersonas';

export type BlogAutomationInterval = 6 | 12 | 24;
export type BlogAutomationStatus = 'never' | 'running' | 'success' | 'failed';
/**
 * What kind of article a run writes.
 *
 * `traveler-story` — a guest's own account of one tour, told by a different
 *   traveller every day (see shared/travelerPersonas.ts).
 * `editorial` — the operator's own guide/list/FAQ formats.
 * `mixed` — two stories, then one editorial piece, and round again.
 */
export type BlogAutomationStyle = 'traveler-story' | 'editorial' | 'mixed';

/** The site's own clock. The Dominican Republic keeps UTC−4 all year, no DST. */
export const SITE_UTC_OFFSET_HOURS = -4;

export interface BlogAutomationConfig {
  enabled: boolean;
  intervalHours: BlogAutomationInterval;
  /** Local hour (0–23, Santo Domingo time) the daily article goes out. */
  publishHour: number;
  /** Publish straight to the blog, or keep each article as a hidden draft. */
  autoPublish: boolean;
  style: BlogAutomationStyle;
  /** Where the day's traveller comes from. */
  regions: TravelerRegionId[];
  lastStatus: BlogAutomationStatus;
  lastRunStartedAt: string | null;
  lastRunAt: string | null;
  lastError: string;
  lastArticleTitle: string;
  lastTourTitle: string;
  lastProvider: string;
  lastModel: string;
  /** Who told the last story, in one line. */
  lastTraveler: string;
  /** Recent traveller keys, newest first, so the next ones differ. */
  recentTravelers: string[];
  /** Failed attempts in the current period, so a bad day retries a little and then stops. */
  failedAttempts: number;
  runCount: number;
}

/**
 * On by default. The daily article is what this feature is for, and an "off"
 * default meant a fresh deployment wrote nothing until somebody found the
 * checkbox. A choice the admin saved — on or off — is always kept.
 */
export const DEFAULT_BLOG_AUTOMATION_CONFIG: BlogAutomationConfig = {
  enabled: true,
  intervalHours: 24,
  publishHour: 8,
  autoPublish: true,
  style: 'traveler-story',
  regions: [...DEFAULT_TRAVELER_REGIONS],
  lastStatus: 'never',
  lastRunStartedAt: null,
  lastRunAt: null,
  lastError: '',
  lastArticleTitle: '',
  lastTourTitle: '',
  lastProvider: '',
  lastModel: '',
  lastTraveler: '',
  recentTravelers: [],
  failedAttempts: 0,
  runCount: 0,
};

const REGION_IDS = new Set<string>(TRAVELER_REGIONS.map((region) => region.id));

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export const normalizeBlogAutomationConfig = (value: unknown): BlogAutomationConfig => {
  const record =
    value && typeof value === 'object'
      ? (value as Partial<BlogAutomationConfig>)
      : {};
  const intervalHours =
    record.intervalHours === 6 || record.intervalHours === 12 || record.intervalHours === 24
      ? record.intervalHours
      : DEFAULT_BLOG_AUTOMATION_CONFIG.intervalHours;
  const lastStatus =
    record.lastStatus === 'running' ||
    record.lastStatus === 'success' ||
    record.lastStatus === 'failed'
      ? record.lastStatus
      : 'never';
  const style =
    record.style === 'editorial' || record.style === 'mixed' || record.style === 'traveler-story'
      ? record.style
      : DEFAULT_BLOG_AUTOMATION_CONFIG.style;
  const regions = Array.isArray(record.regions)
    ? record.regions.filter((id): id is TravelerRegionId => REGION_IDS.has(String(id)))
    : [];
  const publishHour = Number(record.publishHour);

  return {
    ...DEFAULT_BLOG_AUTOMATION_CONFIG,
    enabled: typeof record.enabled === 'boolean' ? record.enabled : DEFAULT_BLOG_AUTOMATION_CONFIG.enabled,
    intervalHours,
    publishHour: Number.isInteger(publishHour) && publishHour >= 0 && publishHour <= 23
      ? publishHour
      : DEFAULT_BLOG_AUTOMATION_CONFIG.publishHour,
    autoPublish: typeof record.autoPublish === 'boolean' ? record.autoPublish : DEFAULT_BLOG_AUTOMATION_CONFIG.autoPublish,
    style,
    regions: regions.length ? [...new Set(regions)] : [...DEFAULT_TRAVELER_REGIONS],
    lastStatus,
    lastRunStartedAt: typeof record.lastRunStartedAt === 'string' ? record.lastRunStartedAt : null,
    lastRunAt: typeof record.lastRunAt === 'string' ? record.lastRunAt : null,
    lastError: text(record.lastError),
    lastArticleTitle: text(record.lastArticleTitle),
    lastTourTitle: text(record.lastTourTitle),
    lastProvider: text(record.lastProvider),
    lastModel: text(record.lastModel),
    lastTraveler: text(record.lastTraveler),
    recentTravelers: Array.isArray(record.recentTravelers)
      ? record.recentTravelers.filter((key): key is string => typeof key === 'string').slice(0, 12)
      : [],
    failedAttempts: Number.isSafeInteger(record.failedAttempts) && Number(record.failedAttempts) > 0
      ? Number(record.failedAttempts)
      : 0,
    runCount: Number.isSafeInteger(record.runCount) && Number(record.runCount) > 0
      ? Number(record.runCount)
      : 0,
  };
};

/** "2026-12-04" on the site's own calendar. */
export const siteDay = (time: number): string =>
  new Date(time + SITE_UTC_OFFSET_HOURS * 3_600_000).toISOString().slice(0, 10);

/** 0–23 on the site's own clock. */
export const siteHour = (time: number): number =>
  new Date(time + SITE_UTC_OFFSET_HOURS * 3_600_000).getUTCHours();

/** How many failed tries a period gets before it waits for the next one. */
export const MAX_ATTEMPTS_PER_PERIOD = 3;
/** A run still marked "running" after this long died without saying so. */
export const STALE_RUN_MS = 30 * 60 * 1000;

/**
 * Whether a run is due at `now`. One rule for the cron and for the admin's
 * "next article" line, so they cannot disagree.
 *
 * Daily: once per site-calendar day, from the chosen hour on (a missed tick
 * catches up at the next one). Six/twelve hours: by elapsed time since the
 * last successful article. A failure is retried hourly, up to three times,
 * and then the period is skipped rather than hammering a dead provider.
 */
export const isAutomationDue = (config: BlogAutomationConfig, now: number): boolean => {
  if (!config.enabled) return false;
  const started = config.lastRunStartedAt ? Date.parse(config.lastRunStartedAt) : NaN;
  if (config.lastStatus === 'running' && Number.isFinite(started) && now - started < STALE_RUN_MS) return false;

  const lastSuccess = config.lastRunAt ? Date.parse(config.lastRunAt) : NaN;
  const failedRecently = config.lastStatus === 'failed' && Number.isFinite(started);
  if (failedRecently && now - started < 55 * 60 * 1000) return false;

  if (config.intervalHours === 24) {
    const today = siteDay(now);
    if (siteHour(now) < config.publishHour) return false;
    if (Number.isFinite(lastSuccess) && siteDay(lastSuccess) === today) return false;
    if (failedRecently && siteDay(started) === today && config.failedAttempts >= MAX_ATTEMPTS_PER_PERIOD) return false;
    return true;
  }

  const interval = config.intervalHours * 3_600_000;
  // Five minutes of slack: an hourly cron fires a few seconds either side.
  if (Number.isFinite(lastSuccess) && now - lastSuccess < interval - 5 * 60 * 1000) return false;
  if (failedRecently && config.failedAttempts >= MAX_ATTEMPTS_PER_PERIOD && now - started < interval) return false;
  return true;
};

/** When the next article should go out, for the admin panel. */
export const nextAutomationRun = (config: BlogAutomationConfig, now: number): number | null => {
  if (!config.enabled) return null;
  if (isAutomationDue(config, now)) return now;
  for (let hour = 1; hour <= 48; hour += 1) {
    const at = Math.floor(now / 3_600_000) * 3_600_000 + hour * 3_600_000;
    if (isAutomationDue(config, at)) return at;
  }
  return null;
};
