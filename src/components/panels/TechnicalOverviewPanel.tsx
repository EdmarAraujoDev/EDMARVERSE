import { useEffect, useState, type MutableRefObject } from 'react';
import { motion } from 'framer-motion';
import { Cpu, ExternalLink, Github, Layers, Shield, X } from 'lucide-react';
import type { UniversePerformanceProfile } from '../../hooks/useUniversePerformance';
import { profileData } from '../../data/profile';
import { uiStrings } from '../../data/i18n';
import type { Locale, RuntimeTelemetrySnapshot } from '../../types/portfolio';

interface TechnicalOverviewPanelProps {
  locale: Locale;
  perf: UniversePerformanceProfile;
  telemetryRef?: MutableRefObject<RuntimeTelemetrySnapshot>;
  onClose: () => void;
}

export function TechnicalOverviewPanel({
  locale,
  perf,
  telemetryRef,
  onClose,
}: TechnicalOverviewPanelProps) {
  const strings = uiStrings[locale];
  const [snapshot, setSnapshot] = useState<RuntimeTelemetrySnapshot>(
    () =>
      telemetryRef?.current ?? {
        fps: 60,
        calls: 0,
        triangles: 0,
        textures: 0,
        dpr: perf.maxPixelRatio,
        webglVersion: perf.webglSupported ? 'WebGL2' : '2D',
      },
  );

  useEffect(() => {
    const refresh = () => {
      if (telemetryRef?.current) {
        setSnapshot({ ...telemetryRef.current });
      }
    };
    refresh();
    const id = window.setInterval(refresh, 1000);
    return () => window.clearInterval(id);
  }, [telemetryRef]);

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
        aria-label={locale === 'pt' ? 'Visão Técnica do Projeto' : 'Technical Overview'}
        className="pointer-events-auto flex h-full max-h-full w-full max-w-[780px] flex-col rounded-3xl hud-glass overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
              <Cpu className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                Technical Overview
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {locale === 'pt'
                  ? 'Arquitetura, Assets & Performance'
                  : 'Architecture, Assets & Performance'}
              </h2>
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

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Verified Stack */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Layers className="h-4 w-4" />
              <span>{locale === 'pt' ? 'Stack Real do Projeto' : 'Verified Stack'}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 text-xs text-slate-200">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <strong className="text-white">Frontend:</strong> React 18.3 · TypeScript 5.7
                (strict) · Tailwind CSS 3.4 · Framer Motion 11
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <strong className="text-white">WebGL / 3D:</strong> Three.js 0.170 · React Three
                Fiber 8 · @react-three/drei 9
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <strong className="text-white">Build & QA:</strong> Vite 5 · Vitest + Testing
                Library · ESLint 9 · Prettier 3
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <strong className="text-white">Assets 3D:</strong> glTF 2.0 (10 astros + MiniRocket
                sob demanda)
              </div>
            </div>
          </div>

          {/* Architecture & Assets Management */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
              <Shield className="h-4 w-4" />
              <span>
                {locale === 'pt'
                  ? 'Otimizações Aplicadas (60 FPS Target)'
                  : 'Applied Optimizations (60 FPS Target)'}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
              <li>
                • <strong className="text-white">Zero GPU Readback:</strong> Remoção integral de{' '}
                <code>backdrop-filter</code> na HUD, sem pós-processamento (Bloom) e sem mapas de
                sombra (<code>shadowMap.enabled = false</code>).
              </li>
              <li>
                • <strong className="text-white">Proxy Raycasting (32ms):</strong> Raycaster
                centralizado apenas em 10 hitboxes invisíveis <code>8×8</code> (desligado durante
                arraste de câmera e Modo Foguete).
              </li>
              <li>
                • <strong className="text-white">Draw Calls Consolidados:</strong> Órbitas
                unificadas em 1 <code>&lt;lineSegments&gt;</code>, skybox com{' '}
                <code>matrixAutoUpdate = false</code>, pool fixo de 12 lasers e 12 colecionáveis em{' '}
                <code>InstancedMesh</code>.
              </li>
              <li>
                • <strong className="text-white">DPR Adaptativo & Memória:</strong> Clamp rígido (
                <code>1.5</code> desktop / <code>1.0</code> mobile) com queda automática para{' '}
                <code>1.0</code> se FPS &lt; 40; pausa em aba oculta e <code>dispose()</code>{' '}
                completo.
              </li>
            </ul>
          </div>

          {/* Real Measured Renderer Telemetry */}
          <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-200">
              {locale === 'pt'
                ? 'Telemetria Real do Renderer (renderer.info)'
                : 'Live Renderer Telemetry (renderer.info)'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">FPS</div>
                <div className="font-mono font-semibold text-white">{snapshot.fps} FPS</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">Draw Calls</div>
                <div className="font-mono font-semibold text-white">{snapshot.calls}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">Triângulos</div>
                <div className="font-mono font-semibold text-white">
                  {snapshot.triangles.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">Texturas</div>
                <div className="font-mono font-semibold text-white">{snapshot.textures}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">DPR Atual</div>
                <div className="font-mono font-semibold text-white">{snapshot.dpr}</div>
              </div>
            </div>
          </div>

          {/* Repository Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-200">
              <Github className="h-4 w-4 text-sky-400" />
              <span>EdmarAraujoDev/EDMARVERSE</span>
            </div>
            <a
              href={`${profileData.links.github}/EDMARVERSE`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-500/25 transition-colors"
            >
              <span>{strings.viewRepo}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
