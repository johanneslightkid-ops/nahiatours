import React, { useState, useEffect } from 'react';
import { FormattedMessage } from 'react-intl';
import { Link, useLocation } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { MdAirportShuttle } from 'react-icons/md';
import TourCard from '../components/TourCard';
import { Tour, getTours, getServiceSlug } from '../services/toursService';
import { getContentLocale, useI18n } from '../contexts/I18nContext';
import { useBrand } from '../contexts/BrandContext';
import PageHeader from '../components/layout/PageHeader';
import { localeText } from '../lib/localeText';
import { whatsappLink } from '../lib/contactLine';

/**
 * Every excursion, each card bookable where it stands.
 *
 * A link to "/tours#tour-12" — from an article's "book this tour", from the
 * home page — opens this page and glides to that card once the catalogue has
 * loaded (see ScrollToHash), and the card is outlined for a moment so the eye
 * finds it.
 */
const Tours: React.FC = () => {
  const { locale } = useI18n();
  const { brandSettings } = useBrand();
  const { hash } = useLocation();
  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);
  const spotlightId = /^#tour-(\d+)/.exec(hash)?.[1];

  useEffect(() => {
    let active = true;
    setLoading(true);
    getTours(getContentLocale(locale)).then((fetched) => {
      if (!active) return;
      setTours(fetched);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [locale]);

  const chat = whatsappLink(brandSettings.phoneNumber, locale, brandSettings.brandName);

  return (
    <div className="page-top pb-20">
      <PageHeader
        kicker={localeText(locale, { en: 'Pick your day', es: 'Escoge tu día', de: 'Wählen Sie Ihren Tag', fr: 'Choisissez votre journée' })}
        title={<FormattedMessage id="tours.title" />}
        subtitle={<FormattedMessage id="tours.dynamicSubtitle" values={{ brand: brandSettings.brandName }} />}
        actions={
          <>
            {chat && (
              <a href={chat} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-bold text-white no-underline">
                <FaWhatsapp className="h-5 w-5" aria-hidden="true" />
                {localeText(locale, { en: 'Not sure? Ask us', es: '¿Dudas? Pregúntanos', de: 'Unsicher? Fragen Sie uns', fr: 'Une hésitation ? Demandez-nous' })}
              </a>
            )}
            <Link to="/transport" className="tropical-button-outline on-dark justify-center">
              <MdAirportShuttle className="h-5 w-5" aria-hidden="true" />
              {localeText(locale, { en: 'Just a transfer', es: 'Solo un traslado', de: 'Nur ein Transfer', fr: 'Juste un transfert' })}
            </Link>
          </>
        }
      />

      <div className="section-shell -mt-10">
        {loading ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((key) => (
              <div key={key} className="h-[28rem] animate-pulse rounded-[18px] border border-ink/10 bg-white" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {tours.map((tour, index) => (
              <TourCard
                key={tour.id}
                anchorId={`tour-${tour.id}`}
                spotlight={spotlightId === String(tour.id)}
                image={tour.image}
                title={tour.title}
                description={tour.description}
                price={tour.price}
                pricingOptions={tour.pricingOptions}
                excursionName={tour.title}
                detailsPath={`/details/tours/${getServiceSlug(tour)}`}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Tours;
