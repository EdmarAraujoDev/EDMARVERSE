import type { MutableRefObject } from 'react';
import { Crosshair } from 'lucide-react';
import { celestialBodiesMap } from '../../data/celestialBodies';
import type { CelestialBodyId, Locale } from '../../types/portfolio';

export interface FlightHudDomRefs {
  speedText: HTMLSpanElement | null;
  speedBar: HTMLDivElement | null;
  boostTag: HTMLSpanElement | null;
  lockBox: HTMLDivElement | null;
  lockLabel: HTMLSpanElement | null;
}

interface FlightFighterHudProps {
  locale: Locale;
  lockedBodyId: CelestialBodyId | null;
  hudRefs: MutableRefObject<FlightHudDomRefs>;
}

export function FlightFighterHud({ locale, lockedBodyId, hudRefs }: FlightFighterHudProps) {
  const lockedBody = lockedBodyId ? celestialBodiesMap.get(lockedBodyId) : undefined;

  return (
    <div
      data-ui="true"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      {/* Fixed Center Starfighter Reticle */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
        <div className="relative flex h-14 w-14 items-center justify-center">
          {/* Thin Outer Arcs */}
          <span className="absolute left-0 top-1/2 h-[1px] w-3 -translate-y-1/2 bg-cyan-400/55" />
          <span className="absolute right-0 top-1/2 h-[1px] w-3 -translate-y-1/2 bg-cyan-400/55" />
          <span className="absolute top-0 left-1/2 h-3 w-[1px] -translate-x-1/2 bg-cyan-400/55" />
          <span className="absolute bottom-0 left-1/2 h-3 w-[1px] -translate-x-1/2 bg-cyan-400/55" />
          {/* Center Pip */}
          <span className="h-1.5 w-1.5 rounded-full border border-cyan-300/90 bg-cyan-300/30" />
        </div>
      </div>

      {/* Dynamic 2D Target Lock Brackets ([ ]) updated solely via transform: translate3d */}
      <div
        ref={(el) => {
          hudRefs.current.lockBox = el;
        }}
        className="fixed left-0 top-0 h-16 w-16 opacity-0 transition-opacity duration-150 will-change-transform"
        style={{ transform: 'translate3d(0px, 0px, 0px) translate(-50%, -50%)' }}
      >
        <span className="absolute left-0 top-0 h-3.5 w-3.5 border-l-2 border-t-2 border-amber-400" />
        <span className="absolute right-0 top-0 h-3.5 w-3.5 border-r-2 border-t-2 border-amber-400" />
        <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-amber-400" />
        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-amber-400" />
        <div
          className="absolute left-1/2 top-full mt-1.5 -translate-x-1/2 flex items-center justify-center rounded border border-amber-400/50 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-amber-200 whitespace-nowrap"
          style={{ background: 'rgba(5, 12, 22, 0.82)' }}
        >
          <span
            ref={(el) => {
              hudRefs.current.lockLabel = el;
            }}
          >
            TARGET • 000u
          </span>
        </div>
      </div>

      {/* Tactical Cockpit Speedometer (bottom-left above key guide, zero setState) */}
      <div
        className="fixed bottom-[60px] left-3 sm:left-6 w-[210px] rounded-xl border border-cyan-400/35 px-3 py-2"
        style={{ background: 'rgba(5, 12, 22, 0.78)' }}
      >
        <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
          <span
            ref={(el) => {
              hudRefs.current.speedText = el;
            }}
            className="font-bold tracking-wider text-cyan-200"
          >
            VEL 000 KM/S
          </span>
          <span
            ref={(el) => {
              hudRefs.current.boostTag = el;
            }}
            className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-widest text-amber-300 opacity-30"
          >
            BOOST
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/90 border border-white/10">
          <div
            ref={(el) => {
              hudRefs.current.speedBar = el;
            }}
            className="h-full w-full origin-left bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-400 will-change-transform"
            style={{ transform: 'scaleX(0.02)' }}
          />
        </div>
      </div>

      {/* Right-Side Target Telemetry Description Panel (updates React state ONLY on locked ID change) */}
      {lockedBody && (
        <aside
          aria-label={lockedBody.name[locale]}
          className="fixed right-3 sm:right-6 top-[74px] w-[275px] sm:w-[318px] rounded-xl border border-cyan-400/40 p-3.5"
          style={{ background: 'rgba(5, 12, 22, 0.78)' }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-cyan-400/20 pb-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
              <Crosshair className="h-3 w-3 text-amber-400" />
              <span>{locale === 'pt' ? 'ALVO TRAVADO' : 'TARGET LOCKED'}</span>
            </span>
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: lockedBody.primaryColor,
                boxShadow: `0 0 8px ${lockedBody.atmosphereColor}`,
              }}
            />
          </div>

          <h3 className="mt-2 font-display text-xs sm:text-sm font-bold tracking-wide text-white">
            {lockedBody.name[locale].toUpperCase()} —{' '}
            {lockedBody.sectionTitle[locale].toUpperCase()}
          </h3>

          <p className="mt-1.5 text-[11px] sm:text-xs leading-relaxed text-slate-200 line-clamp-3">
            {lockedBody.description[locale]}
          </p>

          <div className="mt-2.5 border-t border-white/10 pt-2 font-mono text-[10px] font-semibold tracking-wider text-cyan-300">
            {locale === 'pt' ? 'Pressione [F] para abrir detalhes' : 'Press [F] to open details'}
          </div>
        </aside>
      )}
    </div>
  );
}
