import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Network,
  RotateCcw,
} from 'lucide-react';
import type { Locale } from '../../types/portfolio';

interface UniverseBottomRightControlsProps {
  locale: Locale;
  webglVersion: 'WebGL2' | 'WebGL' | '2D';
  showConstellations: boolean;
  isFlightMode?: boolean;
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
  onNudgeCamera,
  onFocusSun,
  onResetOverview,
  onToggleConstellations,
  onOpenTechnicalOverview,
}: UniverseBottomRightControlsProps) {
  const [fps, setFps] = useState<number>(60);

  // Lightweight live FPS sampler (updates text once every ~1000ms)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof performance === 'undefined') return;
    let frames = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const sample = (now: number) => {
      frames += 1;
      const elapsed = now - lastTime;
      if (elapsed >= 1000) {
        setFps(Math.min(144, Math.max(1, Math.round((frames * 1000) / elapsed))));
        frames = 0;
        lastTime = now;
      }
      rafId = window.requestAnimationFrame(sample);
    };

    rafId = window.requestAnimationFrame(sample);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="fixed bottom-3 sm:bottom-4 right-3 sm:right-6 z-30 flex flex-col items-end gap-2"
    >
      {/* Compact Square Directional D-Pad (Desktop & Tablet, hidden during Flight Mode) */}
      {!isFlightMode && (
        <div
          className="hidden sm:flex relative h-[92px] w-[92px] items-center justify-center rounded-2xl hud-glass"
          aria-label={
            locale === 'pt' ? 'Controles direcionais de câmera' : 'Directional camera controls'
          }
        >
          {/* Top-left Reset Overview */}
          <button
            type="button"
            onClick={onResetOverview}
            className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-md border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white transition-colors"
            aria-label={locale === 'pt' ? 'Resetar para Visão Geral' : 'Reset to Overview'}
            title={locale === 'pt' ? 'Visão Geral' : 'Overview'}
          >
            <RotateCcw className="h-3 w-3" />
          </button>

          {/* Up */}
          <button
            type="button"
            onClick={() => onNudgeCamera(0, -0.14)}
            className="absolute top-1.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para cima' : 'Orbit camera up'}
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>

          {/* Down */}
          <button
            type="button"
            onClick={() => onNudgeCamera(0, 0.14)}
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para baixo' : 'Orbit camera down'}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {/* Left */}
          <button
            type="button"
            onClick={() => onNudgeCamera(-0.22, 0)}
            className="absolute left-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para esquerda' : 'Orbit camera left'}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          {/* Right */}
          <button
            type="button"
            onClick={() => onNudgeCamera(0.22, 0)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-300 hover:text-white"
            aria-label={locale === 'pt' ? 'Orbitar câmera para direita' : 'Orbit camera right'}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          {/* Center Sun Focus Button */}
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
        className="inline-flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[11px] font-medium text-slate-200 hud-glass-subtle hover:border-sky-400/40 hover:text-white transition-colors"
      >
        <Network className="h-3.5 w-3.5 text-slate-300" />
        <span className="hidden sm:inline">
          {locale === 'pt' ? 'Constelações de Conhecimento' : 'Knowledge Constellations'}
        </span>
        <span className="sm:hidden">{locale === 'pt' ? 'Constelações' : 'Constellations'}</span>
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

      {/* Discrete Real Telemetry Footer (Click opens Technical Overview) */}
      <button
        type="button"
        onClick={onOpenTechnicalOverview}
        className="font-mono text-[10px] tracking-wide text-slate-400 hover:text-sky-300 transition-colors"
        title={locale === 'pt' ? 'Abrir Technical Overview' : 'Open Technical Overview'}
      >
        {fps} FPS | {webglVersion} | Three.js
      </button>
    </div>
  );
}
