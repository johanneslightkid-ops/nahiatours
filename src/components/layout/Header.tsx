import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FormattedMessage } from 'react-intl';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MdHome, MdTour, MdLocalTaxi, MdEmail, MdLibraryBooks, MdShoppingCart, MdClose, MdMenu, MdTranslate, MdCall, MdAutoAwesome, MdArrowForward, MdPlace } from 'react-icons/md';
import { FaWhatsapp } from 'react-icons/fa';
import AdminNav from './AdminNav';
import CartBadge from '../cart/CartBadge';
import { onNavLinkClick } from '../../lib/navScroll';
import { showsBrandName } from '../../lib/brandDisplay';
import AdminLanguageSelect from '../admin/AdminLanguageSelect';
import LanguageSwitcher, { LANGUAGES } from '../LanguageSwitcher';
import { useBrand } from '../../contexts/BrandContext';
import { useI18n } from '../../contexts/I18nContext';
import { getAdminPassword, clearAdminPassword } from '../../services/authStore';
import { localeText } from '../../lib/localeText';
import { track } from '../../lib/activity';
import { contactLines, contactSlogan, ownerLabel } from '../../lib/contactLine';

/**
 * The top of every page.
 *
 *   1. A thin navy line that never leaves the screen: the company, the person
 *      who answers, and both phone numbers — each one a WhatsApp chat that
 *      opens with a greeting already written in the guest's language.
 *   2. The bar: the logo on the left; the pages, a "book" button, the language
 *      dial and the menu on the right.
 *   3. The menu, sliding in from the right, with every page, every language
 *      by name, and both numbers again, to call or to chat.
 */

interface NavItem {
  to: string;
  id: string;
  fallback: string;
  icon: React.ReactNode;
  match: (path: string) => boolean;
}

const NAV: NavItem[] = [
  { to: '/', id: 'nav.home', fallback: 'Home', icon: <MdHome />, match: (p) => p === '/' },
  { to: '/tours', id: 'nav.tours', fallback: 'Tours', icon: <MdTour />, match: (p) => p.startsWith('/tours') || p.startsWith('/details/tours') },
  { to: '/transport', id: 'nav.transport', fallback: 'Transport', icon: <MdLocalTaxi />, match: (p) => p.startsWith('/transport') || p.startsWith('/details/transport') },
  { to: '/plan', id: 'nav.plan', fallback: 'Plan', icon: <MdAutoAwesome />, match: (p) => p.startsWith('/plan') },
  { to: '/blog', id: 'nav.blog', fallback: 'Blog', icon: <MdLibraryBooks />, match: (p) => p.startsWith('/blog') },
  { to: '/contact', id: 'nav.contact', fallback: 'Contact', icon: <MdEmail />, match: (p) => p.startsWith('/contact') },
];

const DEFAULT_LOGO = '/brand/ni-transport-logo.webp';

export const BrandLogo: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { brandSettings } = useBrand();
  return (
    <img
      src={brandSettings.brandicon || DEFAULT_LOGO}
      alt={brandSettings.brandName}
      className={`block object-contain ${className}`}
      width={192}
      height={128}
      decoding="async"
    />
  );
};

/* ── 1. The contact line ───────────────────────────────────────────────── */

