import { useState } from 'react';
import {
  Crosshair,
  Download,
  FileText,
  Github,
  Instagram,
  Linkedin,
  Mail,
  Menu,
  MessageCircle,
  Orbit,
  Rocket,
  X,
} from 'lucide-react';
import { profileData } from '../../data/profile';
import type { Locale } from '../../types/portfolio';

export type HeroNavigationTarget =
  'overview' | 'flight' | 'about' | 'journey' | 'projects' | 'contact';

interface HeroLandingProps {
  isVisible: boolean;
  locale: Locale;
  isExiting: boolean;
  canUseFlightMode?: boolean;
  onExplore3D: (target?: HeroNavigationTarget) => void;
  onToggleLocale: () => void;
  onOpenRecruiter?: () => void;
}

export function HeroLanding({
  isVisible,
  locale,
  isExiting,
  canUseFlightMode = true,
  onExplore3D,
  onToggleLocale,
  onOpenRecruiter,
}: HeroLandingProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!isVisible) return null;

  const navItems: Array<{ id: HeroNavigationTarget; label: string; isActive?: boolean }> = [
    { id: 'overview', label: locale === 'pt' ? 'Início' : 'Home', isActive: true },
    { id: 'about', label: locale === 'pt' ? 'Sobre Mim' : 'About Me' },
    { id: 'journey', label: locale === 'pt' ? 'Linha do Tempo' : 'Timeline' },
    { id: 'projects', label: locale === 'pt' ? 'Projetos' : 'Projects' },
    { id: 'contact', label: locale === 'pt' ? 'Contato' : 'Contact' },
  ];

  const socialLinks = [
    {
      id: 'github',
      label: 'GitHub',
      href: profileData.links.github,
      icon: Github,
      external: true,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: profileData.links.linkedin,
      icon: Linkedin,
      external: true,
    },
    profileData.links.instagram
      ? {
          id: 'instagram',
          label: 'Instagram',
          href: profileData.links.instagram,
          icon: Instagram,
          external: true,
        }
      : null,
    profileData.links.whatsapp
      ? {
          id: 'whatsapp',
          label: 'WhatsApp',
          href: profileData.links.whatsapp,
          icon: MessageCircle,
          external: true,
        }
      : null,
    profileData.links.email
      ? {
          id: 'email',
          label: 'E-mail',
          href: `mailto:${profileData.links.email}`,
          icon: Mail,
          external: false,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const handleNavClick = (target: HeroNavigationTarget) => {
    setMobileMenuOpen(false);
    if (target === 'overview') return;
    onExplore3D(target);
  };

  const resumeHref = profileData.links.resumeUrl ?? '/cv/curriculo-edmar-araujo.pdf';

  return (
    <div
      data-ui="true"
      aria-label={locale === 'pt' ? 'Capa inicial — Edmar Araújo' : 'Landing page — Edmar Araújo'}
      className={`fixed inset-0 z-50 min-h-screen overflow-y-auto bg-[#07090F] text-slate-100 transition-all duration-[380ms] ease-out ${
        isExiting
          ? 'pointer-events-none opacity-0 scale-[1.02]'
          : 'pointer-events-auto opacity-100 scale-100'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(ellipse 52% 52% at 75% 54%, rgba(255, 107, 0, 0.14), rgba(15, 23, 42, 0.45) 55%, transparent 82%), radial-gradient(ellipse 46% 42% at 16% 24%, rgba(56, 189, 248, 0.08), transparent 72%)',
      }}
    >
      {/* Subtle static orbital lines behind hero (zero canvas overhead) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        fill="none"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-25"
        preserveAspectRatio="xMidYMid slice"
      >
        <ellipse
          cx="1040"
          cy="490"
          rx="540"
          ry="410"
          transform="rotate(-14 1040 490)"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
        <ellipse
          cx="1020"
          cy="500"
          rx="740"
          ry="560"
          transform="rotate(9 1020 500)"
          stroke="rgba(255,122,0,0.12)"
          strokeWidth="1"
        />
        <circle cx="96" cy="480" r="2" fill="rgba(255,255,255,0.45)" />
        <circle cx="620" cy="180" r="1.5" fill="rgba(255,178,107,0.5)" />
        <circle cx="1290" cy="210" r="1.8" fill="rgba(255,255,255,0.4)" />
        <circle cx="1360" cy="670" r="1.5" fill="rgba(56,189,248,0.4)" />
      </svg>

      {/* Top Navigation Bar */}
      <header
        className="sticky top-0 z-20 border-b border-white/10 px-4 py-3.5 sm:px-8"
        style={{ background: 'rgba(10, 14, 24, 0.92)' }}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4">
          {/* Left: Minimalist orbital icon + brand */}
          <div className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-[#FF7A00]">
              <Orbit className="h-4 w-4" />
            </span>
            <span className="whitespace-nowrap font-display text-xs sm:text-sm font-bold tracking-[0.12em] text-white uppercase">
              DIGITAL UNIVERSE 2.0
            </span>
          </div>

          {/* Center: Clean section links */}
          <nav
            aria-label={locale === 'pt' ? 'Navegação inicial' : 'Hero navigation'}
            className="hidden md:flex items-center gap-3 lg:gap-6"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`whitespace-nowrap shrink-0 text-xs lg:text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00] rounded px-1 py-0.5 ${
                  item.isActive ? 'text-[#FF7A00]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Locale toggle + Resumo / CV + Solar Orange Explorar 3D CTA */}
          <div className="flex items-center gap-2.5">
            {onOpenRecruiter && (
              <button
                type="button"
                onClick={onOpenRecruiter}
                className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/14 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#FF7A00]/55 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00]"
              >
                <FileText className="h-3.5 w-3.5 text-[#FF9B3D]" />
                <span>{locale === 'pt' ? 'Resumo / CV' : 'Resume / CV'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleLocale}
              className="hidden sm:inline-flex items-center rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-slate-300 hover:border-white/25 hover:text-white transition-colors"
              aria-label="Alternar idioma PT / EN"
            >
              <span className={locale === 'pt' ? 'text-[#FF7A00]' : 'text-slate-400'}>PT</span>
              <span className="mx-1 text-slate-600">/</span>
              <span className={locale === 'en' ? 'text-[#FF7A00]' : 'text-slate-400'}>EN</span>
            </button>

            <button
              type="button"
              onClick={() => onExplore3D('overview')}
              className="inline-flex min-h-[44px] sm:min-h-[40px] shrink-0 whitespace-nowrap items-center justify-center rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#FF6B00] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_0_18px_rgba(255,107,0,0.28)] hover:shadow-[0_0_26px_rgba(255,107,0,0.48)] hover:brightness-105 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {locale === 'pt' ? 'Explorar 3D' : 'Explore 3D'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex md:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-[#f8fafc] hover:text-white"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <nav
            aria-label={locale === 'pt' ? 'Menu móvel inicial' : 'Mobile hero menu'}
            className="md:hidden mt-3 rounded-xl border border-white/10 bg-[#0A0E18] p-3 flex flex-col gap-1"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                  item.isActive
                    ? 'bg-[#FF6B00]/15 text-[#FF7A00]'
                    : 'text-slate-200 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
            {onOpenRecruiter && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenRecruiter();
                }}
                className="mt-1 flex items-center gap-2 rounded-lg border border-[#FF7A00]/35 bg-[#FF6B00]/10 px-3 py-2 text-left text-sm font-semibold text-[#FFB366]"
              >
                <FileText className="h-4 w-4 text-[#FF9B3D]" />
                <span>{locale === 'pt' ? 'Resumo / CV' : 'Resume / CV'}</span>
              </button>
            )}
          </nav>
        )}
      </header>

      {/* Main Hero Content Grid */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-69px)] max-w-[1280px] items-center px-4 py-8 sm:px-8 lg:py-12">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Right Column on Desktop, Top on Mobile: Pop-out Portrait Emerging Above Solar Circle */}
          <div className="order-first lg:order-last lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative aspect-[3/4] w-[260px] sm:w-[340px] lg:w-[440px]">
              {/* Warm solar radial halo glow aligned behind circle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-full"
                style={{
                  left: '4%',
                  top: '21%',
                  width: '92%',
                  height: '69%',
                  background:
                    'radial-gradient(circle, rgba(255, 115, 0, 0.24) 0%, rgba(255, 107, 0, 0.08) 54%, transparent 74%)',
                }}
              />

              {/* Circular luminous ring behind portrait (cx=384, cy=588, R=304 in 768x1024) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-full border border-amber-300/25 shadow-[0_0_48px_rgba(255,107,0,0.18)]"
                style={{
                  left: '10.4167%',
                  top: '27.7344%',
                  width: '79.1667%',
                  height: '59.375%',
                  backgroundColor: '#0A0E18',
                }}
              />

              {/* Transparent pop-out portrait layered above the ring */}
              <img
                src={profileData.hero.portraitUrl}
                alt={profileData.name}
                loading="eager"
                decoding="async"
                className="relative z-10 h-full w-full object-contain pointer-events-none select-none"
              />

              {/* Subtle bottom vignette fade restricted inside lower half of circle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-20 rounded-full"
                style={{
                  left: '10.4167%',
                  top: '27.7344%',
                  width: '79.1667%',
                  height: '59.375%',
                  background:
                    'linear-gradient(to top, rgba(7, 9, 15, 0.72) 0%, rgba(7, 9, 15, 0.2) 24%, transparent 48%)',
                }}
              />
            </div>
          </div>

          {/* Left Column: Intro, Title, Social Icons, CTAs & 3 Real Credential Cards */}
          <div className="lg:col-span-7 flex flex-col items-start">
            <p className="text-sm sm:text-base font-medium text-[#cbd5e1]">
              {profileData.hero.greeting[locale]}
            </p>

            <h1 className="mt-2 font-display text-[clamp(2.2rem,5vw,3.9rem)] font-bold leading-[1.06] tracking-tight text-[#f8fafc]">
              {profileData.name}
            </h1>

            <h2 className="mt-1 font-display text-[clamp(1.7rem,3.9vw,3.1rem)] font-bold leading-[1.12] tracking-tight text-[#FF7A00]">
              {profileData.hero.headlineRole[locale]}
            </h2>

            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#cbd5e1]">
              {profileData.hero.subtitle[locale]}
            </p>

            {/* Circular Social Links (100% real from src/data/profile.ts) */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.id}
                    href={social.href}
                    target={social.external ? '_blank' : undefined}
                    rel={social.external ? 'noopener noreferrer' : undefined}
                    aria-label={social.label}
                    title={social.label}
                    className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/18 bg-[#0A0F1E] text-[#cbd5e1] hover:border-[#FF7A00]/70 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00]"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>

            {/* Primary & Secondary Action CTAs + Direct Rocket Flight Shortcut */}
            <div className="mt-7 flex w-full flex-col sm:w-auto sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => onExplore3D('overview')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#FF6B00] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(255,107,0,0.3)] hover:shadow-[0_0_32px_rgba(255,107,0,0.5)] hover:brightness-105 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Orbit className="h-4 w-4 shrink-0" />
                <span>{locale === 'pt' ? 'Explorar Universo 3D' : 'Explore 3D Universe'}</span>
              </button>

              {canUseFlightMode && (
                <button
                  type="button"
                  onClick={() => onExplore3D('flight')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-cyan-400/45 px-5 py-3 text-sm font-semibold text-cyan-200 hover:border-cyan-300 hover:bg-cyan-500/15 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  style={{ backgroundColor: 'rgba(10, 14, 24, 0.92)' }}
                >
                  <Rocket className="h-4 w-4 shrink-0 text-cyan-300" />
                  <span>{locale === 'pt' ? 'Pilotar Nave 3D' : 'Fly 3D Ship'}</span>
                  <Crosshair className="h-3.5 w-3.5 shrink-0 text-amber-300/90" />
                </button>
              )}

              <a
                href={resumeHref}
                download="Curriculo-Edmar-Araujo.pdf"
                className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-slate-100 hover:border-white/40 hover:bg-white/[0.04] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                style={{ backgroundColor: 'rgba(10, 14, 24, 0.92)' }}
              >
                <Download className="h-4 w-4 shrink-0 text-slate-300" />
                <span>{locale === 'pt' ? 'Baixar Currículo' : 'Download Resume'}</span>
              </a>
            </div>

            {/* 3 Real Credential Cards */}
            <div className="mt-8 grid w-full max-w-[680px] grid-cols-1 gap-3 sm:grid-cols-3">
              {profileData.hero.credentials.map((card) => (
                <div
                  key={card.title.pt}
                  className="rounded-xl border border-white/14 p-4"
                  style={{ background: 'rgba(10, 15, 30, 0.92)' }}
                >
                  <div className="font-display text-sm sm:text-base font-bold text-[#f8fafc]">
                    {card.title[locale]}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#cbd5e1]">
                    {card.description[locale]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
