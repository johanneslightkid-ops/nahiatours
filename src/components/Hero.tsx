import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaStar, FaWhatsapp } from 'react-icons/fa';
import { MdArrowForward, MdVerified, MdAirportShuttle, MdSchedule } from 'react-icons/md';
import { useBrand } from '../contexts/BrandContext';
import { useI18n } from '../contexts/I18nContext';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useDeferredVideo } from '../lib/useDeferredVideo';
import { whatsappLink } from '../lib/contactLine';
import { track } from '../lib/activity';
import { getPublishedTestimonials, getRatingVisibility } from '../services/testimonialService';
import type { HeroMediaItem } from '../services/brandService';

interface HeroProps {
  /** The picture behind the welcome when the admin has not chosen one. */
  backgroundImage?: string;
}

type Lang = 'en' | 'es' | 'fr' | 'de';

/**
 * The welcome, written for each language rather than translated: the joke
 * that lands with a German (the train is late, the towel is on the lounger)
 * means nothing to someone from Santo Domingo, who laughs instead at
 * "hora dominicana" — and the French get a pun on "grève".
 */
const WELCOME: Record<Lang, { eyebrow: string; title: string; body: string[]; sign: string }> = {
  en: {
    eyebrow: 'Welcome to Punta Cana',
    title: 'Relax. Your only job here is choosing the sunscreen.',
    body: [
      'Hi, we’re Noah & Ian. We’ll be at arrivals with your name on a sign — spelled correctly, we practise — plus air-conditioning, ice-cold water and a driver who knows every shortcut and every speed bump between the airport and your hotel.',
      'Saona, the buggies, Santo Domingo: we’ll get you there too, on time and at a fixed price you see before you book. You bring the flip-flops. We’ll handle the rest.',
    ],
    sign: 'Noah & Ian',
  },
  es: {
    eyebrow: 'Bienvenidos a Punta Cana',
    title: 'Aquí el único estrés es escoger la playa.',
    body: [
      '¡Bienvenido, mi gente! Somos Noah e Ian. Te buscamos en el aeropuerto con tu nombre bien escrito en el letrero, el aire a full y una agüita bien fría. Y sí: llegamos a tiempo. Hora gringa, no hora dominicana.',
      'Después te llevamos a Saona, a los buggies o a la Zona Colonial, con el precio claro desde antes y sin cuentos. Tú pones las ganas de gozar; nosotros ponemos el transporte.',
    ],
    sign: 'Noah & Ian',
  },
  de: {
    eyebrow: 'Willkommen in Punta Cana',
    title: 'Pünktlicher als die Bahn. Versprochen.',
    body: [
      'Wir sind Noah & Ian. Wir holen Sie am Flughafen ab — mit Ihrem Namen auf dem Schild, richtig geschrieben, inklusive Umlaut —, mit Klimaanlage und eiskaltem Wasser. Der Preis steht vorher fest: keine Überraschungen, kein Feilschen in der Mittagshitze.',
      'Danach geht es nach Saona, zu den Buggys oder nach Santo Domingo. Wir kümmern uns um alles. Nur die Liege am Pool müssen Sie weiterhin selbst mit dem Handtuch reservieren.',
    ],
    sign: 'Noah & Ian',
  },
  fr: {
    eyebrow: 'Bienvenue à Punta Cana',
    title: 'Ici, la seule grève est de sable blanc.',
    body: [
      'Nous, c’est Noah & Ian. On vous attend à l’aéroport avec votre nom sur la pancarte — accents compris —, la clim et une bouteille d’eau bien fraîche. Prix fixé d’avance, chauffeur ponctuel : pas besoin de négocier sous le soleil de midi.',
      'Ensuite : Saona, les buggies, Saint-Domingue… On s’occupe du trajet. Vous, occupez-vous de ne rien faire. C’est un vrai métier, ici.',
    ],
    sign: 'Noah & Ian',
  },
};

const UI: Record<Lang, { tours: string; ride: string; chat: string; fixed: string; pickup: string; reply: string; reviews: string }> = {
  en: { tours: 'Book a tour', ride: 'Book a transfer', chat: 'WhatsApp us', fixed: '$1.40 per km · price shown before you book', pickup: 'Airport & hotel pick-up', reply: 'Real people, quick replies', reviews: 'guest rating' },
  es: { tours: 'Reservar excursión', ride: 'Reservar traslado', chat: 'Escríbenos', fixed: 'US$1.40 por km · precio claro antes de reservar', pickup: 'Recogida en aeropuerto y hotel', reply: 'Gente real, respuesta rápida', reviews: 'valoración de clientes' },
  de: { tours: 'Ausflug buchen', ride: 'Transfer buchen', chat: 'WhatsApp', fixed: '1,40 $ pro km · Festpreis vor der Buchung', pickup: 'Abholung an Flughafen & Hotel', reply: 'Echte Menschen, schnelle Antwort', reviews: 'Gästebewertung' },
  fr: { tours: 'Réserver une excursion', ride: 'Réserver un transfert', chat: 'WhatsApp', fixed: '1,40 $ le km · prix affiché avant réservation', pickup: 'Prise en charge aéroport & hôtel', reply: 'De vraies personnes, réponse rapide', reviews: 'note des clients' },
};

