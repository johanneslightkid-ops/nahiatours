import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MdArrowForward, MdPhotoLibrary } from 'react-icons/md';
import { useI18n } from '../../contexts/I18nContext';
import { localeText } from '../../lib/localeText';
import type { Tour } from '../../services/toursService';
import { tourAnchor, tourPhotos, tourPrice, useTourList } from './useTourList';

/**
 * Straight after the welcome: the four days people ask about first — Saona,
 * the cities, the buggies, Catalina — each with several photographs and its
 * tours, every one a button that opens the tours page on that tour. Then the
 * rest of the catalogue, in short.
 *
 * Everything comes from the live catalogue; the bundled photos only fill a
 * collage when the catalogue has fewer pictures than it has frames.
 */

type Lang = 'en' | 'es' | 'fr' | 'de';
type Texts = Record<Lang, string>;

interface Group {
  key: string;
  match: RegExp;
  title: Texts;
  line: Texts;
  fallback: string[];
}

const GROUPS: Group[] = [
  {
    key: 'saona',
    match: /saona/i,
    title: { en: 'Saona Island', es: 'Isla Saona', de: 'Insel Saona', fr: 'Île Saona' },
    line: {
      en: 'The postcard you will send home: turquoise water, starfish in the shallows and rum on the catamaran.',
      es: 'La postal que vas a mandar a todo el mundo: agua turquesa, estrellas de mar y ron en el catamarán.',
      de: 'Die Postkarte, die Sie nach Hause schicken: türkisfarbenes Wasser, Seesterne im Flachen und Rum auf dem Katamaran.',
      fr: 'La carte postale que vous enverrez : eau turquoise, étoiles de mer et rhum sur le catamaran.',
    },
    fallback: ['/imgs/tours/tour_saona_extra_detail_1.jpg', '/imgs/tours/tour_saona_island_detail_14.jpg', '/imgs/tours/tour_saona_island_detail_20.jpg', '/imgs/tours/tour_isla_saona_vip_detail_4.jpg'],
  },
  {
    key: 'city',
    match: /santo domingo|saint-domingue|higüey|higuey|chav[oó]n|city|ciudad|stadt|ville|colonial/i,
    title: { en: 'City tours', es: 'Tours de ciudad', de: 'Stadttouren', fr: 'Visites de villes' },
    line: {
      en: 'Five centuries in a day: the Colonial Zone of Santo Domingo, the basilica of Higüey and the stone village of Altos de Chavón.',
      es: 'Cinco siglos en un día: la Zona Colonial de Santo Domingo, la Basílica de Higüey y el pueblo de piedra de Altos de Chavón.',
      de: 'Fünf Jahrhunderte an einem Tag: die Altstadt von Santo Domingo, die Basilika von Higüey und das Steindorf Altos de Chavón.',
      fr: 'Cinq siècles en une journée : la zone coloniale de Saint-Domingue, la basilique de Higüey et le village de pierre d’Altos de Chavón.',
    },
    fallback: ['/imgs/tours/tour_santo_domingo_detail_5.jpg', '/imgs/tours/tour_higuey_detail_1.jpg', '/imgs/tours/tour_altos_chavon_detail_1.jpg', '/imgs/tours/tour_santo_domingo_detail_6.jpg'],
  },
  {
    key: 'buggies',
    match: /bugg|atv|quad/i,
    title: { en: 'Buggies & ATVs', es: 'Buggies y cuatrimotos', de: 'Buggys & Quads', fr: 'Buggies & quads' },
    line: {
      en: 'Red mud, a swim in a cave and Macao beach at full throttle. Wear clothes you are not too attached to.',
      es: 'Lodo rojo, un baño en la cueva y la playa Macao a todo motor. Ponte ropa a la que no le tengas mucho cariño.',
      de: 'Roter Schlamm, ein Bad in der Höhle und Macao Beach mit Vollgas. Ziehen Sie nichts an, woran Ihr Herz hängt.',
      fr: 'De la boue rouge, une baignade dans la grotte et la plage de Macao à plein gaz. Mettez des vêtements auxquels vous ne tenez pas trop.',
    },
    fallback: ['/imgs/tours/tour_buggies_detail_3.jpg', '/imgs/tours/tour_buggies_detail_2.jpg', '/imgs/tours/tour_buggies_detail_4.jpg', '/imgs/tours/tour_buggies_detail_5.jpg'],
  },
  {
    key: 'catalina',
    match: /catalina/i,
    title: { en: 'Catalina Island', es: 'Isla Catalina', de: 'Insel Catalina', fr: 'Île Catalina' },
    line: {
      en: 'Two of the clearest reefs in the country — the Wall and the Aquarium — then a quiet beach and nothing on the agenda.',
      es: 'Dos de los arrecifes más claros del país — la Pared y el Acuario — y después una playa tranquila sin nada en la agenda.',
      de: 'Zwei der klarsten Riffe des Landes — die Wand und das Aquarium — und danach ein ruhiger Strand ohne Programm.',
      fr: 'Deux des récifs les plus limpides du pays — le Mur et l’Aquarium — puis une plage tranquille et rien au programme.',
    },
    fallback: ['/imgs/tours/tour_catalina_exclusiv_detail_4.jpg', '/imgs/tours/tour_catalina_exclusiv_detail_3.jpg', '/imgs/tours/tour_catalina_exclusiv_detail_2.jpg', '/imgs/tours/tour_catalina_exclusiv_detail_5.jpg'],
  },
];

