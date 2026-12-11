import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { FormattedMessage } from 'react-intl';
import { FaBriefcase, FaCamera, FaFeatherAlt, FaMicrophone, FaStar } from 'react-icons/fa';
import { getPublishedTestimonials, TestimonialRecord } from '../services/testimonialService';
import { reviewCopy } from './review/reviewCopy';

/**
 * The guest reviews on the home page, and the way in to leaving one.
 *
 * Leaving a review used to be a bare form: name, email, a box to type in.
 * It is a short guided wizard now (review/GuestReviewWizard.tsx) — talk instead
 * of typing, a selfie for the card, and an AI-tidied review in the style the
 * guest picks. The wizard is loaded only when someone opens it, so the home
 * page pays nothing for it.
 */
const GuestReviewWizard = lazy(() => import('./review/GuestReviewWizard'));

interface TestimonialDisplayProps {
  locale: string;
}

const SUBTITLE: Record<string, string> = {
  en: 'Join travellers who came home with brighter stories from the Caribbean',
  es: 'Únete a los viajeros que volvieron a casa con historias más brillantes del Caribe',
  fr: 'Rejoignez les voyageurs rentrés avec des souvenirs plus lumineux des Caraïbes',
  de: 'Wie die Reisenden, die mit leuchtenderen Geschichten aus der Karibik heimkamen',
};

const formatDate = (value: string, locale: string) => {
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(locale, { year: 'numeric', month: 'long' });
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

const TestimonialDisplay: React.FC<TestimonialDisplayProps> = ({ locale }) => {
  const t = reviewCopy(locale);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    setTestimonials(await getPublishedTestimonials());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // A link to /#review (from a follow-up message, a QR code at the pickup
  // point) opens the wizard straight away.
  // The same link followed from this very page (the rating tile under the
  // hero) changes only the hash, so listen for that too, and for a direct
  // `open-review` event from anything that wants the wizard.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const check = () => {
      if (/^#(review|leave-review|reseña)$/i.test(decodeURIComponent(window.location.hash))) setOpen(true);
    };
    const openNow = () => setOpen(true);
    check();
    window.addEventListener('hashchange', check);
    window.addEventListener('open-review', openNow);
    return () => {
      window.removeEventListener('hashchange', check);
      window.removeEventListener('open-review', openNow);
    };
  }, []);

  return (
    <section id="reviews" className="home-section bay-section px-4 py-20 md:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-ink mb-4">
            <FormattedMessage id="testimonials.title" />
          </h2>
          <p className="text-lg text-ink-soft">{SUBTITLE[locale] ?? SUBTITLE.en}</p>
        </div>

        {/* The way in: one big button, and what it will ask of them. */}
        <div className="mx-auto mb-16 max-w-3xl rounded-[32px] border border-ink/15 bg-paper p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={t.open}
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-jungle text-paper transition-transform hover:bg-jungle-dark active:scale-95"
            >
              <FaMicrophone className="h-9 w-9" />
            </button>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-2xl font-extrabold text-ink">{t.ctaTitle}</h3>
              <p className="mt-2 text-ink-soft">{t.ctaText}</p>
              <ul className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                {t.ctaPoints.map((point, index) => {
                  const Icon = [FaMicrophone, FaFeatherAlt, FaCamera][index] ?? FaBriefcase;
                  return (
                    <li key={point} className="inline-flex items-center gap-1.5 rounded-full bg-lagoon/10 px-3 py-1 text-xs font-bold text-ink-soft">
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {point}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-lg font-bold text-paper transition-transform hover:bg-ink-soft active:scale-95"
          >
            {t.open}
          </button>
        </div>

        {testimonials.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((testimonial) => (
              <figure
                key={testimonial.id}
                className="group flex flex-col rounded-[28px] border border-ink/15 bg-paper p-7 shadow-ink-sm transition-transform hover:-translate-y-2"
              >
                <div className="flex gap-1 mb-4" aria-label={`${testimonial.rating}/5`}>
                  {[...Array(5)].map((_, idx) => (
                    <FaStar
                      key={idx}
                      className={`text-lg ${idx < testimonial.rating ? 'text-mango' : 'text-ink/25'}`}
                    />
                  ))}
                </div>

                <blockquote className="mb-5 flex-1 whitespace-pre-line text-ink-soft leading-relaxed italic">
                  “{testimonial.review}”
                </blockquote>

                <figcaption className="flex items-center gap-3 border-t-2 border-ink/20 pt-4">
                  {testimonial.profileImage ? (
                    <img
                      src={testimonial.profileImage}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={56}
                      height={56}
                      className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-mango/60"
                    />
                  ) : (
                    <span
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-lagoon/15 font-display text-lg font-extrabold text-ink-soft"
                      aria-hidden="true"
                    >
                      {initials(testimonial.name)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-bold text-ink">{testimonial.name}</p>
                    <p className="truncate text-sm text-ink-light">
                      {[testimonial.tourTitle, formatDate(testimonial.createdAt, locale)].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-mango-light">
            <p className="text-ink-light text-lg">
              <FormattedMessage id="testimonials.noTestimonials" />
            </p>
          </div>
        )}
      </div>

      {open && (
        <Suspense fallback={null}>
          <GuestReviewWizard
            locale={locale}
            onClose={() => setOpen(false)}
            onSubmitted={(pending) => {
              if (!pending) void load();
            }}
          />
        </Suspense>
      )}
    </section>
  );
};

export default TestimonialDisplay;