const FALLBACK = '/imgs/hero/hero-saona-1600.webp';
const FALLBACK_SMALL = '/imgs/hero/hero-saona-900.webp';

const Hero: React.FC<HeroProps> = ({ backgroundImage }) => {
  const { brandSettings } = useBrand();
  const { locale } = useI18n();
  const lang: Lang = (['es', 'fr', 'de'].includes(locale) ? locale : 'en') as Lang;
  const copy = WELCOME[lang];
  const ui = UI[lang];
  const wide = useMediaQuery('(min-width: 768px)');

  // The admin's first hero picture leads; the bundled Saona shore otherwise.
  const chosen: HeroMediaItem | undefined = brandSettings.heroMedia?.[0];
  const still = chosen?.type === 'image' ? chosen.url : backgroundImage || FALLBACK;
  const usesBundled = still === FALLBACK;
  // Footage only where it is worth its weight: a wide screen, on a connection that can take it.
  const showVideo = useDeferredVideo(Boolean(wide && chosen?.type === 'video'));

  const [rating, setRating] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      const testimonials = await getPublishedTestimonials();
      if (!active) return;
      const range = brandSettings.heroRatingRange ?? { min: 3, max: 5 };
      const result = getRatingVisibility(testimonials, { enabled: brandSettings.heroRatingEnabled, min: range.min, max: range.max });
      setRating(result.visible && result.average ? result.average : null);
    })();
    return () => {
      active = false;
    };
  }, [brandSettings.heroRatingEnabled, brandSettings.heroRatingRange]);

  const chat = whatsappLink(brandSettings.phoneNumber, locale, brandSettings.brandName);

  return (
    <section className="relative isolate overflow-hidden bg-abyss text-white">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        {showVideo && chosen?.type === 'video' ? (
          <video className="h-full w-full object-cover" autoPlay muted loop playsInline preload="metadata" poster={FALLBACK}>
            <source src={chosen.url} />
          </video>
        ) : (
          <img
            src={still}
            srcSet={usesBundled ? `${FALLBACK_SMALL} 900w, ${FALLBACK} 1600w` : undefined}
            sizes="100vw"
            alt=""
            className="h-full w-full object-cover object-[60%_50%]"
            {...{ fetchpriority: 'high' }}
            decoding="async"
          />
        )}
        <div className="hero-shade absolute inset-0" />
      </div>

      <div className="section-shell flex flex-col justify-center pb-16 pt-10 sm:pb-20 sm:pt-14 md:min-h-[38rem] md:py-24 lg:min-h-[42rem]">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-3 text-mango-light">
            <span className="h-px w-8 bg-mango-light/70" aria-hidden="true" />
            {copy.eyebrow}
          </p>
          <h1 className="mt-4 font-display text-[2.2rem] font-semibold leading-[1.05] text-white sm:text-5xl lg:text-[4.1rem]">
            {copy.title}
          </h1>
          <div className="mt-5 space-y-3 text-[0.95rem] leading-relaxed text-white/85 sm:text-lg">
            {copy.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
          <p className="mt-4 font-display text-xl italic text-mango-light">— {copy.sign}</p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link to="/tours" className="tropical-button justify-center">
              {ui.tours} <MdArrowForward className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link to="/transport" className="tropical-button-outline on-dark justify-center">
              <MdAirportShuttle className="h-5 w-5" aria-hidden="true" /> {ui.ride}
            </Link>
            {chat && (
              <a
                href={chat}
                target="_blank"
                rel="noreferrer"
                onClick={() => track('whatsapp', { source: 'hero', locale })}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 font-bold text-white no-underline transition-transform hover:-translate-y-0.5"
              >
                <FaWhatsapp className="h-5 w-5" aria-hidden="true" /> {ui.chat}
              </a>
            )}
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-white/80">
            <li className="flex items-center gap-2"><MdVerified className="h-4 w-4 text-mango-light" aria-hidden="true" />{ui.fixed}</li>
            <li className="flex items-center gap-2"><MdAirportShuttle className="h-4 w-4 text-mango-light" aria-hidden="true" />{ui.pickup}</li>
            <li className="flex items-center gap-2"><MdSchedule className="h-4 w-4 text-mango-light" aria-hidden="true" />{ui.reply}</li>
            {rating && (
              <li className="flex items-center gap-2">
                <FaStar className="h-4 w-4 text-mango-light" aria-hidden="true" />
                <strong className="text-white">{rating.toFixed(1)}</strong> {ui.reviews}
              </li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Hero;
