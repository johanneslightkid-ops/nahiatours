import React, { useState, useEffect } from 'react';
import { localeText } from '../lib/localeText';
import { FormattedMessage } from 'react-intl';
import Hero from '../components/Hero';
import StorySection from '../components/StorySection';
import AdventureCard from '../components/AdventureCard';
import TestimonialDisplay from '../components/TestimonialDisplay';
import SocialMediaVideos from '../components/SocialMediaVideos';
import { useBrand } from '../contexts/BrandContext';
import { getContentLocale, useI18n } from '../contexts/I18nContext';
import { generateBlogListStructuredData } from '../utils/seoHelpers';
import { getIntroStoryPreferred, StoryData } from '../services/introStoryService';
import { useBlog } from '../contexts/BlogContext';
import QuickFacts from '../components/home/QuickFacts';
import PathwaysSection from '../components/home/PathwaysSection';
import FeaturedTours from '../components/home/FeaturedTours';
import TransferTeaser from '../components/home/TransferTeaser';
import { whatsappLink } from '../lib/contactLine';
import { Reveal } from '../components/nature/Nature';
import { Link } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { MdArrowForward, MdVerifiedUser, MdExplore, MdAirportShuttle } from 'react-icons/md';

const Home: React.FC = () => {
  const { brandSettings } = useBrand();
  const { locale } = useI18n();
  const { blogArticles } = useBlog();
  const contentLocale = getContentLocale(locale);
  const [storyData, setStoryData] = useState<StoryData | null>(null);
  const seoArticles = blogArticles[contentLocale] ?? [];
  const hiddenBlogStyle = {
    position: 'absolute' as const,
    left: '-9999px',
    top: 'auto',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
  };

  useEffect(() => {
    let isCurrent = true;

    getIntroStoryPreferred(contentLocale).then((data) => {
      if (isCurrent) {
        setStoryData(data);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [contentLocale]);

  useEffect(() => {
    if (seoArticles.length === 0) {
      return;
    }

    generateBlogListStructuredData(
      localeText(locale, { en: 'Blog', es: 'Blog de Tours', de: 'Reiseblog', fr: 'Blog voyage' }),
      localeText(locale, {
        en: 'Punta Cana travel blog entries for SEO and search engines.',
        es: 'Entradas del blog de viajes en Punta Cana para SEO y motores de búsqueda.',
        de: 'Beiträge aus dem Reiseblog über Punta Cana.',
        fr: 'Articles du blog voyage sur Punta Cana.',
      }),
      seoArticles
    );

    return () => {
      document.querySelectorAll('script[type="application/ld+json"]').forEach((script) => {
        if (script.textContent?.includes('Blog')) {
          script.remove();
        }
      });
    };
  }, [locale, seoArticles]);

  const chat = whatsappLink(brandSettings.phoneNumber, locale, brandSettings.brandName);
  const t = {
    ctaEyebrow: localeText(locale, { en: 'Ready when you are', es: 'Listos cuando tú digas', de: 'Bereit, wenn Sie es sind', fr: 'Prêts quand vous l’êtes' }),
    ctaTitle: localeText(locale, {
      en: 'One message, and your day is planned.',
      es: 'Un mensaje y tu día queda resuelto.',
      de: 'Eine Nachricht, und Ihr Tag ist geplant.',
      fr: 'Un message, et votre journée est organisée.',
    }),
    ctaText: localeText(locale, {
      en: 'Tell us where you are staying and what you feel like. We will answer with a time, a price and a driver.',
      es: 'Dinos dónde te hospedas y qué te provoca. Te respondemos con hora, precio y chofer.',
      de: 'Sagen Sie uns, wo Sie wohnen und worauf Sie Lust haben. Wir antworten mit Uhrzeit, Preis und Fahrer.',
      fr: 'Dites-nous où vous logez et ce qui vous ferait plaisir. Nous répondons avec une heure, un prix et un chauffeur.',
    }),
    bookTour: localeText(locale, { en: 'Book a tour', es: 'Reservar excursión', de: 'Ausflug buchen', fr: 'Réserver une excursion' }),
    bookRide: localeText(locale, { en: 'Book a transfer', es: 'Reservar traslado', de: 'Transfer buchen', fr: 'Réserver un transfert' }),
    more: localeText(locale, { en: 'Learn more', es: 'Saber más', de: 'Mehr erfahren', fr: 'En savoir plus' }),
  };

  return (
    <div id="top" className="relative">
      {/* The welcome, written for each language */}
      <Hero />

      {/* Four facts, each a door: the tours, a review, a chat, a pick-up */}
      <div id="highlights">
        <QuickFacts />
      </div>

      {/* Straight after the welcome: Saona, the cities, buggies, Catalina — and the rest */}
      <FeaturedTours />

      {/* Transfers: the rate per kilometre, in one breath */}
      <TransferTeaser />

      {seoArticles.length > 0 && (
        <section aria-hidden="true" style={hiddenBlogStyle}>
          <h2>{locale === 'es' ? 'Blog' : 'Blog'}</h2>
          {seoArticles.map((article) => (
            <article key={article.id}>
              <h3>{article.title}</h3>
              <p>{article.post.slice(0, 180)}</p>
            </article>
          ))}
        </section>
      )}

      {/* Story Narrative Sections */}
      <div className="space-y-0 min-h-[50vh]">
        {!storyData ? (
          <section className="home-section shore-section py-24">
            <div className="section-shell grid gap-10 md:grid-cols-2 md:items-center">
              <div className="animate-pulse space-y-4">
                <div className="h-4 w-32 rounded-full bg-ink/10" />
                <div className="h-10 w-3/4 rounded-2xl bg-ink/10" />
                <div className="h-24 w-full rounded-3xl border-2 border-ink/15 bg-paper-warm" />
                <div className="h-4 w-2/3 rounded-full bg-ink/10" />
              </div>
              <div className="h-64 w-full animate-pulse rounded-[28px_16px_30px_18px] border-2 border-ink/15 bg-paper-warm md:h-80" />
            </div>
          </section>
        ) : (
          storyData.sections.map((section, index) => {
            if (section.id === 'adventure_preview') {
              // Adventure preview section with cards
              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="home-section relative overflow-hidden bg-white px-4 py-20 sm:py-24 md:px-8"
                >

                  <div className="relative z-10 max-w-6xl mx-auto">
                    {/* Header */}
                    <Reveal className="mx-auto mb-12 max-w-3xl text-center sm:mb-16">
                      <h2 className="mb-4 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
                        {section.title}
                      </h2>
                      <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-ink-soft">
                        {section.description}
                      </p>
                    </Reveal>

                    {/* Adventure cards grid */}
                    {section.adventures && (
                      <div className="grid gap-7 md:grid-cols-3 lg:gap-8">
                        {section.adventures.map((adventure, i) => (
                          <Reveal key={adventure.id} delay={i * 0.12} className="h-full">
                            <AdventureCard adventure={adventure} index={i} />
                          </Reveal>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              );
            }

            // Regular story sections
            return (
              <StorySection
                key={section.id}
                id={section.id}
                title={section.title}
                emoji={section.emoji}
                timeframe={section.timeframe}
                description={section.description}
                narrative={section.narrative || ''}
                imageUrl={section.imageUrl}
                vimeoUrl={section.vimeoUrl}
                mood={section.mood || ''}
                isAlternate={index % 2 === 1}
                themeName={['shore-section', 'lagoon-section', 'cove-section', 'bay-section'][index % 4]}
              />
            );
          })
        )}
      </div>

      {/* Booking, once more, for whoever scrolled this far */}
      <section id="perfect-day" className="relative overflow-hidden bg-abyss px-4 py-20 text-white sm:py-24 md:px-8">
        <img src="/imgs/tours/tour_saona_extra_detail_1.jpg" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-30" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-r from-abyss via-abyss/85 to-abyss/40" aria-hidden="true" />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <p className="eyebrow text-mango-light">{t.ctaEyebrow}</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-white sm:text-5xl md:text-6xl">
            {storyData?.storyTitle || t.ctaTitle}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-white/80">{storyData?.storyTagline || t.ctaText}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            {storyData?.callToActions && storyData.callToActions.length > 0 ? (
              storyData.callToActions.map((cta, i) =>
                cta.target?.startsWith('http') ? (
                  <a key={`${cta.text}-${i}`} href={cta.target} target="_blank" rel="noreferrer" className={i === 0 ? 'tropical-button justify-center' : 'tropical-button-outline on-dark justify-center'}>
                    {cta.text}
                  </a>
                ) : (
                  <Link key={`${cta.text}-${i}`} to={cta.target || '/tours'} className={i === 0 ? 'tropical-button justify-center' : 'tropical-button-outline on-dark justify-center'}>
                    {cta.text}
                  </Link>
                )
              )
            ) : (
              <>
                <Link to="/tours" className="tropical-button justify-center">
                  {t.bookTour} <MdArrowForward className="h-5 w-5" aria-hidden="true" />
                </Link>
                <Link to="/transport" className="tropical-button-outline on-dark justify-center">
                  {t.bookRide}
                </Link>
              </>
            )}
            {chat && (
              <a href={chat} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 font-bold text-white no-underline">
                <FaWhatsapp className="h-5 w-5" aria-hidden="true" /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <TestimonialDisplay locale={locale} />

      {/* Why us */}
      <section className="bg-paper px-4 py-20 sm:py-24 md:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="eyebrow text-mango-dark">{brandSettings.brandName}</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              <FormattedMessage id="features.title" />
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: <MdVerifiedUser className="h-6 w-6" />, title: 'features.safety.title', text: 'features.safety.description', to: '/contact' },
              { icon: <MdExplore className="h-6 w-6" />, title: 'features.experiences.title', text: 'features.experiences.description', to: '/tours' },
              { icon: <MdAirportShuttle className="h-6 w-6" />, title: 'features.transportation.title', text: 'features.transportation.description', to: '/transport' },
            ].map((feature) => (
              <Link key={feature.title} to={feature.to} className="group rounded-2xl border border-ink/10 bg-white p-8 no-underline shadow-ink-sm transition-transform duration-300 hover:-translate-y-1">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-mango-light">{feature.icon}</span>
                <h3 className="mt-5 font-display text-2xl font-semibold text-ink">
                  <FormattedMessage id={feature.title} />
                </h3>
                <p className="mt-2 text-ink-soft">
                  <FormattedMessage id={feature.text} />
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sky-dark">
                  {t.more} <MdArrowForward className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Closing: catalogue mode vs. the guided planner */}
      <PathwaysSection />

      {/* Social Media Videos Section - Only shows if videos exist */}
      <SocialMediaVideos />

      {/* SEO: Hidden blog articles for search engine indexing */}
      <div className="hidden h-0 w-0 overflow-hidden">
        {blogArticles[contentLocale]?.map((article) => (
          <article key={article.id} data-article-id={article.slug}>
            <h3>{article.title}</h3>
            {article.tour && <p>Related tour: {article.tour}</p>}
            {article.date && <time dateTime={article.date}>{article.date}</time>}
            <p>{article.post}</p>
          </article>
        ))}
      </div>
    </div>
  );
};

export default Home;