const priceLabel = (locale: string, amount: number | null) =>
  amount === null ? '' : localeText(locale, { en: `from $${amount}`, es: `desde US$${amount}`, de: `ab ${amount} $`, fr: `dès ${amount} $` });

const BookLink: React.FC<{ tour: Tour; locale: string; className?: string }> = ({ tour, locale, className = '' }) => (
  <Link to={tourAnchor(tour)} className={`inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white no-underline transition-colors hover:bg-sky-dark ${className}`}>
    {localeText(locale, { en: 'Book', es: 'Reservar', de: 'Buchen', fr: 'Réserver' })}
    <MdArrowForward className="h-3.5 w-3.5" aria-hidden="true" />
  </Link>
);

const Collage: React.FC<{ photos: string[]; title: string; to: string; more: number }> = ({ photos, title, to, more }) => (
  <>
    {/* Phones: swipe through every photo. */}
    <div className="scroll-snap-x -mx-5 flex gap-2 overflow-x-auto px-5 sm:hidden">
      {photos.map((src, index) => (
        <Link key={src} to={to} className="mosaic-tile block aspect-[4/3] w-[78%] shrink-0 overflow-hidden rounded-xl bg-paper-warm">
          <img src={src} alt={`${title} · ${index + 1}`} loading="lazy" decoding="async" className="mosaic-img h-full w-full object-cover" />
        </Link>
      ))}
    </div>
    {/* Wider screens: one large frame and two small ones. */}
    <Link to={to} className="hidden aspect-[16/10] grid-cols-3 grid-rows-2 gap-1.5 overflow-hidden rounded-xl sm:grid">
      {photos.slice(0, 3).map((src, index) => (
        <span key={src} className={`mosaic-tile relative block overflow-hidden bg-paper-warm ${index === 0 ? 'col-span-2 row-span-2' : ''}`}>
          <img src={src} alt={`${title} · ${index + 1}`} loading="lazy" decoding="async" className="mosaic-img h-full w-full object-cover" />
          {index === 2 && more > 0 && (
            <span className="absolute inset-0 grid place-items-center bg-abyss/55 text-sm font-bold text-white">
              <span className="inline-flex items-center gap-1.5"><MdPhotoLibrary className="h-4 w-4" aria-hidden="true" />+{more}</span>
            </span>
          )}
        </span>
      ))}
    </Link>
  </>
);

