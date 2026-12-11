import React from 'react';
import { useLocation } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { useBrand } from '../contexts/BrandContext';
import { useI18n } from '../contexts/I18nContext';
import { whatsappLink } from '../lib/contactLine';
import { localeText } from '../lib/localeText';
import { track } from '../lib/activity';

interface FABWhatsAppProps {
  phoneNumber?: string;
  /** What the chat is about, e.g. a tour's name; the greeting mentions it. */
  topic?: string;
}

/**
 * The green button in the corner, on every page.
 *
 * Rendered once, by the app shell, so no page can forget it. It sits above
 * every bar and menu (see `.whatsapp-fab` in globals.css) and is lifted above
 * the pages that keep their own booking bar along the bottom of a phone.
 * The chat opens with a greeting in the guest's language, followed by the
 * same greeting in Spanish.
 */
const FABWhatsApp: React.FC<FABWhatsAppProps> = ({ phoneNumber, topic }) => {
  const { brandSettings } = useBrand();
  const { locale } = useI18n();
  const { pathname } = useLocation();
  if (pathname.startsWith('/admin')) return null;

  const href = whatsappLink(phoneNumber || brandSettings.phoneNumber, locale, brandSettings.brandName, topic);
  if (!href) return null;

  const label = localeText(locale, {
    en: 'Chat with us on WhatsApp',
    es: 'Escríbenos por WhatsApp',
    fr: 'Écrivez-nous sur WhatsApp',
    de: 'Schreiben Sie uns auf WhatsApp',
  });

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => track('whatsapp', { source: 'fab', locale })}
      className="whatsapp-fab grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white no-underline transition-transform duration-200 hover:-translate-y-0.5"
      aria-label={label}
    >
      <span className="whatsapp-fab-ring" aria-hidden="true" />
      <FaWhatsapp className="h-7 w-7" aria-hidden="true" />
      <span className="whatsapp-fab-label">{label}</span>
    </a>
  );
};

export default FABWhatsApp;
