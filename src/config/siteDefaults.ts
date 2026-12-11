import type { HeroMediaItem } from '../services/brandService';

/**
 * Defaults that belong to THIS site, not to the shared code.
 *
 * Each site branch keeps its own copy of this file (see CLAUDE.md, "This
 * branch's own"). A stored brand setting always wins; these only decide what
 * a site shows before anyone has chosen.
 */
export const SITE_DEFAULTS: { showBrandName: boolean; heroMedia?: HeroMediaItem[] } = {
  /** The company name beside the logo in the navigation bar. */
  showBrandName: true,
  /**
   * The picture behind the home-page welcome (read via services/brandService
   * and components/Hero): Saona's shore, from Wikimedia Commons — credited in
   * public/imgs/tours/CREDITS.md.
   */
  heroMedia: [{ url: '/imgs/hero/hero-saona-1600.webp', type: 'image', alt: 'Saona Island' }],
};
