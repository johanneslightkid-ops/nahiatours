import { useEffect, useState } from 'react';
import { getContentLocale, useI18n } from '../../contexts/I18nContext';
import { getTours, type Tour } from '../../services/toursService';

/**
 * The live tour catalogue for the reader's language, fetched once per
 * language per visit and shared by every section of the home page that
 * shows or counts tours — so the count and the cards can never disagree.
 */
const requests = new Map<string, Promise<Tour[]>>();

const load = (locale: string): Promise<Tour[]> => {
  let request = requests.get(locale);
  if (!request) {
    request = getTours(getContentLocale(locale as never)).catch(() => {
      requests.delete(locale);
      return [];
    });
    requests.set(locale, request);
  }
  return request;
};

export const useTourList = (): { tours: Tour[]; loading: boolean } => {
  const { locale } = useI18n();
  const [state, setState] = useState<{ tours: Tour[]; loading: boolean }>({ tours: [], loading: true });

  useEffect(() => {
    let active = true;
    setState((previous) => ({ ...previous, loading: true }));
    load(locale).then((tours) => active && setState({ tours, loading: false }));
    return () => {
      active = false;
    };
  }, [locale]);

  return state;
};

/** "$60" → 60; anything unreadable → null. */
export const tourPrice = (tour: Tour): number | null => {
  const raw = tour.pricingOptions[0]?.amount ?? Number(String(tour.pricingOptions[0]?.price || tour.price || '').replace(/[^\d.]/g, ''));
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : null;
};

/** Every photo a tour has, cover first, without repeats. */
export const tourPhotos = (tour: Tour): string[] =>
  [...new Set([tour.image, ...(tour.details?.images ?? [])].filter((src): src is string => typeof src === 'string' && src.length > 0))];

/** Where "book this tour" goes: the tours page, scrolled to this one. */
export const tourAnchor = (tour: Pick<Tour, 'id'>): string => `/tours#tour-${tour.id}`;
