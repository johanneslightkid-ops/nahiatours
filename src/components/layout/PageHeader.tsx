import React from 'react';

interface PageHeaderProps {
  /** A short line above the title. */
  kicker?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Kept for the pages that still pass drawings; they are no longer shown. */
  artLeft?: React.ReactNode;
  artRight?: React.ReactNode;
  tone?: 'paper' | 'lagoon' | 'mango';
  /** Buttons under the subtitle. */
  actions?: React.ReactNode;
}

/**
 * Every inner page opens on a navy band: a gold line, the title in the serif,
 * one sentence of context, and room for the page's own buttons.
 */
const PageHeader: React.FC<PageHeaderProps> = ({ kicker, title, subtitle, actions }) => (
  <header className="relative overflow-hidden bg-abyss pb-20 pt-14 text-white sm:pb-24 sm:pt-16">
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgb(217_169_43/0.18),transparent_55%)]" aria-hidden="true" />
    <div className="section-shell relative max-w-4xl text-center">
      {kicker && <p className="eyebrow text-mango-light">{kicker}</p>}
      <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-white sm:text-5xl md:text-6xl">{title}</h1>
      {subtitle && <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-white/75">{subtitle}</p>}
      {actions && <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>}
    </div>
  </header>
);

export default PageHeader;
