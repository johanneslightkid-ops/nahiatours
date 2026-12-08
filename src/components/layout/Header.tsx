import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FormattedMessage } from 'react-intl';
import { HiMenu, HiX, HiSparkles, HiArrowRight } from 'react-icons/hi';
import { MdHome, MdTour, MdLocalTaxi, MdEmail, MdLibraryBooks } from 'react-icons/md';
import AdminNav from './AdminNav';
import { showsBrandName } from '../../lib/brandDisplay';
import LanguageSwitcher from '../LanguageSwitcher';
import SoundToggle from '../SoundToggle';
import { useBrand } from '../../contexts/BrandContext';
import { playClickFx, playHoverFx } from '../../lib/soundEngine';

import { getAdminPassword, clearAdminPassword } from '../../services/authStore';

const Header: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { brandSettings } = useBrand();
  const location = useLocation();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(!!getAdminPassword());

  useEffect(() => {
    const handleAuthChange = () => setIsAuthenticated(!!getAdminPassword());
    window.addEventListener('authChange', handleAuthChange);
    return () => window.removeEventListener('authChange', handleAuthChange);
  }, []);

  const isAdminRoute = location.pathname.startsWith('/admin') && isAuthenticated;

  const handleLogout = () => {
    clearAdminPassword();
    navigate('/');
  };


  const handleNavClick = () => {
    playClickFx();
    setIsMenuOpen(false);
  };

  // Close the sheet on Escape and whenever the route changes underneath it.
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMenuOpen]);

  // Active route gets a keyline and a red offset so guests always know where
  // they are.
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link-pill ${isActive ? 'nav-link-pill-active' : ''}`;

  // The planner keeps its own accented tab: it is the fastest way in.
  const planClass = ({ isActive }: { isActive: boolean }) =>
    `nav-plan-tab ${isActive ? 'nav-plan-tab-active' : ''}`;

  const links: Array<{ to: string; id: string; fallback: string; icon: React.ReactNode; end?: boolean; plan?: boolean }> = [
    { to: '/#top', id: 'nav.home', fallback: 'Home', icon: <MdHome />, end: true },
    { to: '/plan#top', id: 'nav.plan', fallback: 'Plan', icon: <HiSparkles />, plan: true },
    { to: '/tours#top', id: 'nav.tours', fallback: 'Tours', icon: <MdTour /> },
    { to: '/transport#top', id: 'nav.transport', fallback: 'Transport', icon: <MdLocalTaxi /> },
    { to: '/blog#top', id: 'nav.blog', fallback: 'Blog', icon: <MdLibraryBooks /> },
    { to: '/contact#top', id: 'nav.contact', fallback: 'Contact', icon: <MdEmail /> },
  ];

  return (
    <header className="lobster-header sticky top-0 z-50 overflow-visible">
      <div className="section-shell flex items-center justify-between py-3.5 pl-[5rem] sm:pl-[11.25rem] lg:pl-8">
        <Link
          to="/#top"
          className="group flex items-center gap-3"
          onClick={() => playClickFx()}
          onMouseEnter={() => playHoverFx()}
        >
          <div className="menu-logo-icon fixed left-3 top-1.5 flex h-16 w-16 items-center justify-center overflow-hidden border-[3px] border-ink bg-mango-light shadow-ink transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 sm:left-6 sm:top-2 sm:h-[9.1875rem] sm:w-[9.1875rem] lg:left-[max(2rem,calc((100vw-80rem)/2+2rem))]">
            {brandSettings.brandicon ? (
              <img src={brandSettings.brandicon} alt="Logo" className="h-full w-full object-cover" />
            ) : (
              <img src="/competitor-logo.svg" alt="Logo" className="h-[7.875rem] w-[7.875rem]" />
            )}
          </div>
          {showsBrandName(brandSettings) ? (
            <h1 className="relative hidden font-display text-2xl font-extrabold text-ink transition group-hover:text-mango-dark sm:ml-[10.75rem] sm:block lg:ml-[11.5rem]">
              {brandSettings.brandName}
            </h1>
          ) : (
            <span className="sr-only">{brandSettings.brandName}</span>
          )}
        </Link>

        <button
          type="button"
          className="nav-burger xl:hidden"
          aria-expanded={isMenuOpen}
          aria-controls="site-nav"
          onClick={() => {
            playClickFx();
            setIsMenuOpen(!isMenuOpen);
          }}
          aria-label="Toggle navigation"
        >
          {isMenuOpen ? <HiX className="h-7 w-7" /> : <HiMenu className="h-7 w-7" />}
        </button>

        <nav
          id="site-nav"
          className={`nav-sheet ${isMenuOpen ? 'nav-sheet-open flex' : 'hidden'} absolute left-3 right-3 top-[calc(100%+14px)] flex-col sm:left-auto sm:w-[26rem] xl:static xl:flex xl:w-auto xl:flex-row xl:items-center xl:gap-1 2xl:gap-2 ${isAdminRoute ? 'xl:flex-wrap xl:justify-end' : ''}`}
        >
          {/* The sheet's masthead: a mola band and a stamped label. Below xl only:
              the full bar needs about 1250px, so tablets get the sheet too. */}
          <div className="nav-sheet-masthead xl:hidden" aria-hidden="true">
            <span className="nav-sheet-kicker">
              <FormattedMessage id="nav.menu" defaultMessage="Menu" />
            </span>
            <span className="nav-sheet-coords">18°41′N · 68°26′W</span>
          </div>

          {isAdminRoute ? (
            <AdminNav onNavigate={handleNavClick} onLogout={handleLogout} />
          ) : (
            links.map((link, index) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={handleNavClick}
                onMouseEnter={() => playHoverFx()}
                style={{ '--i': index } as React.CSSProperties}
                className={link.plan ? planClass : navClass}
              >
                <span className="nav-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="nav-icon" aria-hidden="true">{link.icon}</span>
                <span className="nav-label">
                  <FormattedMessage id={link.id} defaultMessage={link.fallback} />
                </span>
                <HiArrowRight className="nav-arrow xl:hidden" aria-hidden="true" />
              </NavLink>
            ))
          )}
          <div className="nav-tools flex items-center gap-3 xl:ml-2">
            <LanguageSwitcher />
            <SoundToggle />
          </div>
          <p className="nav-sheet-footer xl:hidden" aria-hidden="true">
            Bávaro · Punta Cana · República Dominicana
          </p>
        </nav>
      </div>
    </header>
  );
};

export default Header;

