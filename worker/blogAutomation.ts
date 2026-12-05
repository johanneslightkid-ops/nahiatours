import { BLOG_AUDIENCE_PRESETS, findAudiencePreset } from '../src/lib/blogAudiencePresets';
import { BLOG_IMAGE_TAGS } from '../src/lib/blogImageTags';
import { templateById } from '../src/lib/blogTemplates';
import {
  MAX_ATTEMPTS_PER_PERIOD,
  isAutomationDue,
  normalizeBlogAutomationConfig,
  siteDay,
  type BlogAutomationConfig,
} from '../shared/blogAutomation';
import {
  describePersona,
  pickTravelerPersona,
  tourIndexForRun,
  type ContentLocale,
  type TravelerPersona,
} from '../shared/travelerPersonas';
import { generateAutomationText } from '../functions/api/ai';

/**
 * The daily blog article.
 *
 * Once a day (or every six/twelve hours, as the admin chose) the hourly cron
 * finds a run due and writes ONE article in every language the site speaks:
 *
 *   1. The next tour, from a shuffled pass through the catalogue so every tour
 *      gets its turn before any gets a second one.
 *   2. Today's traveller (shared/travelerPersonas.ts): where they live, their
 *      background, who they are travelling with, why they came, and one piece
 *      of real life they brought along. Never the same region, party or reason
 *      as the last few days.
 *   3. The story, written first in the traveller's own language when the site
 *      speaks it (a family from Monterrey writes in Spanish, a couple from Lyon
 *      in French), then adapted — not translated — into the others.
 *   4. All editions saved together, published or held as drafts, with the
 *      tour linked so the reader can book it.
 *
 * Every language is written or none is: a half-published article would show
 * up in English and be missing in German, which is worse than a day without.
 */

const AUTOMATION_KEY = 'blog-automation';
export const LOCALES = ['en', 'es', 'fr', 'de'] as const;
export type Locale = (typeof LOCALES)[number];

export const LANGUAGE_NAME: Record<Locale, string> = {
  en: 'English',
  es: 'natural Latin American Spanish',
  fr: 'idiomatic French',
  de: 'natural German',
};

interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

export interface AutomationEnv {
  DATA_KV_F?: KVNamespace;
  DATA_KV?: KVNamespace;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  SITE_URL?: string;
  [key: string]: unknown;
}

export interface TourRecord {
  id: number;
  title: string;
  description: string;
  images: string[];
}

interface PoolImage {
  id: string;
  url: string;
  title: string;
  alt: string;
  categories: string[];
  excursions: string[];
  audiences: string[];
  hashtags: string[];
}

export interface GeneratedArticle {
  title: string;
  travelers: string;
  caption: string;
  tags: string[];
  prelude: string;
  body: string;
}

type ArticleKind = 'traveler-story' | 'editorial';

export const kvFor = (env: AutomationEnv): KVNamespace => {
  const kv = env.DATA_KV_F ?? env.DATA_KV;
  if (!kv) throw new Error('Scheduled blog generation requires this site’s KV namespace.');
  return kv;
};

