import { useState } from 'react';
import {
  ChevronDown,
  FileText,
  Gauge,
  Home,
  Menu,
  Orbit,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Star,
  Terminal,
  X,
} from 'lucide-react';
import { celestialBodiesData } from '../../data/celestialBodies';
import { uiStrings } from '../../data/i18n';
import type { QualityMode } from '../../hooks/useUniversePerformance';
import type { CelestialBodyId, Locale, NavSection } from '../../types/portfolio';

interface TopNavbarProps {
  locale: Locale;
  activeNav: NavSection;
  selectedBody: CelestialBodyId | null;
  loadedBodiesCount: number;
  exploredCount?: number;
  isOverview: boolean;
  isOrbitPaused: boolean;
  isFlightMode: boolean;
  canUseFlightMode: boolean;
  qualityMode?: QualityMode;
  isTerminalOpen?: boolean;
  onSelectNav: (section: NavSection) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onToggleLocale: () => void;
  onToggleOrbitPause: () => void;
  onToggleFlightMode: () => void;
  onToggleQualityMode?: () => void;
  onToggleTerminal?: () => void;
  onResetOverview: () => void;
  onReturnHome?: () => void;
  onOpenRecruiter?: () => void;
  onOpenLeaveStar?: () => void;
}

export function TopNavbar({
  locale,
  activeNav,
  selectedBody,
  loadedBodiesCount,
  exploredCount = 0,
  isOverview,
  isOrbitPaused,
  isFlightMode,
  canUseFlightMode,
  qualityMode = 'high',
  isTerminalOpen = false,
  onSelectNav,
  onSelectBody,
  onToggleLocale,
  onToggleOrbitPause,
  onToggleFlightMode,
  onToggleQualityMode,
  onToggleTerminal,
  onResetOverview,
  onReturnHome,
  onOpenRecruiter,
  onOpenLeaveStar,
}: TopNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [celestialMenuOpen, setCelestialMenuOpen] = useState(false);
  const strings = uiStrings[locale];

  const handleNavClick = (section: NavSection) => {
    setMobileMenuOpen(false);
    setCelestialMenuOpen(false);
    onSelectNav(section);
  };

  const handleBodyPick = (id: CelestialBodyId) => {
    setMobileMenuOpen(false);
    setCelestialMenuOpen(false);
    onSelectBody(id);
  };

  const badgeCount = `${loadedBodiesCount}/10 ${locale === 'pt' ? 'CORPOS' : 'BODIES'}`;

  return (
    <header
      data-ui="true"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-x-0 top-0 z-[45] border-b border-white/15 px-3 py-2 xl:px-4 2xl:px-6"
      style={{ background: 'rgba(10, 15, 30, 0.92)' }}
    >
      <div className="relative mx-auto flex max-w-[1440px] items-center justify-between gap-2 2xl:gap-3">
        {/* Left: Minimalist Orbital Icon + Title & Subtitle */}
        <button
          type="button"
          onClick={() => {
            setCelestialMenuOpen(false);
            onResetOverview();
          }}
          className="group flex shrink-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-sky-400/60"
          aria-label="Digital Universe 2.0 — Edmar Araújo"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/30 bg-slate-900/75 text-sky-300">
            <Orbit className="h-4.5 w-4.5" />
          </span>
          <div className="leading-tight whitespace-nowrap">
            <div className="font-display text-xs sm:text-[13px] 2xl:text-sm font-bold tracking-[0.06em] 2xl:tracking-[0.12em] text-white">
              DIGITAL UNIVERSE 2.0
            </div>
            <div className="hidden 2xl:block text-[9px] font-medium tracking-[0.1em] text-slate-400 uppercase">
              {locale === 'pt'
                ? 'EDMAR ARAÚJO | ENGENHARIA DE SOFTWARE'
                : 'EDMAR ARAÚJO | SOFTWARE ENGINEERING'}
            </div>
          </div>
        </button>

        {/* Right: Compact Horizontal Navigation + 10/10 CORPOS Pill */}
        <div className="flex items-center gap-1.5 2xl:gap-2">
          <nav
            aria-label={locale === 'pt' ? 'Navegação principal' : 'Primary navigation'}
            className="hidden xl:flex items-center gap-0.5 2xl:gap-1"
          >
            {onReturnHome && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCelestialMenuOpen(false);
                  onReturnHome();
                }}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-1 2xl:px-2 py-1.5 text-[9.5px] 2xl:text-[11px] font-medium tracking-[0.01em] 2xl:tracking-[0.07em] uppercase text-amber-300 hover:bg-white/5 hover:text-amber-200 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                title={locale === 'pt' ? 'Voltar à Tela Inicial' : 'Return to Landing Page'}
              >
                <Home className="h-3 w-3 shrink-0" />
                <span>{locale === 'pt' ? 'INÍCIO' : 'HOME'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className={`shrink-0 whitespace-nowrap rounded-lg px-1 2xl:px-2 py-1.5 text-[9.5px] 2xl:text-[11px] font-medium tracking-[0.01em] 2xl:tracking-[0.07em] uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                activeNav === 'home' && !selectedBody
                  ? 'text-white bg-white/10'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {locale === 'pt' ? 'VISÃO GERAL' : 'OVERVIEW'}
            </button>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setCelestialMenuOpen((prev) => !prev)}
                aria-expanded={celestialMenuOpen}
                aria-label={locale === 'pt' ? 'CORPOS CELESTES' : 'CELESTIAL BODIES'}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-1 2xl:px-2 py-1.5 text-[9.5px] 2xl:text-[11px] font-medium tracking-[0.01em] 2xl:tracking-[0.07em] uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                  selectedBody || celestialMenuOpen
                    ? 'text-white bg-white/10'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <span>{locale === 'pt' ? 'CORPOS CELESTES' : 'CELESTIAL BODIES'}</span>
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${celestialMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleNavClick('journey')}
              className={`shrink-0 whitespace-nowrap rounded-lg px-1 2xl:px-2 py-1.5 text-[9.5px] 2xl:text-[11px] font-medium tracking-[0.01em] 2xl:tracking-[0.07em] uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                activeNav === 'journey'
                  ? 'text-white bg-white/10'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {locale === 'pt' ? 'LINHA DO TEMPO' : 'TIMELINE'}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('projects')}
              className={`shrink-0 whitespace-nowrap rounded-lg px-1 2xl:px-2 py-1.5 text-[9.5px] 2xl:text-[11px] font-medium tracking-[0.01em] 2xl:tracking-[0.07em] uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                activeNav === 'projects'
                  ? 'text-white bg-white/10'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {locale === 'pt' ? 'PROJETOS' : 'PROJECTS'}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('technologies')}
              className={`shrink-0 whitespace-nowrap rounded-lg px-1 2xl:px-2 py-1.5 text-[9.5px] 2xl:text-[11px] font-medium tracking-[0.01em] 2xl:tracking-[0.07em] uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                activeNav === 'technologies'
                  ? 'text-white bg-white/10'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {locale === 'pt' ? 'CONHECIMENTO' : 'KNOWLEDGE'}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className={`shrink-0 whitespace-nowrap rounded-lg px-1 2xl:px-2 py-1.5 text-[9.5px] 2xl:text-[11px] font-medium tracking-[0.01em] 2xl:tracking-[0.07em] uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                activeNav === 'contact'
                  ? 'text-white bg-white/10'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {locale === 'pt' ? 'CONTATO' : 'CONTACT'}
            </button>
          </nav>

          {/* Quick Community Star CTA (★ Deixar Estrela) */}
          {onOpenLeaveStar && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCelestialMenuOpen(false);
                onOpenLeaveStar();
              }}
              className="hidden lg:inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-yellow-400/50 bg-yellow-400/15 px-2 2xl:px-2.5 py-1 text-[9.5px] 2xl:text-[10px] font-semibold tracking-[0.02em] 2xl:tracking-[0.05em] text-yellow-200 hover:border-yellow-300/80 hover:bg-yellow-400/25 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-400/60"
              title={
                locale === 'pt'
                  ? 'Deixar seu nome e LinkedIn ou GitHub como estrela no espaço 3D'
                  : 'Leave your name and LinkedIn or GitHub as a 3D star'
              }
            >
              <Star className="h-3 w-3 fill-yellow-300 text-yellow-300" />
              <span>{locale === 'pt' ? 'Deixar Estrela' : 'Leave Star'}</span>
            </button>
          )}

          {/* Discreet Recruiter Mode (Resumo / CV) Button */}
          {onOpenRecruiter && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCelestialMenuOpen(false);
                onOpenRecruiter();
              }}
              className="hidden md:inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#FF7A00]/45 bg-[#FF6B00]/12 px-1.5 2xl:px-2.5 py-1 text-[9.5px] 2xl:text-[10px] font-semibold tracking-[0.03em] 2xl:tracking-[0.06em] uppercase text-[#FFB366] hover:border-[#FF7A00]/75 hover:bg-[#FF6B00]/22 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/60"
              title={locale === 'pt' ? 'Abrir Resumo Profissional / CV' : 'Open Recruiter Summary / CV'}
            >
              <FileText className="h-3 w-3 text-[#FF9B3D]" />
              <span>{locale === 'pt' ? 'Resumo / CV' : 'Resume / CV'}</span>
            </button>
          )}

          {/* Discrete Rocket Flight Mode Button (hidden on mobile/touch-only) */}
          {canUseFlightMode && (
            <button
              type="button"
              onClick={onToggleFlightMode}
              aria-pressed={isFlightMode}
              className={`hidden md:inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 2xl:px-2.5 py-1 text-[9.5px] 2xl:text-[10px] font-semibold tracking-[0.03em] 2xl:tracking-[0.06em] uppercase transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
                isFlightMode
                  ? 'border-sky-400/70 bg-sky-500/25 text-white shadow-[0_0_16px_rgba(56,189,248,0.45)]'
                  : 'border-white/15 bg-white/[0.06] text-slate-200 hover:border-sky-400/45 hover:text-white'
              }`}
              title={
                isFlightMode
                  ? locale === 'pt'
                    ? 'Sair do Modo Foguete (ESC)'
                    : 'Exit Rocket Mode (ESC)'
                  : locale === 'pt'
                    ? 'Pilotar no Universo 3D'
                    : 'Fly in 3D Universe'
              }
            >
              <Rocket className={`h-3 w-3 ${isFlightMode ? 'text-sky-300' : 'text-slate-300'}`} />
              <span>
                {isFlightMode
                  ? locale === 'pt'
                    ? 'Sair do Voo'
                    : 'Exit Flight'
                  : locale === 'pt'
                    ? 'Modo Foguete'
                    : 'Rocket Mode'}
              </span>
            </button>
          )}

          {/* 10/10 CORPOS Dynamic Pill Badge */}
          <button
            type="button"
            onClick={() => setCelestialMenuOpen((prev) => !prev)}
            className="hidden sm:inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-1.5 2xl:px-2.5 py-1 font-mono text-[9.5px] 2xl:text-[10px] font-semibold tracking-[0.03em] 2xl:tracking-[0.08em] text-slate-200 hover:border-sky-400/45 hover:text-white transition-colors"
            title={locale === 'pt' ? 'Selecionar corpo celeste' : 'Select celestial body'}
          >
            {badgeCount}
          </button>

          {/* Discreet Performance Mode Toggle (High / Light) */}
          {onToggleQualityMode && (
            <button
              type="button"
              onClick={onToggleQualityMode}
              aria-pressed={qualityMode === 'light'}
              className={`hidden md:inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 2xl:px-2 py-1 font-mono text-[9.5px] font-semibold uppercase transition-colors ${
                qualityMode === 'light'
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-sky-400/45 hover:text-white'
              }`}
              title={
                locale === 'pt'
                  ? 'Alternar Modo Desempenho (Alto / Leve)'
                  : 'Toggle Performance Mode (High / Light)'
              }
            >
              <Gauge className="h-3 w-3 shrink-0" />
              <span>
                {qualityMode === 'light'
                  ? locale === 'pt'
                    ? 'Leve'
                    : 'Light'
                  : locale === 'pt'
                    ? 'Alto'
                    : 'High'}
              </span>
            </button>
          )}

          {/* Dev Command Terminal Trigger (>_) */}
          {onToggleTerminal && (
            <button
              type="button"
              onClick={onToggleTerminal}
              aria-pressed={isTerminalOpen}
              aria-label={locale === 'pt' ? 'Abrir Terminal Dev (~)' : 'Open Dev Terminal (~)'}
              title={locale === 'pt' ? 'Terminal Dev (~)' : 'Dev Terminal (~)'}
              className={`hidden sm:inline-flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[10px] font-bold transition-colors ${
                isTerminalOpen
                  ? 'border-cyan-400/70 bg-cyan-500/25 text-cyan-200'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-cyan-400/50 hover:text-white'
              }`}
            >
              <Terminal className="h-3 w-3" />
            </button>
          )}

          {/* Compact Utility Icons (Pause/Play + PT/EN) */}
          <button
            type="button"
            onClick={onToggleOrbitPause}
            className="inline-flex min-h-[44px] min-w-[44px] xl:min-h-0 xl:min-w-0 xl:h-7 xl:w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#f8fafc] hover:border-sky-400/45 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60"
            aria-label={isOrbitPaused ? strings.toggleAnimationPlay : strings.toggleAnimationPause}
            title={isOrbitPaused ? strings.toggleAnimationPlay : strings.toggleAnimationPause}
          >
            {isOrbitPaused ? <Play className="h-3.5 w-3.5 xl:h-3 xl:w-3" /> : <Pause className="h-3.5 w-3.5 xl:h-3 xl:w-3" />}
          </button>

          <button
            type="button"
            onClick={onToggleLocale}
            className="inline-flex min-h-[44px] xl:min-h-0 items-center rounded-full border border-white/15 bg-white/[0.06] px-2.5 xl:px-2 py-1 text-[11px] xl:text-[10px] font-semibold tracking-wider text-[#f8fafc] hover:border-sky-400/45 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400/60"
            aria-label="Alternar idioma PT / EN"
          >
            <span className={locale === 'pt' ? 'text-sky-300' : 'text-[#cbd5e1]'}>PT</span>
            <span className="mx-1 text-slate-400">/</span>
            <span className={locale === 'en' ? 'text-sky-300' : 'text-[#cbd5e1]'}>EN</span>
          </button>

          {/* Mobile/Tablet Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex xl:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-[#f8fafc] hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/60"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Celestial selector menu anchored to header container (works on tablet & desktop) */}
      {celestialMenuOpen && (
        <div
          role="menu"
          aria-label={locale === 'pt' ? 'Sistema Solar (10 Corpos)' : 'Solar System (10 Bodies)'}
          className="fixed right-3 sm:right-6 top-[60px] z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl p-2 hud-glass grid grid-cols-1 gap-1 shadow-2xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => handleNavClick('home')}
            className="flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-white/10 transition-colors"
          >
            <span>{strings.backToOverview}</span>
            <span className="font-mono text-[10px] text-slate-400">ESC</span>
          </button>
          <div className="my-0.5 border-t border-white/10" />
          {celestialBodiesData.map((body) => {
            const active = selectedBody === body.id;
            return (
              <button
                key={body.id}
                type="button"
                role="menuitem"
                onClick={() => handleBodyPick(body.id)}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? 'bg-sky-500/25 text-white border border-sky-400/45'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: body.primaryColor,
                      boxShadow: `0 0 8px ${body.atmosphereColor}`,
                    }}
                  />
                  <span className="font-semibold text-white shrink-0">{body.name[locale]}</span>
                </span>
                <span className="truncate text-[11px] text-slate-300">
                  {body.sectionTitle[locale]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tablet/Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label={locale === 'pt' ? 'Menu móvel' : 'Mobile menu'}
          className="xl:hidden mt-2.5 mx-auto max-w-md max-h-[75vh] overflow-y-auto rounded-2xl p-3 hud-glass flex flex-col gap-1"
        >
          {onOpenLeaveStar && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenLeaveStar();
              }}
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-yellow-400/45 bg-yellow-400/15 px-3.5 py-2.5 text-xs font-semibold tracking-wider text-yellow-100 hover:bg-yellow-400/20 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Star className="h-3.5 w-3.5 fill-yellow-300 text-yellow-300" />
                <span>{locale === 'pt' ? '★ DEIXAR ESTRELA' : '★ LEAVE STAR'}</span>
              </span>
            </button>
          )}
          {onOpenRecruiter && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRecruiter();
              }}
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#FF7A00]/45 bg-[#FF6B00]/15 px-3.5 py-2.5 text-xs font-semibold tracking-wider text-[#FFC285] hover:bg-[#FF6B00]/20 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-[#FF9B3D]" />
                <span>{locale === 'pt' ? 'RESUMO / CV' : 'RESUME / CV'}</span>
              </span>
            </button>
          )}
          {canUseFlightMode && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onToggleFlightMode();
              }}
              className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold tracking-wider transition-colors ${
                isFlightMode
                  ? 'border-sky-400/60 bg-sky-500/25 text-white'
                  : 'border-cyan-400/40 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/20'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Rocket className="h-3.5 w-3.5 text-cyan-300" />
                <span>
                  {isFlightMode
                    ? locale === 'pt'
                      ? 'SAIR DO VOO'
                      : 'EXIT FLIGHT'
                    : locale === 'pt'
                      ? 'PILOTAR NAVE 3D'
                      : 'FLY 3D SHIP'}
                </span>
              </span>
            </button>
          )}
          <div className="my-1 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-200">
            <span className="font-mono">
              {locale === 'pt' ? `Explorados: ${exploredCount}/6` : `Explored: ${exploredCount}/6`}
            </span>
            <div className="flex items-center gap-1.5">
              {onToggleQualityMode && (
                <button
                  type="button"
                  onClick={onToggleQualityMode}
                  className="rounded-md border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-200"
                >
                  {qualityMode === 'light'
                    ? locale === 'pt'
                      ? 'Desemp: Leve'
                      : 'Perf: Light'
                    : locale === 'pt'
                      ? 'Desemp: Alto'
                      : 'Perf: High'}
                </button>
              )}
              {onToggleTerminal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onToggleTerminal();
                  }}
                  className="rounded-md border border-cyan-400/35 px-2 py-0.5 font-mono text-[10px] text-cyan-300"
                >
                  &gt;_ Dev
                </button>
              )}
            </div>
          </div>
          {onReturnHome && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onReturnHome();
              }}
              className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold tracking-wider text-amber-300 hover:bg-white/5 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Home className="h-3.5 w-3.5" />
                <span>{locale === 'pt' ? 'INÍCIO (CAPA)' : 'HOME (COVER)'}</span>
              </span>
            </button>
          )}
          {(
            [
              ['home', locale === 'pt' ? 'VISÃO GERAL' : 'OVERVIEW'],
              ['journey', locale === 'pt' ? 'LINHA DO TEMPO' : 'TIMELINE'],
              ['projects', locale === 'pt' ? 'PROJETOS' : 'PROJECTS'],
              ['technologies', locale === 'pt' ? 'CONHECIMENTO' : 'KNOWLEDGE'],
              ['contact', locale === 'pt' ? 'CONTATO' : 'CONTACT'],
              ['technical', 'TECHNICAL OVERVIEW'],
            ] as Array<[NavSection, string]>
          ).map(([section, label]) => {
            const isActive = activeNav === section && !selectedBody;
            return (
              <button
                key={section}
                type="button"
                onClick={() => handleNavClick(section)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium tracking-wider transition-colors ${
                  isActive
                    ? 'bg-sky-500/20 text-white border border-sky-400/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>{label}</span>
                {isActive && <span className="h-2 w-2 rounded-full bg-sky-400" />}
              </button>
            );
          })}

          <div className="my-1 border-t border-white/10 pt-2">
            <div className="flex items-center justify-between px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
              <span>{locale === 'pt' ? 'Corpos Celestes' : 'Celestial Bodies'}</span>
              <span className="font-mono text-slate-300">{badgeCount}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {celestialBodiesData.map((body) => {
                const active = selectedBody === body.id;
                return (
                  <button
                    key={body.id}
                    type="button"
                    onClick={() => handleBodyPick(body.id)}
                    className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                      active
                        ? 'bg-sky-500/25 text-white border border-sky-400/45'
                        : 'bg-white/[0.03] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: body.primaryColor }}
                    />
                    <span className="truncate font-medium">{body.shortName[locale]}</span>
                  </button>
                );
              })}
            </div>
          </div>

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
