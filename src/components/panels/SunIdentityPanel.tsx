import { motion } from 'framer-motion';
import { Compass, Layers, Sparkles, Sun, X } from 'lucide-react';
import { planetsData } from '../../data/planets';
import { profileData } from '../../data/profile';
import { uiStrings } from '../../data/i18n';
import type { Locale, NavSection, PlanetId } from '../../types/portfolio';
import type { CommunityStar } from '../../services/communityStars';
import { LeaveStarForm } from '../community/LeaveStarForm';

interface SunIdentityPanelProps {
  locale: Locale;
  communityStarsCount?: number;
  onCommunityStarCreated?: (star: CommunityStar) => void;
  onFocusCommunityStar?: (star: CommunityStar) => void;
  onClose: () => void;
  onSelectPlanet: (id: PlanetId) => void;
  onNavigateSection: (section: NavSection) => void;
}

export function SunIdentityPanel({
  locale,
  communityStarsCount = 0,
  onCommunityStarCreated,
  onFocusCommunityStar,
  onClose,
  onSelectPlanet,
  onNavigateSection,
}: SunIdentityPanelProps) {
  const strings = uiStrings[locale];

  return (
    <div
      data-ui="true"
      className="pointer-events-none fixed inset-x-3 top-20 bottom-4 sm:bottom-6 md:inset-x-6 z-40 flex items-center justify-center"
    >
      <motion.section
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24 }}
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        aria-label="Edmar Araújo"
        className="pointer-events-auto flex w-full max-w-[580px] max-h-full flex-col overflow-hidden rounded-3xl hud-glass"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-orange-500/20 text-amber-300 shadow-glow-solar">
              <Sun className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                {profileData.tagline}
              </div>
              <h2 className="font-display text-lg font-bold text-white">{profileData.name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label={strings.backToOverview}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <p className="text-sm italic text-amber-100/90">“{profileData.subTagline[locale]}”</p>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-200">
            {profileData.about.summary[locale]}
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            {planetsData.map((planet) => (
              <button
                key={planet.id}
                type="button"
                onClick={() => onSelectPlanet(planet.id)}
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-left hover:border-sky-400/50 hover:bg-white/[0.08] transition-colors"
              >
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{
                    backgroundColor: planet.primaryColor,
                    boxShadow: `0 0 10px ${planet.atmosphereColor}`,
                  }}
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-white">
                    {planet.name[locale]} — {planet.sectionTitle[locale]}
                  </div>
                  <div className="truncate text-[10px] text-slate-400">
                    {planet.subtitle[locale]}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigateSection('projects')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/20 px-3.5 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-500/30 transition-colors"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{strings.projectsLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('technologies')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/20 px-3.5 py-2 text-xs font-semibold text-purple-100 hover:bg-purple-500/30 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{strings.constellationsLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('journey')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{strings.timelineLabel}</span>
            </button>
          </div>

          {onCommunityStarCreated && (
            <LeaveStarForm
              locale={locale}
              starsCount={communityStarsCount}
              onStarCreated={onCommunityStarCreated}
              onFocusStar={onFocusCommunityStar}
            />
          )}
        </div>
      </motion.section>
    </div>
  );
}
