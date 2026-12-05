import { ApiError, apiGet, apiPut } from './apiClient';

export type Locale = 'en' | 'es' | 'de' | 'fr';

export interface RawBlogArticle {
  id?: string | number;
  title?: string | { en?: string; es?: string };
  tour?: string | { en?: string; es?: string };
  post?: string | { en?: string; es?: string };
  description?: string | { en?: string; es?: string };
  date?: string;
  language?: Locale;
  slug?: string;
  tags?: string[];
  visible?: boolean;
  /** Standfirst under the title, set larger than the body. */
  caption?: string | { en?: string; es?: string };
  /** The opening paragraph, set bold, before the body proper. */
  prelude?: string | { en?: string; es?: string };
  /** Photographs referenced from the body as [[IMAGE-1]] … in order. */
  images?: string[];
  /** Stable IDs of related tours in the Tours catalogue. */
  relatedTourIds?: number[];
  /** Per-platform social cut, written alongside the article. */
  social?: Array<{ platform: string; text: string; hashtags?: string[] }>;
  /** Set on traveller stories written by the daily automation. */
  story?: BlogStory;
}

/**
 * Who tells the story, in this article's language.
 *  • traveler-story — the daily story; the travellers are composites, and the
 *    page says so beside the byline.
 *  • guest-story — written up from a real guest's own spoken review, with
 *    their permission, under their first name and initial.
 */
export interface BlogStory {
  kind: 'traveler-story' | 'guest-story';
  /** "Maya & Daniel, 34 and 36, from Toronto — tenth anniversary". */
  travelers: string;
  region?: string;
  party?: string;
  testimonialId?: string;
}

const normalizeStory = (value: unknown): BlogStory | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const story = value as Record<string, unknown>;
  if (story.kind !== 'traveler-story' && story.kind !== 'guest-story') return undefined;
  if (typeof story.travelers !== 'string' || !story.travelers.trim()) return undefined;
  return {
    kind: story.kind,
    travelers: story.travelers.trim(),
    ...(typeof story.region === 'string' ? { region: story.region } : {}),
    ...(typeof story.party === 'string' ? { party: story.party } : {}),
    ...(typeof story.testimonialId === 'string' ? { testimonialId: story.testimonialId } : {}),
  };
};

export interface SocialCutRecord {
  platform: string;
  text: string;
  hashtags: string[];
}

export interface BlogArticle {
  id: string;
  title: string;
  tour: string;
  post: string;
  date?: string;
  slug: string;
  locale: Locale;
  tags: string[];
  visible: boolean;
  caption: string;
  prelude: string;
  images: string[];
  relatedTourIds: number[];
  social: SocialCutRecord[];
  story?: BlogStory;
}

const getLocalizedValue = (value: unknown, locale: Locale): string => {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value.trim();
  }

  if (typeof value === 'object' && value !== null) {
    const localeValue = (value as Record<string, unknown>)[locale];
    if (typeof localeValue === 'string' && localeValue.trim()) {
      return localeValue.trim();
    }

    const fallback = (value as Record<string, unknown>).en || (value as Record<string, unknown>).es;
    return typeof fallback === 'string' ? fallback.trim() : '';
  }

  return '';
};

const normalizeBlogArticle = (rawArticle: RawBlogArticle, locale: Locale): BlogArticle | null => {
  const title = getLocalizedValue(rawArticle.title, locale);
  const tour = getLocalizedValue(rawArticle.tour, locale);
  const post = getLocalizedValue(rawArticle.post || rawArticle.description, locale);
  const date = rawArticle.date?.trim();
  const id = String(rawArticle.id ?? `${title}-${tour}-${date || 'unknown'}`).trim();
  const slug = rawArticle.slug?.trim() || `${title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}`.replace(/(^-|-$)/g, '');
  const tags = Array.isArray(rawArticle.tags) ? rawArticle.tags : [];
  const visible = rawArticle.visible !== false; // Default to true

  if (!title || !post) {
    return null;
  }

  return {
    id,
    title,
    tour,
    post,
    date,
    slug: slug || id,
    locale,
    tags,
    visible,
    // Every one of these is optional in storage, so an article written before
    // the generator learned about structure still renders — it simply has no
    // standfirst, no bold opening and no pictures.
    caption: getLocalizedValue(rawArticle.caption, locale),
    prelude: getLocalizedValue(rawArticle.prelude, locale),
    images: Array.isArray(rawArticle.images) ? rawArticle.images.filter(Boolean) : [],
    relatedTourIds: Array.isArray(rawArticle.relatedTourIds)
      ? rawArticle.relatedTourIds.map(Number).filter((id) => Number.isSafeInteger(id) && id > 0)
      : [],
    social: Array.isArray(rawArticle.social)
      ? rawArticle.social
          .filter((cut) => cut && cut.platform && cut.text)
          .map((cut) => ({
            platform: String(cut.platform),
            text: String(cut.text),
            hashtags: Array.isArray(cut.hashtags) ? cut.hashtags.map(String) : [],
          }))
      : [],
    story: normalizeStory(rawArticle.story),
  };
};

