import React, { useEffect, useRef, useState } from 'react';
import { MdTranslate, MdCheck } from 'react-icons/md';
import { useI18n, type Locale } from '../contexts/I18nContext';

/**
 * The language dial.
 *
 * Four languages sit around a translation mark, one at each point of the
 * compass, so the control says "language" before anyone reads a letter of it.
 * Each code switches straight away; the mark in the middle opens the same
 * four as a list with their full names, for anyone who would rather read
 * "Deutsch" than guess at "DE" — and for a thumb on a phone, which finds a
 * full row easier to hit than a small letter on a dial.
 */

export const LANGUAGES: Array<{ code: Locale; short: string; name: string; hello: string; pos: 'n' | 'e' | 's' | 'w' }> = [
  { code: 'en', short: 'EN', name: 'English', hello: 'Hello', pos: 'n' },
  { code: 'de', short: 'DE', name: 'Deutsch', hello: 'Hallo', pos: 'e' },
  { code: 'es', short: 'ES', name: 'Español', hello: 'Hola', pos: 's' },
  { code: 'fr', short: 'FR', name: 'Français', hello: 'Bonjour', pos: 'w' },
];

const LABEL: Record<Locale, string> = {
  en: 'Language',
  es: 'Idioma',
  fr: 'Langue',
  de: 'Sprache',
};

interface LanguageSwitcherProps {
  size?: 'md' | 'lg';
  className?: string;
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ size = 'md', className = '' }) => {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const away = (event: Event) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const esc = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const choose = (code: Locale) => {
    setLocale(code);
    setOpen(false);
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <div className={`lang-dial ${size === 'lg' ? 'lang-dial-lg' : ''}`} role="group" aria-label={LABEL[locale]}>
        {LANGUAGES.map((language) => (
          <button
            key={language.code}
            type="button"
            title={language.name}
            aria-label={language.name}
            aria-pressed={locale === language.code}
            onClick={() => choose(language.code)}
            className={`lang-dial-code lang-dial-${language.pos}`}
          >
            {language.short}
          </button>
        ))}
        <button
          type="button"
          className="lang-dial-center"
          aria-label={LABEL[locale]}
          aria-expanded={open}
          aria-haspopup="listbox"
          title={LABEL[locale]}
          onClick={() => setOpen((value) => !value)}
        >
          <MdTranslate className={size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5'} aria-hidden="true" />
        </button>
      </div>

      {open && (
        <ul
          role="listbox"
          aria-label={LABEL[locale]}
          className="absolute right-0 top-full z-[80] mt-2 w-52 overflow-hidden rounded-xl border border-ink/15 bg-white py-1 shadow-ink-lg"
        >
          <li className="flex items-center gap-2 px-4 pb-1.5 pt-2 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-ink-light">
            <MdTranslate className="h-3.5 w-3.5" aria-hidden="true" /> {LABEL[locale]}
          </li>
          {LANGUAGES.map((language) => (
            <li key={language.code} role="option" aria-selected={locale === language.code}>
              <button
                type="button"
                onClick={() => choose(language.code)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink transition-colors hover:bg-paper-warm"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-paper-warm text-[0.65rem] font-extrabold">{language.short}</span>
                <span className="flex-1 font-semibold">{language.name}</span>
                {locale === language.code && <MdCheck className="h-4 w-4 text-jungle" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageSwitcher;
