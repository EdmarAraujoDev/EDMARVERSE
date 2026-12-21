import type { MutableRefObject } from 'react';
import { AlertTriangle, Crosshair, ExternalLink, MessageCircle, Radio } from 'lucide-react';
import { celestialBodiesData, celestialBodiesMap } from '../../data/celestialBodies';
import { profileData } from '../../data/profile';
import type { CelestialBodyId, Locale } from '../../types/portfolio';

export interface FlightHudDomRefs {
  speedText: HTMLSpanElement | null;
  rpmText: HTMLSpanElement | null;
  rpmBarMask: HTMLDivElement | null;
  impactBanner: HTMLDivElement | null;
  solarVignette: HTMLDivElement | null;
  solarWarningBanner: HTMLDivElement | null;
  lockBox: HTMLDivElement | null;
  lockLabel: HTMLSpanElement | null;
  radarDots: Record<string, HTMLSpanElement | null>;
}

interface FlightFighterHudProps {
  locale: Locale;
  lockedBodyId: string | null;
  hudRefs: MutableRefObject<FlightHudDomRefs>;
  isTouchFlight?: boolean;
  isCinemaMode?: boolean;
}

export function FlightFighterHud({
  locale,
  lockedBodyId,
  hudRefs,
  isTouchFlight = false,
  isCinemaMode = false,
}: FlightFighterHudProps) {
  if (isCinemaMode) return null;

  const isVoyagerLocked = lockedBodyId === 'voyager';
  const lockedBody =
    !isVoyagerLocked && lockedBodyId
      ? celestialBodiesMap.get(lockedBodyId as CelestialBodyId)
      : undefined;

  return (
    <div
      data-ui="true"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      {/* Solar Critical Proximity Red Vignette (opacity controlled strictly via DOM ref) */}
      <div
        ref={(el) => {
          hudRefs.current.solarVignette = el;
        }}
        className="pointer-events-none fixed inset-0 opacity-0 transition-opacity duration-150"
        style={{
          boxShadow: 'inset 0 0 110px rgba(239, 68, 68, 0.72)',
          background:
            'radial-gradient(circle at center, transparent 58%, rgba(220, 38, 38, 0.24) 100%)',
        }}
      />

      {/* Blinking Critical Solar Temperature Warning Banner */}
      <div
        ref={(el) => {
          hudRefs.current.solarWarningBanner = el;
        }}
        className="pointer-events-none fixed left-1/2 top-[21%] -translate-x-1/2 opacity-0 transition-opacity duration-150 flex items-center gap-2 rounded-lg border border-rose-500/80 bg-[#1f070a]/92 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-rose-200 animate-pulse whitespace-nowrap"
      >
        <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
        <span>
          {locale === 'pt' ? 'ALERTA: TEMPERATURA CRÍTICA' : 'ALERT: CRITICAL SOLAR HEAT'}
        </span>
      </div>

      {/* Fixed Center Starfighter Reticle */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
        <div className="relative flex h-14 w-14 items-center justify-center">
          <span className="absolute left-0 top-1/2 h-[1px] w-3 -translate-y-1/2 bg-cyan-400/55" />
          <span className="absolute right-0 top-1/2 h-[1px] w-3 -translate-y-1/2 bg-cyan-400/55" />
          <span className="absolute top-0 left-1/2 h-3 w-[1px] -translate-x-1/2 bg-cyan-400/55" />
          <span className="absolute bottom-0 left-1/2 h-3 w-[1px] -translate-x-1/2 bg-cyan-400/55" />
          <span className="h-1.5 w-1.5 rounded-full border border-cyan-300/90 bg-cyan-300/30" />
        </div>
      </div>

      {/* 2D Tactical Green Orbital Radar (116px desktop, 100% CSS linear pulse, blips moved via translate3d) */}
      <div
        aria-label="Radar orbital 2D"
        className="pointer-events-none fixed bottom-[152px] right-3 md:right-auto md:bottom-[108px] md:left-6 h-[92px] w-[92px] md:h-[116px] md:w-[116px] rounded-full border border-[#22c55e]/70 overflow-hidden shadow-[0_0_16px_rgba(34,197,94,0.22)]"
        style={{ background: 'rgba(2, 18, 10, 0.75)' }}
      >
        {/* Center-outward linear GPU CSS pulse rings (zero JS/React overhead) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-full w-full rounded-full border border-[#4ade80] animate-radar-pulse"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-full w-full rounded-full border border-[#22c55e] animate-radar-pulse-delayed"
        />

        <span className="absolute left-1/2 top-1.5 -translate-x-1/2 font-mono text-[8px] md:text-[9px] font-bold tracking-[0.18em] text-[#4ade80]">
          RADAR
        </span>
        {/* Concentric range rings & crisp tactical crosshair */}
        <span className="absolute left-1/2 top-1/2 h-[66%] w-[66%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#22c55e]/35" />
        <span className="absolute left-1/2 top-1/2 h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#22c55e]/25" />
        <span className="absolute inset-x-2 top-1/2 h-[1px] bg-[#22c55e]/40" />
        <span className="absolute inset-y-2 left-1/2 w-[1px] bg-[#22c55e]/40" />

        {/* Player craft fixed at center */}
        <span
          className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4ade80]"
          style={{ boxShadow: '0 0 8px #4ade80' }}
        />

        {/* 10 Celestial Blips (100% green tactical palette) */}
        {celestialBodiesData.map((body) => (
          <span
            key={body.id}
            ref={(el) => {
              hudRefs.current.radarDots[body.id] = el;
            }}
            className={`absolute left-1/2 top-1/2 rounded-full will-change-transform ${
              body.id === 'sun'
                ? '-ml-[3.5px] -mt-[3.5px] h-[7px] w-[7px] bg-[#4ade80]'
                : '-ml-[2.5px] -mt-[2.5px] h-[5px] w-[5px] bg-[#22c55e]'
            }`}
            style={{
              boxShadow: body.id === 'sun' ? '0 0 6px #4ade80' : '0 0 4px rgba(34, 197, 94, 0.75)',
              transform: 'translate3d(0px, 0px, 0)',
            }}
          />
        ))}
        {/* Voyager Secret Blip */}
        <span
          ref={(el) => {
            hudRefs.current.radarDots.voyager = el;
          }}
          className="absolute left-1/2 top-1/2 -ml-[2.5px] -mt-[2.5px] h-[5px] w-[5px] rounded-full bg-[#4ade80] will-change-transform"
          style={{
            boxShadow: '0 0 5px #4ade80',
            transform: 'translate3d(0px, 0px, 0)',
          }}
        />
      </div>

      {/* Bottom-Center Numeric Speed (KM/H) + RPM + Dynamic Gradient Bar (zero blur, zero setState) */}
      <div
        className="fixed left-1/2 -translate-x-1/2 flex flex-col items-center text-center font-mono"
        style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)' }}
      >
        <div className="flex items-baseline gap-1 sm:gap-1.5">
          <span
            ref={(el) => {
              hudRefs.current.speedText = el;
            }}
            className="text-base sm:text-2xl font-bold leading-none tracking-[0.08em] sm:tracking-[0.12em] text-cyan-300 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]"
          >
            00.000
          </span>
          <span className="text-[9px] sm:text-[10px] font-semibold tracking-[0.12em] sm:tracking-[0.16em] text-cyan-300/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            KM/H
          </span>
        </div>
        <span
          ref={(el) => {
            hudRefs.current.rpmText = el;
          }}
          className="mt-1 text-[9px] sm:text-[10px] font-semibold leading-none tracking-[0.14em] sm:tracking-[0.18em] text-amber-300/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]"
        >
          0800 RPM
        </span>
        <div
          aria-hidden="true"
          className="relative mt-1.5 h-1.5 w-24 sm:w-44 overflow-hidden rounded-full border border-white/15 bg-slate-950/90"
        >
          <div
            className="h-full w-full"
            style={{
              background: 'linear-gradient(90deg, #22c55e 0%, #eab308 55%, #ef4444 100%)',
            }}
          />
          <div
            ref={(el) => {
              hudRefs.current.rpmBarMask = el;
            }}
            className="absolute inset-0 bg-slate-950/95"
            style={{
              transformOrigin: 'right center',
              transform: 'scaleX(1)',
            }}
          />
        </div>
      </div>

      {/* Centered Tactical Impact Alert (toggled solely via opacity DOM ref, zero blur) */}
      <div
        ref={(el) => {
          hudRefs.current.impactBanner = el;
        }}
        className="fixed left-1/2 top-[28%] -translate-x-1/2 opacity-0 transition-opacity duration-150 rounded-lg border border-amber-400/70 px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.18em] text-amber-200 whitespace-nowrap"
        style={{ background: 'rgba(12, 8, 6, 0.88)' }}
      >
        {locale === 'pt'
          ? 'IMPACTO DETECTADO — REPOSICIONANDO...'
          : 'IMPACT DETECTED — REPOSITIONING...'}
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

      {/* Voyager Easter Egg Secret Lock Panel */}
      {isVoyagerLocked && (
        <aside
          aria-label="Sonda Voyager"
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto fixed inset-x-3 top-[114px] md:inset-x-auto md:right-6 md:top-[74px] md:w-[328px] rounded-xl border border-emerald-400/50 p-3 md:p-3.5"
          style={{ background: 'rgba(5, 16, 20, 0.88)' }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-emerald-400/25 pb-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-300">
              <Radio className="h-3.5 w-3.5 text-emerald-400" />
              <span>EASTER EGG • VOYAGER</span>
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <h3 className="mt-2 font-display text-xs md:text-sm font-bold text-white">
            {locale === 'pt'
              ? 'SONDA VOYAGER DETECTADA — Sinal direto para Edmar Araújo'
              : 'VOYAGER PROBE DETECTED — Direct link to Edmar Araújo'}
          </h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {profileData.links.whatsapp && (
              <a
                href={profileData.links.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30"
              >
                <MessageCircle className="h-3 w-3" />
                <span>WhatsApp</span>
              </a>
            )}
            <a
              href={profileData.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/25"
            >
              <ExternalLink className="h-3 w-3" />
              <span>LinkedIn</span>
            </a>
          </div>
          <div className="hidden md:block mt-2 border-t border-white/10 pt-1.5 font-mono text-[10px] font-semibold text-emerald-300">
            {isTouchFlight
              ? locale === 'pt'
                ? 'Toque em [ABRIR] para ver contatos'
                : 'Tap [OPEN] for contacts'
              : locale === 'pt'
                ? 'Pressione [F] para abrir contatos'
                : 'Press [F] to open contacts'}
          </div>
        </aside>
      )}

      {/* Right-Side Desktop / Compact Top Mobile Target Telemetry Panel */}
      {lockedBody && (
        <aside
          aria-label={lockedBody.name[locale]}
          className="fixed inset-x-3 top-[114px] md:inset-x-auto md:right-6 md:top-[74px] md:w-[318px] rounded-xl border border-cyan-400/40 p-2.5 md:p-3.5"
          style={{ background: 'rgba(5, 12, 22, 0.78)' }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-cyan-400/20 pb-1.5 md:pb-2">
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

          <h3 className="mt-1.5 md:mt-2 font-display text-xs md:text-sm font-bold tracking-wide text-white truncate">
            {lockedBody.name[locale].toUpperCase()} —{' '}
            {lockedBody.sectionTitle[locale].toUpperCase()}
          </h3>

          <p className="mt-1 md:mt-1.5 text-[11px] md:text-xs leading-snug md:leading-relaxed text-slate-200 line-clamp-2 md:line-clamp-3">
            {lockedBody.description[locale]}
          </p>

          <div className="hidden md:block mt-2.5 border-t border-white/10 pt-2 font-mono text-[10px] font-semibold tracking-wider text-cyan-300">
            {isTouchFlight
              ? locale === 'pt'
                ? 'Toque em [ABRIR] para ver detalhes'
                : 'Tap [OPEN] to view details'
              : locale === 'pt'
                ? 'Pressione [F] para abrir detalhes'
                : 'Press [F] to open details'}
          </div>
        </aside>
      )}
    </div>
  );
}