const findFirstArray = (data: unknown): unknown[] | undefined => {
  if (Array.isArray(data)) {
    return data;
  }

  if (typeof data !== 'object' || data === null) {
    return undefined;
  }

  for (const value of Object.values(data as Record<string, unknown>)) {
    const found = findFirstArray(value);
    if (found) {
      return found;
    }
  }

  return undefined;
};

const extractRecord = (data: unknown): unknown[] => {
  if (Array.isArray(data)) {
    return data;
  }

  if (typeof data === 'object' && data !== null) {
    const recordData = (data as Record<string, unknown>).record ?? data;
    const arrayData = findFirstArray(recordData);
    return arrayData ?? [];
  }

  return [];
};

const fetchRawBlogArticles = async (locale: Locale, strict = false): Promise<unknown[]> => {
  try {
    const data = await apiGet<unknown[]>('blog', strict ? { locale, exact: 1 } : { locale });
    return extractRecord(data);
  } catch (error) {
    // Every write below reads the list, changes one post and puts the list
    // back. Reading "nothing" after a failed fetch would put back one post.
    // A language with no blog yet really is empty, though.
    if (strict && error instanceof ApiError && error.status === 404) return [];
    if (strict) throw error;
    console.warn('[Blog] API fetch failed:', error);
    return [];
  }
};

export const getBlogArticles = async (locale: Locale, strict = false): Promise<BlogArticle[]> => {
  const rawArticles = await fetchRawBlogArticles(locale, strict);

  return rawArticles
    .map((rawArticle) => normalizeBlogArticle(rawArticle as RawBlogArticle, locale))
    .filter((article): article is BlogArticle => article !== null);
};

export const saveBlogArticle = async (article: BlogArticle, locale: Locale): Promise<boolean> => {
  try {
    const rawArticles = await fetchRawBlogArticles(locale, true);
    
    // Check if article with this id already exists, update it or append
    const existingIndex = rawArticles.findIndex((r: any) => String(r.id) === article.id || r.slug === article.slug);
    
    // Fields this panel does not edit (and ones added later) survive a save.
    const previous = existingIndex >= 0 && rawArticles[existingIndex] && typeof rawArticles[existingIndex] === 'object'
      ? (rawArticles[existingIndex] as Record<string, unknown>)
      : {};
    const newRawArticle = {
      ...previous,
      id: article.id,
      title: article.title,
      tour: article.tour,
      post: article.post,
      date: article.date,
      slug: article.slug,
      language: locale,
      tags: article.tags,
      visible: article.visible,
      caption: article.caption,
      prelude: article.prelude,
      images: article.images,
      relatedTourIds: article.relatedTourIds,
      social: article.social,
      ...(article.story ? { story: article.story } : {}),
    };

    if (existingIndex >= 0) {
      rawArticles[existingIndex] = newRawArticle;
    } else {
      rawArticles.unshift(newRawArticle); // prepend new articles
    }

    await apiPut<unknown>('blog', rawArticles, { locale });
    return true;
  } catch (error) {
    console.error('[Blog] Failed to save article:', error);
    return false;
  }
};

export const deleteBlogArticle = async (id: string, locale: Locale): Promise<boolean> => {
  try {
    const rawArticles = await fetchRawBlogArticles(locale, true);
    const existingIndex = rawArticles.findIndex((r: any) => String(r.id) === id);
    
    if (existingIndex >= 0) {
      rawArticles.splice(existingIndex, 1);
      await apiPut<unknown>('blog', rawArticles, { locale });
      return true;
    }
    return false;
  } catch (error) {
    console.error('[Blog] Failed to delete article:', error);
    return false;
  }
};

export const toggleBlogArticleVisibility = async (id: string, locale: Locale): Promise<boolean> => {
  try {
    const rawArticles = await fetchRawBlogArticles(locale, true);
    const existingIndex = rawArticles.findIndex((r: any) => String(r.id) === id);
    
    if (existingIndex >= 0) {
      const article = rawArticles[existingIndex] as RawBlogArticle;
      article.visible = article.visible === false ? true : false;
      await apiPut<unknown>('blog', rawArticles, { locale });
      return true;
    }
    return false;
  } catch (error) {
    console.error('[Blog] Failed to toggle article visibility:', error);
    return false;
  }
};
