import React, { useState, useEffect } from 'react';
import { FormattedMessage } from 'react-intl';
import { Link } from 'react-router-dom';
import { MdAdminPanelSettings, MdCall, MdPlace, MdArrowForward, MdTranslate } from 'react-icons/md';
import { FaInstagram, FaTiktok, FaFacebook, FaYoutube, FaTwitter, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { useBrand } from '../../contexts/BrandContext';
import { useI18n } from '../../contexts/I18nContext';
import { localeText } from '../../lib/localeText';
import { getSocialMediaData, SocialMediaAccount } from '../../services/socialMediaService';
import { contactLines, contactSlogan } from '../../lib/contactLine';
import { LANGUAGES } from '../LanguageSwitcher';
import { BrandLogo } from './Header';

const platformIcons: Record<string, React.ReactNode> = {
  instagram: <FaInstagram className="h-5 w-5" />,
  tiktok: <FaTiktok className="h-5 w-5" />,
  facebook: <FaFacebook className="h-5 w-5" />,
  youtube: <FaYoutube className="h-5 w-5" />,
  twitter: <FaTwitter className="h-5 w-5" />,
  linkedin: <FaLinkedin className="h-5 w-5" />,
};

/**
 * The foot of every page: a last invitation to book, both numbers to call
 * or chat, the pages, the languages, and the company's own name.
 */
const Footer = () => {
  const { brandSettings } = useBrand();
  const { locale, setLocale } = useI18n();
  const say = (texts: { en: string; es: string; de: string; fr: string }) => localeText(locale, texts);
  const [socialAccounts, setSocialAccounts] = useState<SocialMediaAccount[]>([]);
  const lines = contactLines(brandSettings, locale);
  const owner = brandSettings.contactName?.trim();

  useEffect(() => {
    getSocialMediaData()
      .then((data) => setSocialAccounts(data.accounts.filter((account: SocialMediaAccount) => account.enabled)))
      .catch(() => setSocialAccounts([]));
  }, []);

  const linkClass = 'text-white/75 no-underline transition-colors hover:text-mango-light';

  return (
    <footer className="relative mt-auto bg-abyss text-white">
      {/* One more way in, for whoever reached the bottom. */}
      <div className="border-b border-white/10">
        <div className="section-shell flex flex-col items-start justify-between gap-6 py-10 md:flex-row md:items-center">
          <div>
            <p className="eyebrow text-mango-light">{contactSlogan(locale)}</p>
            <p className="mt-2 font-display text-3xl text-white sm:text-4xl">
              {say({ en: 'Where shall we take you?', es: '¿A dónde te llevamos?', de: 'Wohin dürfen wir Sie bringen?', fr: 'Où vous emmenons-nous ?' })}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/tours" className="tropical-button justify-center">
              {say({ en: 'Book a tour', es: 'Reservar excursión', de: 'Ausflug buchen', fr: 'Réserver une excursion' })} <MdArrowForward className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link to="/transport" className="tropical-button-outline on-dark justify-center">
              {say({ en: 'Book a transfer', es: 'Reservar traslado', de: 'Transfer buchen', fr: 'Réserver un transfert' })}
            </Link>
          </div>
        </div>
      </div>

      <div className="section-shell grid grid-cols-1 gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <div className="inline-block rounded-xl bg-white p-2">
            <BrandLogo className="h-16 w-auto" />
          </div>
          <h3 className="mt-4 font-display text-2xl text-white">{brandSettings.brandName}</h3>
          <p className="mt-1 text-sm italic text-mango-light">Tu transporte, nuestra prioridad.</p>
          <p className="mt-3 max-w-sm text-sm leading-6 text-white/70">
            <FormattedMessage id="footer.description" />
          </p>
          {socialAccounts.length > 0 && (
            <div className="mt-5 flex gap-2.5">
              {socialAccounts.map((account) => (
                <a
                  key={account.platform}
                  href={account.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={account.platform}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white transition-colors hover:border-mango hover:text-mango-light"
                >
                  {platformIcons[account.platform] ?? account.platform.slice(0, 2)}
                </a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4 className="eyebrow mb-4 text-mango-light">{say({ en: 'Talk to us', es: 'Habla con nosotros', de: 'Kontakt', fr: 'Contact' })}</h4>
          {owner && <p className="mb-3 font-display text-xl text-white">{owner}</p>}
          <ul className="space-y-3">
            {lines.map((line) => (
              <li key={line.display} className="space-y-1">
                <a href={line.whatsapp || line.tel} target={line.whatsapp ? '_blank' : undefined} rel="noreferrer" className="flex items-center gap-2 font-semibold text-white no-underline hover:text-mango-light">
                  <FaWhatsapp className="h-4 w-4 text-[#25D366]" aria-hidden="true" />
                  <span className="tabular-nums">{line.display}</span>
                </a>
                <a href={line.tel} className={`flex items-center gap-2 text-sm ${linkClass}`}>
                  <MdCall className="h-4 w-4" aria-hidden="true" /> {say({ en: 'Call', es: 'Llamar', de: 'Anrufen', fr: 'Appeler' })}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-2 text-sm text-white/60">
            <MdPlace className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Punta Cana · Bávaro, La Altagracia, {say({ en: 'Dominican Republic', es: 'República Dominicana', de: 'Dominikanische Republik', fr: 'République dominicaine' })}
          </p>
        </div>

        <div>
          <h4 className="eyebrow mb-4 text-mango-light"><FormattedMessage id="footer.quickLinks" /></h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/" className={linkClass}><FormattedMessage id="footer.home" /></Link></li>
            <li><Link to="/tours" className={linkClass}><FormattedMessage id="footer.tours" /></Link></li>
            <li><Link to="/transport" className={linkClass}><FormattedMessage id="footer.transport" defaultMessage="Transport" /></Link></li>
            <li><Link to="/plan" className={linkClass}><FormattedMessage id="nav.plan" defaultMessage="Plan my day" /></Link></li>
            <li><Link to="/blog" className={linkClass}><FormattedMessage id="nav.blog" defaultMessage="Blog" /></Link></li>
            <li><Link to="/cart" className={linkClass}><FormattedMessage id="nav.cart" defaultMessage="Cart" /></Link></li>
            <li><Link to="/contact" className={linkClass}><FormattedMessage id="footer.contact" /></Link></li>
            <li>
              <Link to="/admin" className={`inline-flex items-center gap-1 ${linkClass}`}>
                <MdAdminPanelSettings /> <FormattedMessage id="footer.admin" />
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="eyebrow mb-4 flex items-center gap-2 text-mango-light">
            <MdTranslate className="h-4 w-4" aria-hidden="true" /> {say({ en: 'Language', es: 'Idioma', de: 'Sprache', fr: 'Langue' })}
          </h4>
          <ul className="space-y-2 text-sm">
            {LANGUAGES.map((language) => (
              <li key={language.code}>
                <button
                  type="button"
                  onClick={() => setLocale(language.code)}
                  aria-pressed={locale === language.code}
                  className={`inline-flex items-center gap-2 ${locale === language.code ? 'font-bold text-mango-light' : 'text-white/75 hover:text-white'}`}
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full border border-white/25 text-[0.6rem] font-extrabold">{language.short}</span>
                  {language.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="section-shell py-6 text-center text-xs text-white/50">
          <FormattedMessage id="footer.copyright" values={{ year: new Date().getFullYear() }} />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
