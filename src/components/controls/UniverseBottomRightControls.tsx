import { useEffect, useRef, type MutableRefObject } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Network,
  RotateCcw,
} from 'lucide-react';
import type { Locale, RuntimeTelemetrySnapshot } from '../../types/portfolio';

interface UniverseBottomRightControlsProps {
  locale: Locale;
  webglVersion: 'WebGL2' | 'WebGL' | '2D';
  showConstellations: boolean;
  isFlightMode?: boolean;
  isTouchFlight?: boolean;
  telemetryRef?: MutableRefObject<RuntimeTelemetrySnapshot>;
  onNudgeCamera: (deltaAzimuth: number, deltaPolar: number) => void;
  onFocusSun: () => void;
  onResetOverview: () => void;
  onToggleConstellations: () => void;
  onOpenTechnicalOverview: () => void;
}

export function UniverseBottomRightControls({
  locale,
  webglVersion,
  showConstellations,
  isFlightMode = false,
  isTouchFlight = false,
  telemetryRef,
  onNudgeCamera,
  onFocusSun,
  onResetOverview,
  onToggleConstellations,
  onOpenTechnicalOverview,
}: UniverseBottomRightControlsProps) {
  const telemetryTextRef = useRef<HTMLSpanElement>(null);

  // Zero-re-render 1Hz DOM textContent update directly via ref
  useEffect(() => {
    const updateLabel = () => {
      if (!telemetryTextRef.current) return;
      const snap = telemetryRef?.current;
      const fps = snap && snap.fps > 0 ? snap.fps : 60;
      const ver = snap?.webglVersion ?? webglVersion;
      telemetryTextRef.current.textContent = `${fps} FPS | ${ver} | Three.js`;
    };

    updateLabel();
    const id = window.setInterval(updateLabel, 1000);
    return () => window.clearInterval(id);
  }, [telemetryRef, webglVersion]);

  if (isFlightMode && isTouchFlight) {
    return null;
  }

  return (
    <div
      data-ui="true"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="pointer-events-none fixed bottom-3 sm:bottom-4 right-3 sm:right-6 z-10 flex flex-col items-end gap-2"
    >
      {/* Compact Square Directional D-Pad (Desktop & Tablet, hidden during Flight Mode) */}
      {!isFlightMode && (
        <div
          className="pointer-events-auto hidden sm:flex relative h-[92px] w-[92px] items-center justify-center rounded-2xl hud-glass"
          aria-label={
            locale === 'pt' ? 'Controles direcionais de câmera' : 'Directional camera controls'
          }
        >
          <button
            type="button"
            onClick={onResetOverview}
            className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-md border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white transition-colors"
            aria-label={locale === 'pt' ? 'Resetar para Visão Geral' : 'Reset to Overview'}
            title={locale === 'pt' ? 'Visão Geral' : 'Overview'}
          >
            <RotateCcw className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={() => onNudgeCamera(0, -0.14)}
            className="absolute top-1.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para cima' : 'Orbit camera up'}
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onNudgeCamera(0, 0.14)}
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para baixo' : 'Orbit camera down'}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onNudgeCamera(-0.22, 0)}
            className="absolute left-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para esquerda' : 'Orbit camera left'}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onNudgeCamera(0.22, 0)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para direita' : 'Orbit camera right'}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onFocusSun}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-900/75 hover:border-amber-300/60 transition-colors"
            aria-label={locale === 'pt' ? 'Centralizar no Sol' : 'Center on Sun'}
            title={locale === 'pt' ? 'Focar Sol' : 'Focus Sun'}
          >
            <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
          </button>
        </div>
      )}

      {/* Knowledge Constellations Pill Toggle */}
      <button
        type="button"
        role="switch"
        aria-checked={showConstellations}
        onClick={onToggleConstellations}
        className="pointer-events-auto inline-flex min-h-[44px] sm:min-h-0 items-center gap-2.5 rounded-xl px-3 py-2 sm:py-1.5 text-xs sm:text-[11px] font-medium text-[#f8fafc] hud-glass-subtle hover:border-sky-400/40 hover:text-white transition-colors"
      >
        <Network className="h-3.5 w-3.5 text-[#cbd5e1]" />
        <span className="hidden xl:inline">
          {locale === 'pt' ? 'Constelações de Conhecimento' : 'Knowledge Constellations'}
        </span>
        <span className="xl:hidden">{locale === 'pt' ? 'Constelações' : 'Constellations'}</span>
        <span
          className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
            showConstellations ? 'bg-sky-500/80' : 'bg-white/20'
          }`}
        >
          <span
            className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
              showConstellations ? 'translate-x-3.5' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>

      {/* Discrete Real Telemetry Footer (0 re-renders/sec via textContent ref) */}
      <button
        type="button"
        onClick={onOpenTechnicalOverview}
        className="pointer-events-auto font-mono text-[10px] tracking-wide text-slate-400 hover:text-sky-300 transition-colors"
        title={locale === 'pt' ? 'Abrir Technical Overview' : 'Open Technical Overview'}
      >
        <span ref={telemetryTextRef}>60 FPS | {webglVersion} | Three.js</span>
      </button>
    </div>
  );
}
