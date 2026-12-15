import { useState } from 'react';
import { Compass, Menu, Pause, Play, RotateCcw, X } from 'lucide-react';
import { navLabels, uiStrings } from '../../data/i18n';
import type { Locale, NavSection } from '../../types/portfolio';

interface TopNavbarProps {
  locale: Locale;
  activeNav: NavSection;
  isOverview: boolean;
  isCameraMoved: boolean;
  isOrbitPaused: boolean;
  onSelectNav: (section: NavSection) => void;
  onToggleLocale: () => void;
  onToggleOrbitPause: () => void;
  onResetOverview: () => void;
  onRecenterCamera: () => void;
}

const NAV_ITEMS: NavSection[] = [
  'home',
  'journey',
  'projects',
  'technologies',
  'education',
  'about',
  'contact',
];

export function TopNavbar({
  locale,
  activeNav,
  isOverview,
  isCameraMoved,
  isOrbitPaused,
  onSelectNav,
  onToggleLocale,
  onToggleOrbitPause,
  onResetOverview,
  onRecenterCamera,
}: TopNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const strings = uiStrings[locale];

  const handleNavClick = (section: NavSection) => {
    setMobileMenuOpen(false);
    onSelectNav(section);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 py-3 sm:px-6 sm:py-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={onResetOverview}
          className="pointer-events-auto group flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-sky-400/60"
          aria-label="Edmar Araújo — Software Engineer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/35 bg-slate-950/80 shadow-glow">
            <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden="true">
              <path d="M12 18H31V24H19V29H29V35H19V40H31V46H12V18Z" fill="url(#navEaGrad)" />
              <path
                d="M34 46L43.5 18H49.5L59 46H52.5L50.5 39.5H42.5L40.5 46H34ZM44.1 34H48.9L46.5 25.8L44.1 34Z"
                fill="url(#navEaGrad)"
              />
              <defs>
                <linearGradient
                  id="navEaGrad"
                  x1="12"
                  y1="18"
                  x2="59"
                  y2="46"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="55%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
            </svg>
          </span>
          <div className="text-left leading-tight">
            <div className="font-display text-sm sm:text-base font-bold tracking-[0.14em] text-white">
              EDMAR ARAÚJO
            </div>
            <div className="text-[10px] font-medium tracking-[0.22em] text-sky-300/90">
              {strings.subtitleRole}
            </div>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navegação principal"
          className="pointer-events-auto hidden lg:flex items-center gap-1 rounded-full px-3 py-1.5 hud-glass-subtle"
        >
          {NAV_ITEMS.map((section) => {
            const isActive = activeNav === section;
            return (
              <button
                key={section}
                type="button"
                onClick={() => handleNavClick(section)}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                  isActive ? 'text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {navLabels[section][locale]}
                {isActive && (
                  <span className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-purple-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          {isOverview && isCameraMoved && (
            <button
              type="button"
              onClick={onRecenterCamera}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-sky-200 hud-glass-subtle hover:border-sky-400/50 hover:text-white transition-colors"
            >
              <Compass className="h-3.5 w-3.5 text-sky-400" />
              <span>{strings.recenterCamera}</span>
            </button>
          )}
          {!isOverview && (
            <button
              type="button"
              onClick={onResetOverview}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-sky-200 hud-glass-subtle hover:border-sky-400/50 hover:text-white transition-colors"
              title={strings.keyboardHint}
            >
              <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
              <span>{strings.backToOverview}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleOrbitPause}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hud-glass-subtle text-slate-200 hover:border-sky-400/50 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60"
            aria-label={isOrbitPaused ? strings.toggleAnimationPlay : strings.toggleAnimationPause}
            title={isOrbitPaused ? strings.toggleAnimationPlay : strings.toggleAnimationPause}
          >
            {isOrbitPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleLocale}
            className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wider hud-glass-subtle text-slate-200 hover:border-sky-400/50 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60"
            aria-label="Alternar idioma PT / EN"
          >
            <span className={locale === 'pt' ? 'text-sky-300' : 'text-slate-400'}>PT</span>
            <span className="mx-1 text-slate-500">/</span>
            <span className={locale === 'en' ? 'text-sky-300' : 'text-slate-400'}>EN</span>
          </button>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-full hud-glass-subtle text-slate-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/60"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Menu móvel"
          className="pointer-events-auto lg:hidden mt-2 mx-auto max-w-md rounded-2xl p-3 hud-glass flex flex-col gap-1"
        >
          {NAV_ITEMS.map((section) => {
            const isActive = activeNav === section;
            return (
              <button
                key={section}
                type="button"
                onClick={() => handleNavClick(section)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-500/20 text-white border border-sky-400/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>{navLabels[section][locale]}</span>
                {isActive && <span className="h-2 w-2 rounded-full bg-sky-400" />}
              </button>
            );
          })}
          {!isOverview && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onResetOverview();
              }}
              className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{strings.backToOverview}</span>
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