const parseJson = (value: string | null, key: string): unknown => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error(`Stored ${key} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
};

const readAssetJson = async (env: AutomationEnv, path: string): Promise<unknown | null> => {
  if (!env.ASSETS) return null;
  const response = await env.ASSETS.fetch(new Request(`https://assets.local/${path}`));
  if (!response.ok) return null;
  const text = await response.text();
  if (!text || text.trimStart().startsWith('<')) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`Bundled ${path} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
};

const findArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== 'object') return [];
  const object = value as Record<string, unknown>;
  if (object.record !== undefined) return findArray(object.record);
  for (const nested of Object.values(object)) {
    const found = findArray(nested);
    if (found.length) return found;
  }
  return [];
};

const localizedText = (value: unknown, locale: Locale = 'en'): string => {
  if (typeof value === 'string') return value.trim();
  if (!value || typeof value !== 'object') return '';
  const object = value as Record<string, unknown>;
  const localized = object[locale] ?? object.en ?? object.es;
  return typeof localized === 'string' ? localized.trim() : '';
};

const readList = async (
  env: AutomationEnv,
  key: string,
  assetPath: string
): Promise<unknown[]> => {
  const kv = kvFor(env);
  const stored = await kv.get(key);
  const data = stored === null ? await readAssetJson(env, assetPath) : parseJson(stored, key);
  return findArray(data);
};

/** Tour photos as URLs the blog can show: absolute ones as they are, bundled ones from the site root. */
const tourImageUrls = (raw: Record<string, unknown>): string[] => {
  const images = Array.isArray(raw.images) ? raw.images : [];
  return images
    .map((image) => {
      if (typeof image === 'string') return image;
      if (!image || typeof image !== 'object') return '';
      const record = image as Record<string, unknown>;
      return String(record.url ?? record.localPath ?? record.src ?? '');
    })
    .map((url) => url.trim())
    .filter(Boolean)
    .map((url) => (/^https?:\/\//i.test(url) || url.startsWith('/') ? url : `/${url}`));
};

/**
 * The catalogue as the site numbers it: a tour without a stored id is
 * `index + 1`, exactly as src/services/toursService.ts assigns it, so the
 * "book this tour" link on the article lands on the right tour.
 */
export const readTours = async (env: AutomationEnv, locale: Locale): Promise<TourRecord[]> => {
  const list = await readList(env, `tours-${locale}`, `data/tours-${locale}.json`).catch(() => []);
  return list.flatMap((entry, index): TourRecord[] => {
    if (!entry || typeof entry !== 'object') return [];
    const raw = entry as Record<string, unknown>;
    const id = Number(raw.id ?? index + 1);
    const title = localizedText(raw.title, locale);
    if (!Number.isSafeInteger(id) || id < 1 || !title) return [];
    return [{ id, title, description: localizedText(raw.description, locale), images: tourImageUrls(raw) }];
  });
};

export const readImageCatalog = async (env: AutomationEnv): Promise<PoolImage[]> => {
  const stored = await kvFor(env).get('image-catalog');
  if (!stored) return [];
  const parsed = parseJson(stored, 'image catalogue');
  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { images?: unknown }).images)) {
    throw new Error('The image catalogue has an invalid shape.');
  }
  return (parsed as { images: unknown[] }).images.flatMap((entry): PoolImage[] => {
    if (!entry || typeof entry !== 'object') return [];
    const image = entry as Partial<PoolImage>;
    if (typeof image.id !== 'string' || typeof image.url !== 'string' || !/^https?:\/\//i.test(image.url)) return [];
    return [{
      id: image.id,
      url: image.url,
      title: typeof image.title === 'string' ? image.title : '',
      alt: typeof image.alt === 'string' ? image.alt : '',
      categories: Array.isArray(image.categories) ? image.categories.filter((item): item is string => typeof item === 'string') : [],
      excursions: Array.isArray(image.excursions) ? image.excursions.filter((item): item is string => typeof item === 'string') : [],
      audiences: Array.isArray(image.audiences) ? image.audiences.filter((item): item is string => typeof item === 'string') : [],
      hashtags: Array.isArray(image.hashtags) ? image.hashtags.filter((item): item is string => typeof item === 'string') : [],
    }];
  });
};

export const normalize = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const topicForTour = (tour: TourRecord): string => {
  const text = normalize(`${tour.title} ${tour.description}`);
  if (/buggy|atv|quad|off road/.test(text)) return 'buggy';
  if (/saona/.test(text)) return 'saona';
  if (/catalina|snorkel|catamaran|sail|boat|island/.test(text)) return 'island';
  if (/santo domingo|altos de chavon|history|historic|culture|cultural/.test(text)) return 'culture';
  if (/hoyo azul|ojos indigenas|haitises|montana redonda|nature|waterfall|lagoon/.test(text)) return 'nature';
  if (/beach|bavaro|bávaro|macao|juanillo|coast/.test(text)) return 'beach';
  return 'destination';
};

const AUDIENCE_IDS: Record<string, string[]> = {
  buggy: ['us-friends-buggy', 'latam-friends-buggy', 'uk-friends-buggy', 'canada-friends-adventure', 'us-solo-nature'],
  saona: ['us-family-beach', 'latam-family-classic', 'france-family-island', 'canada-family-island', 'us-couple-island'],
  island: ['uk-family-catamaran', 'us-couple-snorkel', 'canada-couple-sailing', 'us-family-beach', 'europe-couple-premium'],
  culture: ['france-couple-culture', 'latam-mixed-group-culture', 'small-group-history', 'us-senior-culture', 'caribbean-family-roots'],
  nature: ['germany-couple-nature', 'europe-senior-culture', 'multi-gen-family', 'us-solo-nature', 'canada-friends-adventure'],
  beach: ['latam-couple-beach', 'us-family-beach', 'canada-family-island', 'us-couple-island', 'multi-gen-family'],
  destination: ['us-family-beach', 'latam-mixed-group-culture', 'us-couple-island', 'small-group-history'],
};

const TEMPLATE_IDS: Record<string, string[]> = {
  buggy: ['guide', 'story', 'list', 'faq', 'itinerary'],
  saona: ['guide', 'story', 'list', 'faq', 'itinerary'],
  island: ['guide', 'story', 'faq', 'itinerary', 'romantic'],
  culture: ['local-culture', 'guide', 'story', 'faq', 'list'],
  nature: ['guide', 'story', 'list', 'faq', 'itinerary'],
  beach: ['guide', 'story', 'family', 'list', 'faq'],
  destination: ['guide', 'story', 'list', 'faq', 'itinerary'],
};

const editorialChoices = (topic: string, runCount: number) => {
  const ids = AUDIENCE_IDS[topic] ?? AUDIENCE_IDS.destination;
  const audience = findAudiencePreset(ids[runCount % ids.length]) ?? BLOG_AUDIENCE_PRESETS[0];
  const templateIds = TEMPLATE_IDS[topic] ?? TEMPLATE_IDS.destination;
  const template = templateById(templateIds[Math.floor(runCount / ids.length) % templateIds.length]);
  return { audience, template };
};

const topicImageTerms: Record<string, string[]> = {
  buggy: ['buggy', 'atv', 'quad', 'off road', 'adventure', 'macao'],
  saona: ['saona', 'island', 'boat', 'beach'],
  island: ['island', 'boat', 'catamaran', 'sailing', 'snorkel', 'sea'],
  culture: ['culture', 'history', 'city', 'heritage', 'local'],
  nature: ['nature', 'viewpoint', 'lagoon', 'waterfall', 'cave', 'mangrove'],
  beach: ['beach', 'sea', 'coast', 'island'],
  destination: ['punta cana', 'bavaro', 'beach', 'excursion'],
};

export interface ArticleImage {
  url: string;
  description: string;
}

const pickCatalogueImages = (
  images: PoolImage[],
  tour: TourRecord,
  audienceId: string,
  topic: string,
  runCount: number
): ArticleImage[] => {
  const tourText = normalize(`${tour.title} ${tour.description}`);
  const titleTerms = normalize(tour.title).split(' ').filter((term) => term.length > 3);
  const topicTerms = topicImageTerms[topic] ?? topicImageTerms.destination;
  const scored = images.map((image) => {
    const excursions = image.excursions.map(normalize);
    const metadata = normalize([
      image.title,
      image.alt,
      ...image.categories,
      ...image.excursions,
      ...image.hashtags,
    ].join(' '));
    let score = 0;
    if (excursions.some((item) => item && (tourText.includes(item) || item.includes(normalize(tour.title))))) score += 8;
    if (titleTerms.some((term) => metadata.includes(term))) score += 3;
    if (image.audiences.some((id) => normalize(id) === normalize(audienceId))) score += 4;
    if (topicTerms.some((term) => metadata.includes(normalize(term)))) score += 2;
    for (const selectedTag of image.hashtags) {
      const curated = BLOG_IMAGE_TAGS.find((entry) => normalize(entry.tag) === normalize(selectedTag));
      if (curated?.terms.some((term) => tourText.includes(normalize(term)))) score += 3;
    }
    return { image, score };
  }).filter((entry) => entry.score > 0);

  const groups = new Map<number, PoolImage[]>();
  for (const entry of scored) {
    groups.set(entry.score, [...(groups.get(entry.score) ?? []), entry.image]);
  }

  const selected: PoolImage[] = [];
  for (const score of [...groups.keys()].sort((a, b) => b - a)) {
    const group = groups.get(score) ?? [];
    group.sort((a, b) => a.id.localeCompare(b.id));
    const offset = group.length ? runCount % group.length : 0;
    const rotated = [...group.slice(offset), ...group.slice(0, offset)];
    selected.push(...rotated.slice(0, 3 - selected.length));
    if (selected.length >= 3) break;
  }
  return selected.map((image) => ({
    url: image.url,
    description: [image.title, image.alt].filter(Boolean).join(' — ') || 'Operator photo',
  }));
};

/**
 * Photos for the article: matching ones from the image pool first; failing
 * that, the tour's own gallery, rotated so consecutive articles about the same
 * tour do not open on the same picture.
 */
export const pickImages = (
  catalogue: PoolImage[],
  tour: TourRecord,
  audienceId: string,
  topic: string,
  runCount: number
): ArticleImage[] => {
  const fromCatalogue = pickCatalogueImages(catalogue, tour, audienceId, topic, runCount);
  if (fromCatalogue.length) return fromCatalogue;
  if (!tour.images.length) return [];
  const offset = runCount % tour.images.length;
  const rotated = [...tour.images.slice(offset), ...tour.images.slice(0, offset)];
  return rotated.slice(0, 3).map((url) => ({
    url,
    description: `A photo from the operator’s own gallery for ${tour.title}`,
  }));
};

export const photoInstructions = (images: ArticleImage[]) =>
  images.length
    ? images.map((image, index) => `${index + 1}. ${image.description}\nPlace [[IMAGE-${index + 1}]] on its own line where this photo genuinely fits. Never treat a photo as proof of what the tour includes.`).join('\n')
    : 'No photographs are available. Do not request or invent image markers.';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const storyPrompt = (
  tour: TourRecord,
  persona: TravelerPersona,
  images: ArticleImage[],
  month: number
) => {
  const language = LANGUAGE_NAME[persona.sourceLocale];
  return `Write a first-person travel story for the blog of a real tour operator in Punta Cana, Dominican Republic. It gives future guests an honest, lived-in sense of what a day on one tour can feel like, told by one traveller.

Write it in ${language}.

THE TRAVELLERS (a composite character — write as them, never call them composite or fictional in the text)
Home: ${persona.home.place}, ${persona.home.country}
Background: ${persona.heritage}
Who is travelling: ${persona.party}
Narrator: ${persona.narrator}, in the first person
Why they came: ${persona.reason}
Real life they brought along: ${persona.circumstances.join('; ')}
When: ${MONTHS[month]}

THE TOUR (verified source — the limit of what is known)
Tour name: ${tour.title}
Operator description: ${tour.description || 'No further itinerary details were supplied.'}

HOW TO WRITE IT
- Give the travellers first names that fit their background and generation; avoid the most common clichéd names.
- Let who they are shape how they see the day: what they compare it to back home, the food they notice, the language they hear or speak, the music, who in the group worries and who relaxes. Their background is part of who they are, never a costume or a caricature. No stereotypes, no exoticising Dominican people — Dominicans appear as contemporary, varied people.
- Make it a real day: the morning before, small honest frictions (heat, waiting, nerves, a sunburn), one moment that turns the day, and what stayed with them afterwards. Concrete sensory detail; short paragraphs that read well on a phone.
- NEVER invent tour facts: no prices, durations, pickup times, inclusions, menus, age or height limits, accessibility, safety guarantees, or names of guides, staff, boats or other businesses. When a detail is not in the source, tell the feeling rather than the fact, or have the narrator say it is worth asking when booking.
- No advertising voice: no "best decision of our trip", no ratings, no stars, no "book now", no claims about the operator. No hashtags in the prose. Do not mention AI, prompts or these instructions.
- About 800 to 1000 words in BODY. End BODY with a short section headed (in ${language}) like "What we would tell a friend", with 3 to 5 practical bullets that follow from their experience and stay consistent with the source.

PHOTOS
${photoInstructions(images)}

OUTPUT — return only these labels, in this order, then the finished story:
TITLE: <specific, human title — not a slogan>
TRAVELLERS: <one line naming the narrator's group, e.g. first names, ages, home town, and the occasion>
CAPTION: <one sentence, at most 25 words>
TAGS: <4 to 6 concise lowercase subject tags, comma-separated>
PRELUDE: <2 to 3 opening sentences in the narrator's voice>
BODY:
<the story in Markdown>`;
};

const editorialPrompt = (
  tour: TourRecord,
  audience: (typeof BLOG_AUDIENCE_PRESETS)[number],
  templateId: string,
  images: ArticleImage[]
) => {
  const template = templateById(templateId);
  return `Write an enjoyable, inspiring, informative travel feature for a real tour operator in Punta Cana, Dominican Republic.

ARTICLE SHAPE
${template.label.en} — ${template.structure}
Aim for about 700 words in the BODY. Keep paragraphs comfortable to read on a phone.

VERIFIED TOUR SOURCE
Tour name: ${tour.title}
Operator description: ${tour.description || 'No further itinerary details were supplied.'}
Treat this source as the limit of what is known. Do not invent inclusions, duration, transport, prices, safety guarantees, named guides, local encounters, or exact schedules. Distinguish general destination context from what this particular tour includes.

EDITORIAL READER
Origin profile: ${audience.audience.origin}
Age range: ${audience.audience.age}
Travelling as: ${audience.audience.group}
Travel style: ${audience.audience.style}
Editorial angle: ${audience.focus}
Use this only as a writing lens, not a stereotype or claim about everyone from that place. Do not infer race, ability, income, or preferences from origin.

PHOTO CATALOGUE
${photoInstructions(images)}

VOICE AND ACCURACY
Write like a perceptive travel writer who knows the difference between vivid detail and made-up detail. Use concrete, observed-sounding phrasing only when supported by the source; keep any broader destination advice clearly general. Be candid about what the supplied information does not say. Respect Dominican people and culture as contemporary and diverse; never exoticise them.
Keep all private thought, analysis, planning, and model commentary out of the copy. Do not mention AI, prompts, sources, or these instructions. Avoid generic sales language, repeated adjectives, canned openings, and empty superlatives. No hashtags in prose.

OUTPUT FORMAT — return only these labels and the finished article:
TITLE: <specific, inviting title>
CAPTION: <one useful sentence, no more than 25 words>
TAGS: <4 to 6 concise lowercase subject tags, comma-separated>
PRELUDE: <2 to 3 vivid but grounded opening sentences>
BODY:
<the article in Markdown, following the selected article shape exactly>`;
};

export const editionPrompt = (
  article: GeneratedArticle,
  source: Locale,
  target: Locale,
  kind: ArticleKind,
  persona: TravelerPersona | null,
  voiceOverride?: string
) => {
  const voice = voiceOverride ?? (kind === 'traveler-story' && persona
    ? `It is a first-person story by a traveller from ${persona.home.place}, ${persona.home.country}. Keep the first person, the names, their references to home and the warmth of the voice; only the language changes, so readers of ${LANGUAGE_NAME[target]} meet the same people.`
    : 'Keep the audience focus without generalizing about a nationality.');
  return `Create the ${LANGUAGE_NAME[target]} edition of the ${LANGUAGE_NAME[source]} text below. Adapt it as original writing for readers of that language, not as a literal translation: natural idioms, natural rhythm. Keep every factual claim and caveat, the same tour, the section order and every [[IMAGE-n]] marker on its own line. ${voice} Respect Dominican culture; avoid stereotypes and machine-like phrasing. Do not include reasoning or commentary and do not mention translation.

Return only the same labels: TITLE,${article.travelers ? ' TRAVELLERS,' : ''} CAPTION, TAGS, PRELUDE, BODY.

SOURCE
TITLE: ${article.title}
${article.travelers ? `TRAVELLERS: ${article.travelers}\n` : ''}CAPTION: ${article.caption}
TAGS: ${article.tags.join(', ')}
PRELUDE: ${article.prelude}
BODY:
${article.body}`;
};

const LABELS = ['TITLE', 'TRAVELLERS', 'TRAVELERS', 'CAPTION', 'TAGS', 'PRELUDE', 'BODY'] as const;

/**
 * Split a labelled answer into fields. Tolerates what models actually send:
 * bold labels (**TITLE:**), headings (## BODY), and either spelling of
 * TRAVELLERS.
 */
export const parseArticle = (text: string, requireTravelers: boolean): GeneratedArticle => {
  const clean = text
    .replace(/<(think|thinking|analysis|reasoning)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(think|thinking|analysis|reasoning)\b[^>]*>[\s\S]*$/gi, '')
    .replace(/^```[a-z]*\s*$/gim, '')
    .trim();
  const label = new RegExp(`^[ \\t]*(?:#+[ \\t]*)?\\**[ \\t]*(${LABELS.join('|')})[ \\t]*\\**[ \\t]*:[ \\t]*\\**[ \\t]*`, 'gim');
  const marks = [...clean.matchAll(label)].map((match) => ({
    field: match[1].toUpperCase().replace('TRAVELERS', 'TRAVELLERS'),
    start: match.index ?? 0,
    contentStart: (match.index ?? 0) + match[0].length,
  }));
  const fields: Record<string, string> = {};
  marks.forEach((mark, index) => {
    if (fields[mark.field] !== undefined) return;
    const end = mark.field === 'BODY' ? clean.length : marks[index + 1]?.start ?? clean.length;
    fields[mark.field] = clean.slice(mark.contentStart, end).trim();
  });

  const article: GeneratedArticle = {
    title: (fields.TITLE ?? '').replace(/^["“]|["”]$/g, '').trim(),
    travelers: (fields.TRAVELLERS ?? '').trim(),
    caption: fields.CAPTION ?? '',
    tags: (fields.TAGS ?? '').split(',').map((tag) => tag.trim().replace(/^#/, '').toLowerCase()).filter(Boolean).slice(0, 8),
    prelude: fields.PRELUDE ?? '',
    body: fields.BODY ?? '',
  };
  if (!article.title || !article.caption || !article.prelude || article.body.length < 150) {
    throw new Error('The AI response did not contain a complete article in the required format.');
  }
  if (requireTravelers && !article.travelers) {
    throw new Error('The AI response did not say who the travellers are (TRAVELLERS line missing).');
  }
  return article;
};

const slugify = (value: string): string =>
  normalize(value).replace(/\s+/g, '-').replace(/^-|-$/g, '').slice(0, 90);

const withImageMarkers = (body: string, images: ArticleImage[]): string => {
  if (!images.length) return body.replace(/\[\[IMAGE-\d+\]\]/gi, '');
  const valid = body.replace(/\[\[IMAGE-(\d+)\]\]/gi, (marker, number: string) =>
    Number(number) >= 1 && Number(number) <= images.length ? marker : ''
  );
  const present = new Set(
    [...valid.matchAll(/\[\[IMAGE-(\d+)\]\]/gi)].map((match) => Number(match[1]))
  );
  const missing = images
    .map((_, index) => index + 1)
    .filter((index) => !present.has(index))
    .map((index) => `[[IMAGE-${index}]]`);
  return missing.length ? `${missing.join('\n\n')}\n\n${valid}` : valid;
};

interface StoryMeta {
  /** A composite traveller's story, or a real guest's own account written up. */
  kind: 'traveler-story' | 'guest-story';
  /** The TRAVELLERS line, in this edition's language. */
  travelers: string;
  region?: string;
  party?: string;
  /** guest-story: the review it was written from. */
  testimonialId?: string;
}

export const createLocaleRecord = (
  article: GeneratedArticle,
  locale: Locale,
  tourTitle: string,
  tourId: number,
  id: string,
  date: string,
  images: ArticleImage[],
  visible: boolean,
  story: Omit<StoryMeta, 'travelers'> | null
) => ({
  id,
  title: article.title,
  tour: tourTitle,
  post: withImageMarkers(article.body, images),
  date,
  slug: slugify(article.title) || id,
  language: locale,
  tags: article.tags,
  visible,
  caption: article.caption,
  prelude: article.prelude,
  images: images.map((image) => image.url),
  relatedTourIds: [tourId],
  social: [],
  ...(story ? { story: { ...story, travelers: article.travelers } satisfies StoryMeta } : {}),
});

export type LocaleRecord = ReturnType<typeof createLocaleRecord>;

/** A slug nobody in that language's list has yet. */
const uniqueSlug = (slug: string, list: unknown[]): string => {
  const taken = new Set(
    list.map((entry) => (entry && typeof entry === 'object' ? String((entry as { slug?: unknown }).slug ?? '') : ''))
  );
  if (!taken.has(slug)) return slug;
  for (let n = 2; n < 100; n += 1) {
    if (!taken.has(`${slug}-${n}`)) return `${slug}-${n}`;
  }
  return `${slug}-${Date.now()}`;
};

export const writeArticles = async (
  env: AutomationEnv,
  records: Record<Locale, LocaleRecord>
): Promise<void> => {
  const kv = kvFor(env);
  const lists = {} as Record<Locale, unknown[]>;
  for (const locale of LOCALES) {
    lists[locale] = await readList(env, `blog-${locale}`, `data/blog-${locale}.json`);
    records[locale] = { ...records[locale], slug: uniqueSlug(records[locale].slug, lists[locale]) };
  }

  const written: Locale[] = [];
  try {
    for (const locale of LOCALES) {
      await kv.put(`blog-${locale}`, JSON.stringify([records[locale], ...lists[locale]]));
      written.push(locale);
    }
  } catch (error) {
    const rollbackErrors: string[] = [];
    for (const locale of written) {
      try {
        const current = await readList(env, `blog-${locale}`, `data/blog-${locale}.json`);
        await kv.put(`blog-${locale}`, JSON.stringify(
          current.filter((entry) => !entry || typeof entry !== 'object' || String((entry as { id?: unknown }).id) !== records[locale].id)
        ));
      } catch (rollbackError) {
        rollbackErrors.push(`${locale}: ${rollbackError instanceof Error ? rollbackError.message : String(rollbackError)}`);
      }
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not save all four language editions: ${message}${rollbackErrors.length ? `; rollback also failed for ${rollbackErrors.join(', ')}` : ''}`);
  }
};

const kindForRun = (config: BlogAutomationConfig): ArticleKind => {
  if (config.style === 'editorial') return 'editorial';
  if (config.style === 'mixed') return config.runCount % 3 === 2 ? 'editorial' : 'traveler-story';
  return 'traveler-story';
};

export interface AutomationPlan {
  kind: ArticleKind;
  tour: TourRecord;
  persona: TravelerPersona | null;
  /** One line for the admin: who tells it, or which editorial format. */
  summary: string;
}

/** What the next run would write, without spending a token. */
export const planNextArticle = async (
  env: AutomationEnv,
  config: BlogAutomationConfig,
  now: number
): Promise<AutomationPlan> => {
  const tours = await readTours(env, 'en');
  if (!tours.length) throw new Error('No valid English tours were found; add a tour before enabling automatic articles.');
  const tour = tours[tourIndexForRun(tours.length, config.runCount)];
  const kind = kindForRun(config);
  if (kind === 'editorial') {
    const { audience, template } = editorialChoices(topicForTour(tour), config.runCount);
    return { kind, tour, persona: null, summary: `${template.label.en} · ${audience.audience.origin}, ${audience.audience.group}` };
  }
  const persona = pickTravelerPersona({
    runCount: config.runCount,
    month: new Date(now - 4 * 3_600_000).getUTCMonth(),
    tourTitle: tour.title,
    tourDescription: tour.description,
    regions: config.regions,
    recent: config.recentTravelers,
    locales: LOCALES,
  });
  return { kind, tour, persona, summary: describePersona(persona) };
};

const runBlogGeneration = async (env: AutomationEnv, config: BlogAutomationConfig, now: Date): Promise<{
  title: string;
  tour: string;
  provider: string;
  model: string;
  traveler: string;
  travelerKey: string;
}> => {
  const plan = await planNextArticle(env, config, now.getTime());
  const { tour, persona, kind } = plan;
  const topic = topicForTour(tour);
  const editorial = kind === 'editorial' ? editorialChoices(topic, config.runCount) : null;
  const audienceId = editorial?.audience.id ?? `${persona?.regionId}-${persona?.partyId}`;
  const images = pickImages(await readImageCatalog(env), tour, audienceId, topic, config.runCount);

  const source: Locale = persona?.sourceLocale ?? 'en';
  const prompt = kind === 'traveler-story' && persona
    ? storyPrompt(tour, persona, images, new Date(now.getTime() - 4 * 3_600_000).getUTCMonth())
    : editorialPrompt(tour, editorial!.audience, editorial!.template.id, images);

  const firstGeneration = await generateAutomationText(env, prompt, 3600);
  const first = parseArticle(firstGeneration.text, kind === 'traveler-story');

  const editions = { [source]: first } as Record<Locale, GeneratedArticle>;
  for (const locale of LOCALES) {
    if (locale === source) continue;
    const result = await generateAutomationText(env, editionPrompt(first, source, locale, kind, persona), 3600);
    const edition = parseArticle(result.text, kind === 'traveler-story');
    if (normalize(`${edition.title} ${edition.body}`) === normalize(`${first.title} ${first.body}`)) {
      throw new Error(`The AI returned the ${source.toUpperCase()} text instead of a ${locale.toUpperCase()} edition.`);
    }
    editions[locale] = edition;
  }

  // Tour names as each language's catalogue has them; German and French fall
  // back to English until the admin translates the catalogue.
  const localizedTours = {} as Record<Locale, TourRecord[]>;
  for (const locale of LOCALES) {
    localizedTours[locale] = locale === 'en' ? [] : await readTours(env, locale);
  }
  const tourTitleIn = (locale: Locale) =>
    locale === 'en' ? tour.title : localizedTours[locale].find((entry) => entry.id === tour.id)?.title || tour.title;

  const id = `auto-${now.getTime()}-${crypto.randomUUID().slice(0, 8)}`;
  const date = siteDay(now.getTime());
  const story = kind === 'traveler-story' && persona
    ? { kind: 'traveler-story' as const, region: persona.regionId, party: persona.partyId }
    : null;
  const records = {} as Record<Locale, LocaleRecord>;
  for (const locale of LOCALES) {
    records[locale] = createLocaleRecord(
      editions[locale], locale, tourTitleIn(locale), tour.id, id, date, images, config.autoPublish, story
    );
  }
  await writeArticles(env, records);

  return {
    title: editions.en.title,
    tour: tour.title,
    provider: firstGeneration.provider,
    model: firstGeneration.model,
    traveler: persona ? (editions.en.travelers || describePersona(persona)) : plan.summary,
    travelerKey: persona?.key ?? '',
  };
};

export const readConfig = async (kv: KVNamespace) =>
  normalizeBlogAutomationConfig(parseJson(await kv.get(AUTOMATION_KEY), AUTOMATION_KEY));

/**
 * One run, start to finish, with its status kept in KV for the admin panel.
 * `force` is the admin's "write one now" button: it skips the schedule check
 * but still refuses to start while another run is in progress.
 */
export const runBlogAutomationOnce = async (
  env: AutomationEnv,
  scheduledTime = Date.now(),
  force = false
): Promise<BlogAutomationConfig> => {
  const kv = kvFor(env);
  const now = new Date(scheduledTime);
  let config = await readConfig(kv);
  if (!force && !isAutomationDue(config, scheduledTime)) return config;
  const started = config.lastRunStartedAt ? Date.parse(config.lastRunStartedAt) : NaN;
  if (force && config.lastStatus === 'running' && Number.isFinite(started) && scheduledTime - started < 30 * 60 * 1000) {
    throw new Error('An article is already being written. Give it a few minutes.');
  }

  // Failures count within one period: the same site day for a daily article,
  // otherwise since the last success.
  const samePeriod = config.lastStatus === 'failed' && Number.isFinite(started) &&
    (config.intervalHours === 24
      ? siteDay(started) === siteDay(scheduledTime)
      : scheduledTime - started < config.intervalHours * 3_600_000);
  const priorFailures = samePeriod ? config.failedAttempts : 0;

  config = {
    ...config,
    lastStatus: 'running',
    lastRunStartedAt: now.toISOString(),
    lastError: '',
    failedAttempts: priorFailures,
  };
  await kv.put(AUTOMATION_KEY, JSON.stringify(config));

  // The run's own clock: the scheduled tick plus however long the writing took.
  const startedAt = Date.now();
  try {
    const result = await runBlogGeneration(env, config, now);
    const current = await readConfig(kv);
    const next: BlogAutomationConfig = {
      ...current,
      lastStatus: 'success',
      lastRunAt: new Date(scheduledTime + (Date.now() - startedAt)).toISOString(),
      lastError: '',
      lastArticleTitle: result.title,
      lastTourTitle: result.tour,
      lastProvider: result.provider,
      lastModel: result.model,
      lastTraveler: result.traveler,
      recentTravelers: result.travelerKey
        ? [result.travelerKey, ...current.recentTravelers].slice(0, 12)
        : current.recentTravelers,
      failedAttempts: 0,
      runCount: current.runCount + 1,
    };
    await kv.put(AUTOMATION_KEY, JSON.stringify(next));
    return next;
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 1200);
    console.error('[blog automation] Article generation failed:', message);
    try {
      const current = await readConfig(kv);
      const failedAttempts = priorFailures + 1;
      await kv.put(AUTOMATION_KEY, JSON.stringify({
        ...current,
        lastStatus: 'failed',
        lastError: failedAttempts >= MAX_ATTEMPTS_PER_PERIOD
          ? `${message}\n\n(${failedAttempts} attempts failed; the next try is in the next period.)`
          : message,
        failedAttempts,
      } satisfies BlogAutomationConfig));
    } catch (statusError) {
      console.error('[blog automation] Could not persist the failure status:', statusError);
    }
    throw error;
  }
};

/** The cron entry point: writes an article only when one is due. */
export const runScheduledBlogAutomation = async (
  env: AutomationEnv,
  scheduledTime = Date.now()
): Promise<void> => {
  await runBlogAutomationOnce(env, scheduledTime, false);
};