const FeaturedTours: React.FC = () => {
  const { locale } = useI18n();
  const lang: Lang = (['es', 'fr', 'de'].includes(locale) ? locale : 'en') as Lang;
  const { tours, loading } = useTourList();

  const { groups, rest } = useMemo(() => {
    const used = new Set<number>();
    const built = GROUPS.map((group) => {
      const matches = tours.filter((tour) => group.match.test(`${tour.title} ${tour.description.slice(0, 160)}`) && !used.has(tour.id));
      matches.forEach((tour) => used.add(tour.id));
      const photos = [...new Set([...matches.flatMap(tourPhotos), ...group.fallback])];
      const prices = matches.map(tourPrice).filter((value): value is number => value !== null);
      return { group, matches, photos: photos.slice(0, 8), total: photos.length, from: prices.length ? Math.min(...prices) : null };
    });
    return { groups: built, rest: tours.filter((tour) => !used.has(tour.id)) };
  }, [tours]);

  const t = {
    eyebrow: localeText(locale, { en: 'Where we take you', es: 'A dónde te llevamos', de: 'Wohin wir Sie bringen', fr: 'Où nous vous emmenons' }),
    title: localeText(locale, { en: 'Days our guests talk about for years', es: 'Días de los que nuestros clientes hablan por años', de: 'Tage, von denen unsere Gäste noch Jahre erzählen', fr: 'Des journées dont nos clients parlent pendant des années' }),
    sub: localeText(locale, { en: 'Pick-up at your hotel, a fixed price, and a driver who waits for you — not the other way round.', es: 'Recogida en tu hotel, precio fijo y un chofer que te espera a ti, no al revés.', de: 'Abholung am Hotel, Festpreis und ein Fahrer, der auf Sie wartet — nicht umgekehrt.', fr: 'Prise en charge à l’hôtel, prix fixe, et un chauffeur qui vous attend — pas l’inverse.' }),
    seeAll: localeText(locale, { en: 'See and book', es: 'Ver y reservar', de: 'Ansehen & buchen', fr: 'Voir et réserver' }),
    more: localeText(locale, { en: 'More days out', es: 'Más excursiones', de: 'Weitere Ausflüge', fr: 'Autres excursions' }),
    all: localeText(locale, { en: `View all ${tours.length} tours`, es: `Ver las ${tours.length} excursiones`, de: `Alle ${tours.length} Ausflüge ansehen`, fr: `Voir les ${tours.length} excursions` }),
  };

  if (!loading && tours.length === 0) return null;

  return (
    <section id="featured-tours" className="bg-paper py-16 sm:py-20">
      <div className="section-shell">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow text-mango-dark">{t.eyebrow}</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">{t.title}</h2>
          <p className="mt-4 text-lg text-ink-soft">{t.sub}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          {(loading && tours.length === 0 ? GROUPS.map((group) => ({ group, matches: [] as Tour[], photos: group.fallback, total: group.fallback.length, from: null })) : groups).map(
            ({ group, matches, photos, total, from }) => {
              const first = matches[0];
              const to = first ? tourAnchor(first) : '/tours';
              return (
                <article key={group.key} className="flex min-w-0 flex-col rounded-2xl border border-ink/10 bg-white p-5 shadow-ink-sm sm:p-6">
                  <Collage photos={photos} title={group.title[lang]} to={to} more={Math.max(0, total - 3)} />
                  <div className="mt-5 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-3xl font-semibold text-ink">{group.title[lang]}</h3>
                      <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">{group.line[lang]}</p>
                    </div>
                    {from !== null && (
                      <p className="shrink-0 rounded-full bg-mango-light px-3 py-1 text-xs font-bold text-ink">{priceLabel(locale, from)}</p>
                    )}
                  </div>
                  {matches.length > 0 && (
                    <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
                      {matches.slice(0, 4).map((tour) => (
                        <li key={tour.id} className="flex items-center justify-between gap-3 py-2.5">
                          <Link to={tourAnchor(tour)} className="min-w-0 flex-1 truncate text-sm font-semibold text-ink no-underline hover:text-sky-dark">
                            {tour.title}
                          </Link>
                          <span className="shrink-0 text-xs font-semibold text-ink-light">{priceLabel(locale, tourPrice(tour))}</span>
                          <BookLink tour={tour} locale={locale} />
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to={to} className="tropical-button mt-5 self-start !py-2.5 text-sm">
                    {t.seeAll} <MdArrowForward className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            }
          )}
        </div>

        {rest.length > 0 && (
          <div className="mt-16">
            <div className="flex items-end justify-between gap-4">
              <h3 className="font-display text-3xl font-semibold text-ink">{t.more}</h3>
              <Link to="/tours" className="hidden items-center gap-1 text-sm font-semibold text-sky-dark sm:inline-flex">
                {t.all} <MdArrowForward className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="scroll-snap-x -mx-5 mt-6 flex gap-4 overflow-x-auto px-5 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
              {rest.slice(0, 8).map((tour) => (
                <article key={tour.id} className="group flex w-[70%] shrink-0 flex-col overflow-hidden rounded-xl border border-ink/10 bg-white sm:w-[42%] lg:w-auto">
                  <Link to={tourAnchor(tour)} className="mosaic-tile block aspect-[4/3] overflow-hidden bg-paper-warm">
                    <img src={tour.image} alt={tour.title} loading="lazy" decoding="async" className="mosaic-img h-full w-full object-cover" />
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <h4 className="line-clamp-2 font-sans text-[0.95rem] font-bold leading-snug text-ink">{tour.title}</h4>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <span className="text-sm font-semibold text-ink-soft">{priceLabel(locale, tourPrice(tour))}</span>
                      <BookLink tour={tour} locale={locale} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link to="/tours" className="tropical-button-outline">
                {t.all} <MdArrowForward className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedTours;
