import { generateWhatsAppMessage } from '../utils/whatsapp';
import { brandPhoneNumbers } from '../services/brandService';

/**
 * How a guest reaches a person: the phone numbers the company answers, each
 * one a WhatsApp chat that opens with a greeting already written.
 *
 * The greeting is in the guest's language and, when that is not Spanish, the
 * same text follows in Spanish — whoever picks up the phone in Punta Cana
 * reads it at a glance, whatever the guest speaks.
 */

type Lang = 'en' | 'es' | 'fr' | 'de';

const pick = (locale: string): Lang => {
  const lang = locale.slice(0, 2).toLowerCase();
  return lang === 'es' || lang === 'fr' || lang === 'de' ? lang : 'en';
};

const GREETING: Record<Lang, (brand: string, topic?: string) => string> = {
  en: (brand, topic) =>
    topic
      ? `Hello ${brand}! I'm writing from your website about "${topic}". Could you help me with availability and the price?`
      : `Hello ${brand}! I'm writing from your website. I'd like some information about a tour or a transfer.`,
  es: (brand, topic) =>
    topic
      ? `¡Hola ${brand}! Les escribo desde su página web por "${topic}". ¿Me ayudan con la disponibilidad y el precio?`
      : `¡Hola ${brand}! Les escribo desde su página web. Quisiera información sobre una excursión o un traslado.`,
  fr: (brand, topic) =>
    topic
      ? `Bonjour ${brand} ! Je vous écris depuis votre site au sujet de « ${topic} ». Pourriez-vous m'indiquer les disponibilités et le prix ?`
      : `Bonjour ${brand} ! Je vous écris depuis votre site. J'aimerais des informations sur une excursion ou un transfert.`,
  de: (brand, topic) =>
    topic
      ? `Hallo ${brand}! Ich schreibe Ihnen über Ihre Webseite wegen „${topic}“. Können Sie mir Verfügbarkeit und Preis nennen?`
      : `Hallo ${brand}! Ich schreibe Ihnen über Ihre Webseite und hätte gern Informationen zu einem Ausflug oder Transfer.`,
};

/** The greeting in the guest's language, with the Spanish one below it unless it already is Spanish. */
export const whatsappGreeting = (locale: string, brand: string, topic?: string): string => {
  const lang = pick(locale);
  const own = GREETING[lang](brand, topic);
  if (lang === 'es') return own;
  return `${own}\n\n— ES —\n${GREETING.es(brand, topic)}`;
};

/** A wa.me link for one number, opening with the greeting. Empty when the number is not usable. */
export const whatsappLink = (phone: string, locale: string, brand: string, topic?: string): string =>
  generateWhatsAppMessage(phone, whatsappGreeting(locale, brand, topic));

export interface ContactLine {
  /** As the company writes it, e.g. "+1 (809) 229 1225". */
  display: string;
  /** Short local form for tight spaces, e.g. "809-229-1225". */
  short: string;
  tel: string;
  whatsapp: string;
}

const shortForm = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  const local = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  return local.length === 10 ? `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}` : phone;
};

/** Every number the company answers, primary first, each with its call and chat links. */
export const contactLines = (
  settings: { phoneNumber: string; secondaryPhoneNumber?: string; brandName: string },
  locale: string,
  topic?: string
): ContactLine[] =>
  brandPhoneNumbers(settings).map((phone) => ({
    display: phone,
    short: shortForm(phone),
    tel: `tel:${phone.replace(/[^\d+]/g, '')}`,
    whatsapp: whatsappLink(phone, locale, settings.brandName, topic),
  }));

/** The slogan printed beside the numbers. */
export const contactSlogan = (locale: string): string =>
  ({
    en: 'Contact us any time',
    es: 'Contáctanos a cualquier hora',
    fr: 'Contactez-nous à toute heure',
    de: 'Rund um die Uhr erreichbar',
  })[pick(locale)];

/** How the owner is introduced next to the numbers. */
export const ownerLabel = (locale: string, name: string): string =>
  ({
    en: `Your host: ${name}`,
    es: `Te atiende: ${name}`,
    fr: `Votre hôte : ${name}`,
    de: `Ihr Gastgeber: ${name}`,
  })[pick(locale)];
