import { Sparkles } from 'lucide-react';
import { planetsData } from '../../data/planets';
import { uiStrings } from '../../data/i18n';
import type { Locale, OrbitingBodyId } from '../../types/portfolio';

interface Universe2DFallbackProps {
  locale: Locale;
  selectedPlanet: OrbitingBodyId | null;
  onSelectPlanet: (id: OrbitingBodyId) => void;
  onSelectSun: () => void;
}

export function Universe2DFallback({
  locale,
  selectedPlanet,
  onSelectPlanet,
  onSelectSun,
}: Universe2DFallbackProps) {
  const strings = uiStrings[locale];

  const planetPositions: Record<OrbitingBodyId, string> = {
    mercury: 'top-[24%] left-[22%] sm:left-[30%]',
    venus: 'top-[18%] right-[22%] sm:right-[30%]',
    earth: 'top-[48%] left-[10%] sm:left-[20%]',
    moon: 'top-[38%] left-[6%] sm:left-[14%]',
    mars: 'bottom-[28%] left-[18%] sm:left-[26%]',
    jupiter: 'top-[46%] right-[10%] sm:right-[20%]',
    saturn: 'bottom-[26%] right-[18%] sm:right-[26%]',
    uranus: 'top-[14%] left-[8%] sm:left-[12%]',
    neptune: 'top-[14%] right-[8%] sm:right-[12%]',
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_center,_rgba(249,115,22,0.16)_0%,_rgba(59,130,246,0.12)_38%,_#02040a_75%)]">
      {/* Decorative Orbital Ellipses */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <ellipse cx="600" cy="340" rx="180" ry="78" fill="none" stroke="#94a3b8" strokeWidth="1" />
        <ellipse cx="600" cy="340" rx="280" ry="120" fill="none" stroke="#38bdf8" strokeWidth="1" />
        <ellipse cx="600" cy="340" rx="390" ry="165" fill="none" stroke="#fb923c" strokeWidth="1" />
        <ellipse cx="600" cy="340" rx="500" ry="215" fill="none" stroke="#a855f7" strokeWidth="1" />
      </svg>

      {/* Notice Pill */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-sky-200 hud-glass-subtle">
        <Sparkles className="h-3.5 w-3.5 text-sky-400" />
        <span>{strings.webglFallbackTitle}</span>
      </div>

      {/* Central Sun */}
      <button
        type="button"
        onClick={onSelectSun}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-32 w-32 sm:h-40 sm:w-40 flex-col items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-orange-500 to-red-700 shadow-[0_0_70px_rgba(249,115,22,0.65)] text-center p-3 transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-300"
      >
        <span className="font-display text-xs sm:text-sm font-bold tracking-[0.18em] text-white">
          EDMAR ARAÚJO
        </span>
        <span className="mt-1 text-[9px] tracking-[0.14em] text-amber-100 uppercase">
          Building. Learning. Evolving.
        </span>
      </button>

      {/* 9 Orbiting Bodies (8 Planets + Moon) */}
      {planetsData.map((planet) => {
        const isSelected = selectedPlanet === planet.id;
        const sizeClass =
          planet.kind === 'moon'
            ? 'h-8 w-8 sm:h-9 sm:w-9'
            : planet.id === 'jupiter' || planet.id === 'saturn'
              ? 'h-12 w-12 sm:h-14 sm:w-14'
              : 'h-10 w-10 sm:h-11 sm:w-11';
        return (
          <button
            key={planet.id}
            type="button"
            onClick={() => onSelectPlanet(planet.id as OrbitingBodyId)}
            className={`absolute ${planetPositions[planet.id as OrbitingBodyId]} group flex flex-col items-center gap-1.5 transition-transform hover:scale-105 focus:outline-none`}
          >
            <span
              className={`${sizeClass} rounded-full shadow-lg transition-all ${
                isSelected ? 'ring-2 ring-sky-300 scale-110' : ''
              }`}
              style={{
                background: `radial-gradient(circle at 30% 30%, ${planet.atmosphereColor}, ${planet.primaryColor} 55%, ${planet.secondaryColor})`,
                boxShadow: `0 0 24px ${planet.primaryColor}66`,
              }}
            />
            <span className="rounded-lg px-2 py-0.5 text-[11px] font-medium text-white hud-glass-subtle">
              {planet.shortName[locale]} · {planet.sectionTitle[locale]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
