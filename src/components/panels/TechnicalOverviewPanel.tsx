import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, ExternalLink, Github, Layers, Shield, X } from 'lucide-react';
import type { UniversePerformanceProfile } from '../../hooks/useUniversePerformance';
import { profileData } from '../../data/profile';
import { uiStrings } from '../../data/i18n';
import type { Locale } from '../../types/portfolio';

interface TechnicalOverviewPanelProps {
  locale: Locale;
  perf: UniversePerformanceProfile;
  onClose: () => void;
}

export function TechnicalOverviewPanel({ locale, perf, onClose }: TechnicalOverviewPanelProps) {
  const strings = uiStrings[locale];
  const [measuredFps, setMeasuredFps] = useState<number | null>(null);

  // Measure real runtime FPS over a short sampling window only while panel is open
  useEffect(() => {
    if (typeof window === 'undefined' || typeof performance === 'undefined') return;
    let frames = 0;
    let rafId = 0;
    const start = performance.now();

    const tick = () => {
      frames += 1;
      const elapsed = performance.now() - start;
      if (elapsed >= 600) {
        setMeasuredFps(Math.round((frames * 1000) / elapsed));
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-3 top-20 bottom-24 md:inset-x-6 md:bottom-[120px] z-30 flex items-center justify-center">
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
                <strong className="text-white">Assets 3D:</strong> glTF 2.0 (scene.gltf + scene.bin
                + 12 PNGs, CC0 1.0)
              </div>
            </div>
          </div>

          {/* Architecture & Assets Management */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
              <Shield className="h-4 w-4" />
              <span>
                {locale === 'pt'
                  ? 'Arquitetura 3D & Otimizações Aplicadas'
                  : '3D Architecture & Applied Optimizations'}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
              <li>
                • <strong className="text-white">10 Corpos Celestes Centralizados:</strong> Sol, 8
                planetas e Lua (orbitando a Terra) definidos em <code>celestialBodies.ts</code> com
                normalização única em <code>solarModels.ts</code>.
              </li>
              <li>
                • <strong className="text-white">Loop Único de Animação:</strong> Atualização
                orbital centralizada em um único <code>useFrame</code> com <code>deltaTime</code>{' '}
                limitado (≤ 50 ms) e zero alocações <code>Vector3</code> por quadro.
              </li>
              <li>
                • <strong className="text-white">Câmera & Raycasting:</strong> Máquina de estados
                (overview | hovered | transitioning | selected), proteção anti-clipping, hitboxes
                leves em esfera e isolamento completo entre UI HTML e Canvas.
              </li>
              <li>
                • <strong className="text-white">Ciclo de Memória & Render:</strong>{' '}
                <code>dispose()</code> explícito de geometrias, materiais, texturas e cache glTF;
                pausa automática em aba inativa (<code>visibilitychange</code>); constelações
                consolidadas em um único <code>&lt;lineSegments&gt;</code> sem{' '}
                <code>backdrop-filter</code> sobre o WebGL.
              </li>
            </ul>
          </div>

          {/* Real Measured Runtime Telemetry (Never Estimated) */}
          <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-200">
              {locale === 'pt'
                ? 'Parâmetros Medidos em Execução (Tempo Real)'
                : 'Live Measured Runtime Parameters'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">Viewport</div>
                <div className="font-mono font-semibold text-white">{perf.viewport}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">DPR Clamp</div>
                <div className="font-mono font-semibold text-white">
                  [{perf.dpr[0]}, {perf.dpr[1]}]
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">WebGL</div>
                <div className="font-mono font-semibold text-white">
                  {perf.webglSupported ? 'Active' : '2D Fallback'}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2">
                <div className="text-[10px] text-slate-400">FPS (600ms sample)</div>
                <div className="font-mono font-semibold text-white">
                  {measuredFps !== null ? `${measuredFps} FPS` : '...'}
                </div>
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
