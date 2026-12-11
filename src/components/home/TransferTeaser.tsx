import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { MdArrowForward, MdCheck } from 'react-icons/md';
import { useI18n } from '../../contexts/I18nContext';
import { useBrand } from '../../contexts/BrandContext';
import { localeText } from '../../lib/localeText';
import { whatsappLink } from '../../lib/contactLine';
import { track } from '../../lib/activity';
import { getTransferConfig } from '../../services/transferConfigService';

/**
 * The transfer offer in one breath: the rate per kilometre, what an extra
 * passenger adds, and the promise that every vehicle costs the same. The
 * figures are read from the transfer settings, so the admin changes them in
 * one place and this block follows.
 */
const TransferTeaser: React.FC = () => {
  const { locale } = useI18n();
  const { brandSettings } = useBrand();
  const [rate, setRate] = useState<{ perKm: number; extra: number; minimum: number }>({ perKm: 1.4, extra: 5, minimum: 25 });

  useEffect(() => {
    let active = true;
    getTransferConfig()
      .then((config) => {
        if (!active) return;
        const m = config.modifiers;
        setRate({
          perKm: Number(m.pricePerKm) || 1.4,
          extra: Number.isFinite(Number(m.extraPassengerFee)) ? Number(m.extraPassengerFee) : 5,
          minimum: Number(m.minimumPrice) || 0,
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const money = (value: number) => (Number.isInteger(value) ? `$${value}` : `$${value.toFixed(2)}`);
  const chat = whatsappLink(brandSettings.phoneNumber, locale, brandSettings.brandName, localeText(locale, { en: 'a transfer', es: 'un traslado', de: 'einen Transfer', fr: 'un transfert' }));

  const t = {
    eyebrow: localeText(locale, { en: 'Transfers', es: 'Traslados', de: 'Transfers', fr: 'Transferts' }),
    title: localeText(locale, {
      en: 'Airport to hotel, hotel to anywhere.',
      es: 'Del aeropuerto al hotel, y del hotel a donde quieras.',
      de: 'Vom Flughafen ins Hotel — und vom Hotel überallhin.',
      fr: 'De l’aéroport à l’hôtel, et de l’hôtel à partout.',
    }),
    perKm: localeText(locale, { en: 'per km in Punta Cana', es: 'por km en Punta Cana', de: 'pro km in Punta Cana', fr: 'le km à Punta Cana' }),
    points: [
      localeText(locale, {
        en: 'The same price for every vehicle — sedan, SUV or van.',
        es: 'El mismo precio para todos los vehículos: carro, jeepeta o van.',
        de: 'Gleicher Preis für jedes Fahrzeug — Limousine, SUV oder Van.',
        fr: 'Le même prix pour tous les véhicules — berline, SUV ou van.',
      }),
      localeText(locale, {
        en: `Each extra passenger adds ${money(rate.extra)}. That is it.`,
        es: `Cada pasajero adicional suma ${money(rate.extra)}. Y ya.`,
        de: `Jeder weitere Fahrgast kostet ${money(rate.extra)} extra. Das war’s.`,
        fr: `Chaque passager supplémentaire ajoute ${money(rate.extra)}. C’est tout.`,
      }),
      localeText(locale, {
        en: 'You see the full price before you book. No haggling at the curb.',
        es: 'Ves el precio completo antes de reservar. Sin regateo en la acera.',
        de: 'Sie sehen den Gesamtpreis vor der Buchung. Kein Feilschen am Bordstein.',
        fr: 'Vous voyez le prix total avant de réserver. Pas de marchandage sur le trottoir.',
      }),
    ],
    minimum: rate.minimum > 0
      ? localeText(locale, { en: `Minimum fare ${money(rate.minimum)}.`, es: `Tarifa mínima ${money(rate.minimum)}.`, de: `Mindestpreis ${money(rate.minimum)}.`, fr: `Course minimum ${money(rate.minimum)}.` })
      : '',
    cta: localeText(locale, { en: 'Get my price', es: 'Calcular mi precio', de: 'Preis berechnen', fr: 'Calculer mon prix' }),
    chat: localeText(locale, { en: 'Ask on WhatsApp', es: 'Preguntar por WhatsApp', de: 'Per WhatsApp fragen', fr: 'Demander sur WhatsApp' }),
  };

  return (
    <section className="bg-abyss py-16 text-white sm:py-20">
      <div className="section-shell grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow text-mango-light">{t.eyebrow}</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">{t.title}</h2>
          <ul className="mt-6 space-y-3">
            {t.points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-white/85">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mango text-ink"><MdCheck className="h-4 w-4" aria-hidden="true" /></span>
                {point}
              </li>
            ))}
          </ul>
          {t.minimum && <p className="mt-4 text-sm text-white/55">{t.minimum}</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/transport" className="tropical-button justify-center">
              {t.cta} <MdArrowForward className="h-5 w-5" aria-hidden="true" />
            </Link>
            {chat && (
              <a href={chat} target="_blank" rel="noreferrer" onClick={() => track('whatsapp', { source: 'transfer-teaser', locale })} className="tropical-button-outline on-dark justify-center">
                <FaWhatsapp className="h-5 w-5 text-[#25D366]" aria-hidden="true" /> {t.chat}
              </a>
            )}
          </div>
        </div>

        <div className="relative">
          <div className="grid grid-cols-2 gap-3">
            {['sedan', 'suv', 'minivan', 'sprinter'].map((key) => (
              <div key={key} className="overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10">
                <img src={`/vehicles/${key}.webp`} alt="" loading="lazy" decoding="async" className="aspect-[3/2] h-full w-full object-cover" />
              </div>
            ))}
          </div>
          <div className="absolute -bottom-5 left-1/2 w-max -translate-x-1/2 rounded-2xl bg-white px-6 py-3 text-center text-ink shadow-ink-xl">
            <span className="font-display text-4xl font-semibold">{money(rate.perKm)}</span>
            <span className="ml-2 text-sm font-semibold text-ink-soft">{t.perKm}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TransferTeaser;
