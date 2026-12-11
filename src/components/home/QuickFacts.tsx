import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaWhatsapp, FaStar } from 'react-icons/fa';
import { MdArrowForward, MdExplore, MdAirportShuttle, MdRateReview } from 'react-icons/md';
import { localeText } from '../../lib/localeText';
import { useI18n } from '../../contexts/I18nContext';
import { useBrand } from '../../contexts/BrandContext';
import { getPublishedTestimonials, getRatingVisibility } from '../../services/testimonialService';
import { whatsappLink } from '../../lib/contactLine';
import { track } from '../../lib/activity';
import { useTourList } from './useTourList';

/**
 * Four facts under the welcome, each one a door.
 *
 *   • The number of excursions is counted from the live catalogue, and opens it.
 *   • The guest rating opens the review form — the people most likely to
 *     click a rating are the ones who have just had the day.
 *   • "24/7 on WhatsApp" is not a claim to read but a chat to start.
 *   • The pick-up opens the transfer page.
 */

const openReview = () => {
  // On the home page the review wizard is already mounted: ask it to open,
  // then bring it into view.
  window.dispatchEvent(new Event('open-review'));
  window.setTimeout(() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
};

interface Tile {
  key: string;
  icon: React.ReactNode;
  iconClass: string;
  value: React.ReactNode;
  label: string;
  action: string;
  render: (children: React.ReactNode, className: string) => React.ReactNode;
}

const QuickFacts: React.FC = () => {
  const { locale } = useI18n();
  const { brandSettings } = useBrand();
  const { tours, loading } = useTourList();
  const say = (texts: { en: string; es: string; de: string; fr: string }) => localeText(locale, texts);
  const [rating, setRating] = useState<{ average: number; count: number } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const testimonials = await getPublishedTestimonials();
      if (!active) return;
      const range = brandSettings.heroRatingRange ?? { min: 3, max: 5 };
      const result = getRatingVisibility(testimonials, { enabled: brandSettings.heroRatingEnabled, min: range.min, max: range.max });
      setRating(result.visible && result.average !== null ? { average: result.average, count: testimonials.length } : null);
    })();
    return () => {
      active = false;
    };
  }, [brandSettings.heroRatingEnabled, brandSettings.heroRatingRange]);

  const chat = whatsappLink(brandSettings.phoneNumber, locale, brandSettings.brandName);

  const tiles: Tile[] = [
    {
      key: 'tours',
      icon: <MdExplore className="h-6 w-6" />,
      iconClass: 'bg-sky-light text-sky-dark',
      value: loading && tours.length === 0 ? <span className="inline-block h-8 w-10 animate-pulse rounded bg-ink/10 align-middle" /> : tours.length,
      label: say({ en: 'curated excursions', es: 'excursiones seleccionadas', de: 'ausgewählte Ausflüge', fr: 'excursions sélectionnées' }),
      action: say({ en: 'Browse them all', es: 'Ver todas', de: 'Alle ansehen', fr: 'Tout voir' }),
      render: (children, className) => <Link to="/tours" className={className}>{children}</Link>,
    },
    {
      key: 'rating',
      icon: rating ? <FaStar className="h-5 w-5" /> : <MdRateReview className="h-6 w-6" />,
      iconClass: 'bg-mango-light text-mango-dark',
      value: rating ? (
        <span className="inline-flex items-baseline gap-1.5">
          {rating.average.toFixed(1)}
          <span className="font-sans text-sm font-semibold text-ink-light">/ 5</span>
        </span>
      ) : (
        <span className="flex gap-0.5 text-mango" aria-label="5/5">
          {[0, 1, 2, 3, 4].map((star) => (
            <FaStar key={star} className="h-5 w-5" aria-hidden="true" />
          ))}
        </span>
      ),
      label: rating
        ? say({ en: 'average guest rating', es: 'valoración media', de: 'durchschnittliche Gästebewertung', fr: 'note moyenne des voyageurs' })
        : say({ en: 'tell us how it went', es: 'cuéntanos qué tal', de: 'wie war es?', fr: 'racontez-nous' }),
      action: say({ en: 'Leave a review', es: 'Deja tu reseña', de: 'Bewertung schreiben', fr: 'Laisser un avis' }),
      render: (children, className) => (
        <a
          href="#reviews"
          onClick={(event) => {
            event.preventDefault();
            openReview();
          }}
          className={className}
        >
          {children}
        </a>
      ),
    },
    {
      key: 'whatsapp',
      icon: <FaWhatsapp className="h-6 w-6" />,
      iconClass: 'bg-[#25D366] text-white',
      value: '24/7',
      label: say({ en: 'WhatsApp replies', es: 'respuesta por WhatsApp', de: 'Antwort per WhatsApp', fr: 'réponse sur WhatsApp' }),
      action: say({ en: 'Start a chat', es: 'Escribir ahora', de: 'Chat starten', fr: 'Écrire maintenant' }),
      render: (children, className) =>
        chat ? (
          <a href={chat} target="_blank" rel="noreferrer" onClick={() => track('whatsapp', { source: 'facts', locale })} className={className}>
            {children}
          </a>
        ) : (
          <Link to="/contact" className={className}>{children}</Link>
        ),
    },
    {
      key: 'pickup',
      icon: <MdAirportShuttle className="h-6 w-6" />,
      iconClass: 'bg-lagoon-light text-lagoon-dark',
      value: say({ en: 'Included', es: 'Incluida', de: 'Inklusive', fr: 'Incluse' }),
      label: say({ en: 'hotel pick-up & drop-off', es: 'recogida y regreso al hotel', de: 'Abholung & Rückfahrt zum Hotel', fr: 'aller-retour depuis l’hôtel' }),
      action: say({ en: 'Book a transfer', es: 'Reservar traslado', de: 'Transfer buchen', fr: 'Réserver un transfert' }),
      render: (children, className) => <Link to="/transport" className={className}>{children}</Link>,
    },
  ];

  return (
    <section className="relative z-10 bg-paper pb-4">
      <div className="section-shell">
        <div className="-mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-ink-lg sm:-mt-12 lg:grid-cols-4">
          {tiles.map((tile, index) => (
            <React.Fragment key={tile.key}>
              {tile.render(
                <>
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${tile.iconClass} transition-transform duration-300 group-hover:scale-110`} aria-hidden="true">
                    {tile.icon}
                  </span>
                  <span className="mt-3 block font-display text-[2rem] font-semibold leading-none text-ink sm:text-[2.3rem]">{tile.value}</span>
                  <span className="mt-1.5 block text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ink-soft">{tile.label}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-sky-dark">
                    {tile.action}
                    <MdArrowForward className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </>,
                `group flex flex-col items-start p-5 no-underline transition-colors hover:bg-paper sm:p-7 ${index % 2 === 0 ? 'border-r border-ink/10' : ''} ${index < 2 ? 'border-b border-ink/10 lg:border-b-0' : ''} ${index === 1 ? 'lg:border-r' : ''}`
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
};

export default QuickFacts;
