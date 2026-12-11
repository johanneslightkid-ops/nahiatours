import React, { useMemo, useState } from 'react';
import { localeTag } from '../lib/localeText';
import { FormattedMessage, useIntl } from 'react-intl';
import { Link } from 'react-router-dom';
import { generateWhatsAppMessage } from '../utils/whatsapp';
import { useBrand } from '../contexts/BrandContext';
import { PricingOption, perPersonTier } from '../services/toursService';
import PaymentDropdown from './ui/PaymentDropdown';
import AddToCartButton from './cart/AddToCartButton';
import { summariseDescription } from '../lib/cart';
import MarkdownRenderer from './ui/MarkdownRenderer';
import { playClickFx, playHoverFx } from '../lib/soundEngine';
import { track } from '../lib/activity';

interface TourCardProps {
  image: string;
  title: string;
  description: string;
  price: string;
  pricingOptions?: PricingOption[];
  excursionName: string;
  detailsPath: string;
  enabled?: boolean;
  showPrice?: boolean;
  showDetailsLink?: boolean;
  index?: number;
  /** The anchor other pages link to ("/tours#tour-12"). */
  anchorId?: string;
  /** Set when the guest was sent here for this tour: it is outlined for a moment. */
  spotlight?: boolean;
}

const TourCard: React.FC<TourCardProps> = ({
  image,
  title,
  description,
  price,
  pricingOptions = [],
  excursionName,
  detailsPath,
  enabled = true,
  showPrice = true,
  showDetailsLink = true,
  index = 0,
  anchorId,
  spotlight = false,
}) => {
  const intl = useIntl();
  const { brandSettings } = useBrand();
  const brandName = brandSettings.brandName;
  const locale = (['es', 'de', 'fr'].includes(intl.locale) ? intl.locale : 'en') as 'en' | 'es' | 'de' | 'fr';

  // Everyone pays the same rate, so a tour has exactly one price and the only
  // thing to ask for is how many people are coming.
  const rate: PricingOption = pricingOptions[0] ?? {
    tier: perPersonTier(locale),
    price,
    amount: null,
  };

  const [selectedDate, setSelectedDate] = useState('');
  const [persons, setPersons] = useState(1);

  const totalAmount = useMemo(() => (rate.amount ?? 0) * persons, [rate.amount, persons]);

  const formattedSelectedDate = selectedDate
    ? new Intl.DateTimeFormat(localeTag(intl.locale), {
      dateStyle: 'full',
    }).format(new Date(`${selectedDate}T00:00:00`))
    : '';

  const facts = useMemo(() => summariseDescription(description), [description]);
  /** This tour as the guest has set it up right now: day, head count, price. */
  const cartItem = () => ({
    category: 'tours',
    serviceId: /\/(\d+)$/.exec(detailsPath)?.[1],
    title,
    image,
    description: facts.intro,
    detailsPath,
    date: selectedDate || undefined,
    persons: Math.max(1, persons),
    unitPrice: rate.amount ?? null,
    tier: rate.tier,
    duration: facts.duration || undefined,
    included: facts.included,
    goodToKnow: facts.goodToKnow,
  });

  const handlePersonsChange = (nextValue: string) => {
    setPersons(Math.max(0, Number(nextValue) || 0));
  };

  const handleBookNow = () => {
    playClickFx();
    let message = '';
    message += `Hello, I want to book ${excursionName} with ${brandName}\n`;
    message += `Participants: ${persons} ${persons === 1 ? 'person' : 'persons'}\n`;
    message += `Preferred date: ${formattedSelectedDate || 'Not specified'}\n`;
    message += `Price: ${totalAmount > 0 ? totalAmount : price} USD`;
    message += `\n`;
    message += `Hola, deseo reservar el ${excursionName} con ${brandName}\n`;
    message += `Participantes: ${persons} ${persons === 1 ? 'persona' : 'personas'}\n`;
    message += `Fecha preferida: ${formattedSelectedDate || 'No especificada'}\n`;
    message += `Precio: ${totalAmount > 0 ? totalAmount : price} USD`;

    const whatsappUrl = generateWhatsAppMessage(brandSettings.phoneNumber, message);
    track('reserve', { source: 'tour-card', tour: title, locale: intl.locale });

    if (whatsappUrl) {
      window.open(whatsappUrl, '_blank');
    }
  };

  return (
    <article
      id={anchorId}
      onMouseEnter={() => playHoverFx()}
      className={`group flex h-auto w-full scroll-mt-[calc(var(--header-h)+1rem)] flex-col justify-between overflow-hidden rounded-[18px] artsy-glass-card ${spotlight ? 'tour-spotlight' : ''}`}
      data-index={index}
    >
      {/* Media Frame */}
      <div className="relative aspect-[16/10] overflow-hidden">
        <Link to={detailsPath} onClick={() => playClickFx()} className="block h-full w-full" aria-label={title}>
          <img
            src={image}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" loading="lazy" decoding="async"
          />
        </Link>
        {showPrice && rate.price && (
          <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-ink shadow-ink-sm">
            {rate.price}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex h-full flex-col justify-between p-6 sm:p-7">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-semibold leading-tight text-ink">
                {title}
              </h3>
            </div>
            {showDetailsLink && (
              <Link
                to={detailsPath}
                onClick={() => playClickFx()}
                className="shrink-0 text-xs font-extrabold uppercase tracking-wider text-lagoon-dark underline decoration-mango decoration-2 underline-offset-4 transition hover:text-mango-dark"
              >
                <FormattedMessage id="details.view" defaultMessage="View Details" />
              </Link>
            )}
          </div>

          <div className="text-sm font-semibold leading-relaxed text-ink-soft">
            <MarkdownRenderer content={description} />
          </div>

          {showPrice && (
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center rounded-full border-2 border-ink bg-lagoon-light px-3.5 py-1 text-xs font-extrabold text-ink">
                {rate.tier}: <strong className="ml-1 text-ink">{rate.price}</strong>
              </span>
            </div>
          )}
        </div>

        {enabled && (
          <div className="mt-6 space-y-4 border-t-2 border-dashed border-ink/25 pt-6">
            <label className="block space-y-1.5 rounded-2xl border-2 border-ink bg-paper p-3 text-left">
              <span className="block text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                {rate.tier}
              </span>
              <input
                type="number"
                min="0"
                value={persons}
                onChange={(event) => handlePersonsChange(event.target.value)}
                className="w-full rounded-xl border-2 border-ink bg-white px-3 py-1.5 text-sm font-extrabold text-ink outline-none transition focus:bg-lagoon-light"
              />
            </label>

            <label className="block space-y-1.5 text-left">
              <span className="text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                <FormattedMessage id="tours.dateLabel" defaultMessage="Preferred Date" />
              </span>
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
                className="w-full rounded-xl border-2 border-ink bg-white px-4 py-2.5 text-sm font-bold text-ink outline-none transition focus:bg-lagoon-light"
              />
            </label>

            <div className="flex items-center justify-between rounded-[22px_12px_22px_12px] bg-gradient-to-r from-mango-light to-mango px-5 py-3 shadow-mango">
              <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
                <FormattedMessage id="payment.total" defaultMessage="Total Estimate" />
              </span>
              <span className="font-display text-xl font-extrabold text-ink">
                {totalAmount > 0 ? `$${totalAmount} USD` : price}
              </span>
            </div>

            <div className="space-y-3 pt-1">
              <button onClick={handleBookNow} className="tropical-button w-full justify-center">
                <FormattedMessage id="tours.bookNow" />
              </button>
              <div className="flex justify-center w-full">
                <PaymentDropdown
                  excursionTitle={title}
                  selectedPrice={totalAmount > 0 ? `$${totalAmount} USD` : price}
                  amount={totalAmount > 0 ? totalAmount : undefined}
                  persons={Math.max(1, persons)}
                  bookingDate={formattedSelectedDate}
                  category="tours"
                  locale={intl.locale}
                  className="w-full"
                />
              </div>
              <AddToCartButton item={cartItem} locale={intl.locale} />
            </div>
          </div>
        )}
      </div>
    </article>
  );
};

export default TourCard;
