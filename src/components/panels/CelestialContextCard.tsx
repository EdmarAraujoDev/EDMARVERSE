import { Compass, ExternalLink, RotateCcw } from 'lucide-react';
import { celestialBodiesMap } from '../../data/celestialBodies';
import { profileData } from '../../data/profile';
import type { CelestialBodyId, Locale, NavSection } from '../../types/portfolio';

interface CelestialContextCardProps {
  locale: Locale;
  activeBodyId: CelestialBodyId;
  isSelectedInScene: boolean;
  onExploreBody: (id: CelestialBodyId) => void;
  onNavigateSection: (section: NavSection) => void;
  onResetOverview: () => void;
}

export function CelestialContextCard({
  locale,
  activeBodyId,
  isSelectedInScene,
  onExploreBody,
  onNavigateSection,
  onResetOverview,
}: CelestialContextCardProps) {
  const body = celestialBodiesMap.get(activeBodyId) ?? celestialBodiesMap.get('sun')!;

  const secondaryAction: { label: string; section: NavSection } = (() => {
    if (body.id === 'sun' || body.id === 'mars' || body.id === 'mercury') {
      return {
        label: locale === 'pt' ? 'Ver Projetos' : 'View Projects',
        section: 'projects',
      };
    }
    if (body.id === 'saturn' || body.id === 'uranus') {
      return {
        label: locale === 'pt' ? 'Ver Conhecimento' : 'View Knowledge',
        section: 'technologies',
      };
    }
    return {
      label: locale === 'pt' ? 'Linha do Tempo' : 'Timeline',
      section: 'journey',
    };
  })();

  const headerLabel =
    body.id === 'sun'
      ? `${body.name[locale].toUpperCase()}: EDMAR ARAÚJO`
      : `${body.name[locale].toUpperCase()}: ${body.sectionTitle[locale].toUpperCase()}`;

  const subtitleText =
    body.id === 'sun'
      ? locale === 'pt'
        ? 'Apresentação & Identidade Profissional'
        : 'Presentation & Professional Identity'
      : body.subtitle[locale];

  const summaryText =
    body.id === 'sun'
      ? `${profileData.role[locale]} · ${profileData.tagline}`
      : body.description[locale];

  return (
    <aside
      data-ui="true"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      aria-label={headerLabel}
      className="pointer-events-auto fixed left-3 sm:left-6 top-[68px] sm:top-[76px] z-10 w-[calc(100vw-1.5rem)] max-w-[336px] rounded-2xl p-4 hud-glass transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="h-4 w-4 rounded-full shrink-0 border border-white/25"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${body.atmosphereColor}, ${body.primaryColor})`,
              boxShadow: `0 0 12px ${body.atmosphereColor}`,
            }}
          />
          <h2 className="truncate font-display text-xs sm:text-sm font-bold tracking-wide text-white">
            {headerLabel}
          </h2>
        </div>

        {isSelectedInScene && (
          <button
            type="button"
            onClick={onResetOverview}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            aria-label={locale === 'pt' ? 'Voltar à Visão Geral' : 'Back to Overview'}
            title={locale === 'pt' ? 'Visão Geral (ESC)' : 'Overview (ESC)'}
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </div>

      <p className="mt-2 text-xs font-medium text-slate-100">{subtitleText}</p>
      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-300">{summaryText}</p>

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onExploreBody(body.id)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[11px] font-medium text-white hover:border-sky-400/45 hover:bg-sky-500/20 transition-colors"
        >
          <Compass className="h-3.5 w-3.5 text-sky-300" />
          <span>{locale === 'pt' ? 'Explorar Corpo' : 'Explore Body'}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateSection(secondaryAction.section)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:border-white/25 hover:text-white transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5 text-slate-300" />
          <span>{secondaryAction.label}</span>
        </button>
      </div>
    </aside>
  );
}
