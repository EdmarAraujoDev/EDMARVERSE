import { Sparkles } from 'lucide-react';
import { planetsData } from '../../data/planets';
import { uiStrings } from '../../data/i18n';
import type { Locale, PlanetId } from '../../types/portfolio';

interface Universe2DFallbackProps {
  locale: Locale;
  selectedPlanet: PlanetId | null;
  onSelectPlanet: (id: PlanetId) => void;
  onSelectSun: () => void;
}

export function Universe2DFallback({
  locale,
  selectedPlanet,
  onSelectPlanet,
  onSelectSun,
}: Universe2DFallbackProps) {
  const strings = uiStrings[locale];

  const planetPositions: Record<PlanetId, string> = {
    about: 'top-[18%] left-[12%] sm:left-[22%]',
    experience: 'bottom-[24%] left-[10%] sm:left-[18%]',
    objectives: 'top-[18%] right-[12%] sm:right-[22%]',
    courses: 'bottom-[24%] right-[10%] sm:right-[18%]',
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
        <ellipse cx="600" cy="340" rx="220" ry="95" fill="none" stroke="#38bdf8" strokeWidth="1" />
        <ellipse cx="600" cy="340" rx="340" ry="145" fill="none" stroke="#fb923c" strokeWidth="1" />
        <ellipse cx="600" cy="340" rx="460" ry="195" fill="none" stroke="#a855f7" strokeWidth="1" />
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
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-36 w-36 sm:h-44 sm:w-44 flex-col items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-orange-500 to-red-700 shadow-[0_0_70px_rgba(249,115,22,0.65)] text-center p-3 transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-300"
      >
        <span className="font-display text-sm sm:text-base font-bold tracking-[0.18em] text-white">
          EDMAR ARAÚJO
        </span>
        <span className="mt-1 text-[9px] sm:text-[10px] tracking-[0.14em] text-amber-100 uppercase">
          Building. Learning. Evolving.
        </span>
      </button>

      {/* Four Interactive Planets */}
      {planetsData.map((planet) => {
        const isSelected = selectedPlanet === planet.id;
        return (
          <button
            key={planet.id}
            type="button"
            onClick={() => onSelectPlanet(planet.id)}
            className={`absolute ${planetPositions[planet.id]} group flex flex-col items-center gap-2 transition-transform hover:scale-105 focus:outline-none`}
          >
            <span
              className={`h-14 w-14 sm:h-16 sm:w-16 rounded-full shadow-lg transition-all ${
                isSelected ? 'ring-2 ring-sky-300 scale-110' : ''
              }`}
              style={{
                background: `radial-gradient(circle at 30% 30%, ${planet.atmosphereColor}, ${planet.primaryColor} 55%, ${planet.secondaryColor})`,
                boxShadow: `0 0 28px ${planet.primaryColor}66`,
              }}
            />
            <span className="rounded-lg px-2.5 py-1 text-xs font-medium text-white hud-glass-subtle">
              {planet.name[locale]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