const ContactStrip: React.FC = () => {
  const { brandSettings } = useBrand();
  const { locale } = useI18n();
  const reduced = useReducedMotion();
  const lines = contactLines(brandSettings, locale);
  const owner = brandSettings.contactName?.trim();
  const messages = [brandSettings.brandName, owner ? ownerLabel(locale, owner) : '', contactSlogan(locale)].filter(Boolean);
  const [shown, setShown] = useState(0);

  // On a phone there is room for one of the three at a time, so they take turns.
  useEffect(() => {
    if (reduced || messages.length < 2) return undefined;
    const timer = window.setInterval(() => setShown((value) => (value + 1) % messages.length), 3800);
    return () => window.clearInterval(timer);
  }, [reduced, messages.length]);

  return (
    <div className="contact-strip">
      <div className="section-shell flex h-full items-center justify-between gap-3">
        {/* Wide screens: all three side by side. */}
        <p className="hidden min-w-0 items-center gap-2.5 truncate md:flex">
          <strong className="font-semibold text-white">{brandSettings.brandName}</strong>
          {owner && (
            <>
              <span className="text-white/35" aria-hidden="true">•</span>
              <span>{ownerLabel(locale, owner)}</span>
            </>
          )}
          <span className="text-white/35" aria-hidden="true">•</span>
          <span className="text-mango-light">{contactSlogan(locale)}</span>
        </p>
        {/* Phones: one at a time. */}
        <p className="relative h-4 min-w-0 flex-1 overflow-hidden md:hidden" aria-live="off">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={shown}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className={`absolute inset-0 truncate ${shown === messages.length - 1 ? 'text-mango-light' : 'text-white'}`}
            >
              {messages[shown % messages.length]}
            </motion.span>
          </AnimatePresence>
        </p>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {lines.map((line) => (
            <a
              key={line.display}
              href={line.whatsapp || line.tel}
              target={line.whatsapp ? '_blank' : undefined}
              rel="noreferrer"
              onClick={() => track('whatsapp', { source: 'topbar', locale })}
              className="contact-strip-pill"
              title={`WhatsApp ${line.display}`}
            >
              <FaWhatsapp className="h-3.5 w-3.5 text-[#25D366]" aria-hidden="true" />
              <span className="tabular-nums sm:hidden">{line.short}</span>
              <span className="hidden tabular-nums sm:inline">{line.display}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ── 3. The menu ───────────────────────────────────────────────────────── */

const MenuDrawer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { brandSettings } = useBrand();
  const { locale, setLocale } = useI18n();
  const location = useLocation();
  const lines = contactLines(brandSettings, locale);
  const owner = brandSettings.contactName?.trim();

  useEffect(() => {
    const esc = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    // The drawer carries both WhatsApp numbers itself; the floating button
    // steps aside meanwhile instead of sitting on top of its call buttons.
    document.documentElement.classList.add('menu-open');
    return () => {
      document.removeEventListener('keydown', esc);
      document.body.style.overflow = overflow;
      document.documentElement.classList.remove('menu-open');
    };
  }, [onClose]);

  const t = {
    menu: localeText(locale, { en: 'Menu', es: 'Menú', fr: 'Menu', de: 'Menü' }),
    close: localeText(locale, { en: 'Close the menu', es: 'Cerrar el menú', fr: 'Fermer le menu', de: 'Menü schließen' }),
    language: localeText(locale, { en: 'Language', es: 'Idioma', fr: 'Langue', de: 'Sprache' }),
    bookTour: localeText(locale, { en: 'Book a tour', es: 'Reservar una excursión', fr: 'Réserver une excursion', de: 'Ausflug buchen' }),
    bookRide: localeText(locale, { en: 'Book a transfer', es: 'Reservar un traslado', fr: 'Réserver un transfert', de: 'Transfer buchen' }),
    reach: localeText(locale, { en: 'Talk to us', es: 'Habla con nosotros', fr: 'Parlez-nous', de: 'Sprechen Sie mit uns' }),
    call: localeText(locale, { en: 'Call', es: 'Llamar', fr: 'Appeler', de: 'Anrufen' }),
    area: localeText(locale, { en: 'Punta Cana · Bávaro · all of La Altagracia', es: 'Punta Cana · Bávaro · toda La Altagracia', fr: 'Punta Cana · Bávaro · toute La Altagracia', de: 'Punta Cana · Bávaro · ganz La Altagracia' }),
  };

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[90] bg-abyss/55"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={t.menu}
        className="fixed inset-y-0 right-0 z-[95] flex w-[min(24rem,92vw)] flex-col overflow-y-auto bg-white shadow-ink-xl"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <Link to="/" onClick={(event) => { onNavLinkClick(event, '/', location.pathname); onClose(); }} className="no-underline">
            <BrandLogo className="h-12 w-auto" />
          </Link>
          <button type="button" onClick={onClose} aria-label={t.close} className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-paper-warm">
            <MdClose className="h-5 w-5" />
          </button>
        </div>

        <nav className="px-3 py-3" aria-label={t.menu}>
          {NAV.map((item) => {
            const active = item.match(location.pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                onClick={(event) => { onNavLinkClick(event, item.to, location.pathname); onClose(); }}
                className={`flex items-center gap-3.5 rounded-xl px-3 py-3 text-[1.02rem] font-semibold no-underline transition-colors ${active ? 'bg-paper-warm text-ink' : 'text-ink hover:bg-paper'}`}
              >
                <span className={`grid h-9 w-9 place-items-center rounded-full text-lg ${active ? 'bg-ink text-white' : 'bg-paper-warm text-ink-soft'}`}>{item.icon}</span>
                <span className="flex-1"><FormattedMessage id={item.id} defaultMessage={item.fallback} /></span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-mango" aria-hidden="true" />}
              </Link>
            );
          })}
          <Link
            to="/cart"
            onClick={(event) => { onNavLinkClick(event, '/cart', location.pathname); onClose(); }}
            className="flex items-center gap-3.5 rounded-xl px-3 py-3 text-[1.02rem] font-semibold text-ink no-underline hover:bg-paper"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-paper-warm text-lg text-ink-soft"><MdShoppingCart /></span>
            <span className="flex-1"><FormattedMessage id="nav.cart" defaultMessage="Cart" /></span>
            <CartBadge />
          </Link>
        </nav>

        <div className="grid grid-cols-2 gap-2 px-5">
          <Link to="/tours" onClick={onClose} className="tropical-button justify-center !px-3 text-center text-sm">{t.bookTour}</Link>
          <Link to="/transport" onClick={onClose} className="tropical-button-outline justify-center !px-3 text-center text-sm">{t.bookRide}</Link>
        </div>

        <section className="mx-5 mt-6 border-t border-ink/10 pt-5" aria-label={t.language}>
          <h2 className="mb-3 flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-[0.18em] text-ink-light">
            <MdTranslate className="h-4 w-4" aria-hidden="true" /> {t.language}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGES.map((language) => (
              <button
                key={language.code}
                type="button"
                aria-pressed={locale === language.code}
                onClick={() => setLocale(language.code)}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${locale === language.code ? 'border-ink bg-ink text-white' : 'border-ink/15 text-ink hover:bg-paper'}`}
              >
                <span className={`grid h-7 w-7 place-items-center rounded-full text-[0.65rem] font-extrabold ${locale === language.code ? 'bg-mango text-ink' : 'bg-paper-warm'}`}>{language.short}</span>
                <span className="font-semibold">{language.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="mx-5 mb-6 mt-6 rounded-2xl bg-abyss p-5 text-white" aria-label={t.reach}>
          <p className="eyebrow text-mango-light">{contactSlogan(locale)}</p>
          <p className="mt-1 font-display text-2xl text-white">{t.reach}{owner ? ` · ${owner}` : ''}</p>
          <ul className="mt-4 space-y-2.5">
            {lines.map((line) => (
              <li key={line.display} className="flex items-center gap-2">
                <a
                  href={line.whatsapp || line.tel}
                  target={line.whatsapp ? '_blank' : undefined}
                  rel="noreferrer"
                  onClick={() => track('whatsapp', { source: 'menu', locale })}
                  className="flex flex-1 items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2.5 font-semibold text-white no-underline transition-colors hover:bg-white/15"
                >
                  <FaWhatsapp className="h-5 w-5 text-[#25D366]" aria-hidden="true" />
                  <span className="tabular-nums">{line.display}</span>
                </a>
                <a href={line.tel} aria-label={`${t.call} ${line.display}`} className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/15">
                  <MdCall className="h-5 w-5" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 text-xs text-white/70">
            <MdPlace className="h-4 w-4" aria-hidden="true" /> {t.area}
          </p>
        </section>
      </motion.aside>
    </>
  );
};

/* ── 2. The bar ────────────────────────────────────────────────────────── */

const Header: React.FC = () => {
  const { brandSettings } = useBrand();
  const { locale } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(!!getAdminPassword());

  useEffect(() => {
    const handleAuthChange = () => setIsAuthenticated(!!getAdminPassword());
    window.addEventListener('authChange', handleAuthChange);
    return () => window.removeEventListener('authChange', handleAuthChange);
  }, []);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const isAdminRoute = location.pathname.startsWith('/admin') && isAuthenticated;

  // The back office keeps a plain working bar: it is a tool, not a shop window.
  if (isAdminRoute) {
    return (
      <header className="sticky top-0 z-50 border-b border-ink/15 bg-white">
        <nav className="flex items-center gap-2 py-1.5 pl-2 pr-2">
          <Link to="/" aria-label={brandSettings.brandName} title={brandSettings.brandName} className="shrink-0 no-underline">
            <BrandLogo className="h-9 w-auto" />
          </Link>
          <AdminNav
            onLogout={() => {
              clearAdminPassword();
              navigate('/');
            }}
            trailing={<AdminLanguageSelect />}
          />
        </nav>
      </header>
    );
  }

  const menuLabel = localeText(locale, { en: 'Menu', es: 'Menú', fr: 'Menu', de: 'Menü' });
  const bookLabel = localeText(locale, { en: 'Book now', es: 'Reservar', fr: 'Réserver', de: 'Jetzt buchen' });
  const showName = showsBrandName(brandSettings);
  const [namePrimary, ...nameRest] = brandSettings.brandName.split(/\s+(?=Punta Cana|Transport\b)/);

  return (
    <>
      <header className="site-header">
        <ContactStrip />
        <div className="site-header-bar">
          <div className="section-shell flex h-[3.75rem] items-center justify-between gap-3 lg:h-[4.75rem]">
            <Link
              to="/"
              onClick={(event) => onNavLinkClick(event, '/', location.pathname)}
              className="flex min-w-0 items-center gap-3 no-underline"
              aria-label={brandSettings.brandName}
            >
              <BrandLogo className="h-11 w-auto shrink-0 lg:h-[3.75rem]" />
              {showName && (
                <span className="hidden min-w-0 flex-col leading-none sm:flex">
                  <span className="truncate font-display text-[1.35rem] font-semibold text-ink lg:text-[1.55rem]">{namePrimary}</span>
                  {nameRest.length > 0 && (
                    <span className="mt-1 truncate text-[0.62rem] font-bold uppercase tracking-[0.22em] text-mango-dark">{nameRest.join(' ')}</span>
                  )}
                </span>
              )}
            </Link>

            <div className="flex items-center gap-2 sm:gap-3 xl:gap-5">
              <nav className="hidden items-center gap-5 lg:flex xl:gap-6" aria-label="Main">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={item.match(location.pathname) ? 'page' : undefined}
                    onClick={(event) => onNavLinkClick(event, item.to, location.pathname)}
                    className="nav-link"
                  >
                    <FormattedMessage id={item.id} defaultMessage={item.fallback} />
                  </Link>
                ))}
              </nav>

              <Link
                to="/cart"
                aria-label={localeText(locale, { en: 'Cart', es: 'Carrito', fr: 'Panier', de: 'Warenkorb' })}
                onClick={(event) => onNavLinkClick(event, '/cart', location.pathname)}
                className="relative hidden h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-paper-warm sm:grid"
              >
                <MdShoppingCart className="h-5 w-5" />
                <CartBadge className="absolute -right-0.5 -top-0.5" />
              </Link>

              <Link to="/tours" className="tropical-button !min-h-0 !px-3.5 !py-2 text-[0.8rem] sm:!px-5 sm:!py-2.5 sm:text-sm">
                {bookLabel}
                <MdArrowForward className="hidden h-4 w-4 sm:block" aria-hidden="true" />
              </Link>

              <LanguageSwitcher />

              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-expanded={menuOpen}
                aria-label={menuLabel}
                className="flex h-11 items-center gap-2 rounded-full border border-ink/20 bg-white pl-3 pr-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-paper"
              >
                <MdMenu className="h-5 w-5" aria-hidden="true" />
                <span className="hidden sm:inline">{menuLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>{menuOpen && <MenuDrawer onClose={() => setMenuOpen(false)} />}</AnimatePresence>
    </>
  );
};

export default Header;
