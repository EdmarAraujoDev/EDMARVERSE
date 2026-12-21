import { useEffect, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Camera,
  Crosshair,
  Flame,
  LogOut,
  RotateCcw,
  RotateCw,
  Zap,
} from 'lucide-react';
import { celestialBodiesMap } from '../../data/celestialBodies';
import type { CelestialBodyId, Locale } from '../../types/portfolio';

export interface TouchFlightInputState {
  /** Normalized yaw axis [-1..1]: negative = turn left, positive = turn right */
  joyX: number;
  /** Normalized pitch axis [-1..1]: positive = climb up, negative = dive down */
  joyY: number;
  turbo: boolean;
  fire: boolean;
  firePending: boolean;
  superBeamPending?: boolean;
  rollRequest: -1 | 0 | 1;
}

interface MobileFlightControlsProps {
  locale: Locale;
  lockedBodyId: string | null;
  isCockpitCam?: boolean;
  touchInputRef: MutableRefObject<TouchFlightInputState>;
  onOpenLockedBody: (bodyId: string) => void;
  onToggleCamera?: () => void;
  onExitFlight: () => void;
}

const JOYSTICK_DEADZONE = 0.1;
const JOYSTICK_MAX_RADIUS = 34;

function applyDeadzone(raw: number): number {
  const absVal = Math.abs(raw);
  if (absVal <= JOYSTICK_DEADZONE) return 0;
  const scaled = (absVal - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE);
  return Math.sign(raw) * Math.min(1, scaled);
}

export function MobileFlightControls({
  locale,
  lockedBodyId,
  isCockpitCam = false,
  touchInputRef,
  onOpenLockedBody,
  onToggleCamera,
  onExitFlight,
}: MobileFlightControlsProps) {
  const knobRef = useRef<HTMLDivElement | null>(null);
  const turboBtnRef = useRef<HTMLButtonElement | null>(null);
  const laserBtnRef = useRef<HTMLButtonElement | null>(null);

  const joyPointerIdRef = useRef<number | null>(null);
  const turboPointerIdRef = useRef<number | null>(null);
  const laserPointerIdRef = useRef<number | null>(null);
  const joyMetricsRef = useRef({ cx: 0, cy: 0 });

  useEffect(() => {
    const input = touchInputRef.current;
    return () => {
      input.joyX = 0;
      input.joyY = 0;
      input.turbo = false;
      input.fire = false;
      input.firePending = false;
      input.superBeamPending = false;
      input.rollRequest = 0;
    };
  }, [touchInputRef]);

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
    const { cx, cy } = joyMetricsRef.current;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > JOYSTICK_MAX_RADIUS && dist > 0) {
      const inv = JOYSTICK_MAX_RADIUS / dist;
      dx *= inv;
      dy *= inv;
    }

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }

    const normX = applyDeadzone(dx / JOYSTICK_MAX_RADIUS);
    const normY = applyDeadzone(-dy / JOYSTICK_MAX_RADIUS);
    touchInputRef.current.joyX = normX;
    touchInputRef.current.joyY = normY;
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    touchInputRef.current.joyX = 0;
    touchInputRef.current.joyY = 0;
    if (knobRef.current) {
      knobRef.current.style.transition = 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)';
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  const handleJoystickPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    event.preventDefault();
    if (joyPointerIdRef.current !== null) return;

    joyPointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic PointerEvents without active pointer capture support
    }

    const rect = event.currentTarget.getBoundingClientRect();
    joyMetricsRef.current.cx = rect.left + rect.width * 0.5;
    joyMetricsRef.current.cy = rect.top + rect.height * 0.5;

    if (knobRef.current) {
      knobRef.current.style.transition = 'none';
    }
    updateJoystickFromClient(event.clientX, event.clientY);
  };

  const handleJoystickPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== event.pointerId) return;
    event.stopPropagation();
    updateJoystickFromClient(event.clientX, event.clientY);
  };

  const handleJoystickPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== event.pointerId) return;
    event.stopPropagation();
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore synthetic cleanup errors
    }
    resetJoystick();
  };

  const handleTurboPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    if (turboPointerIdRef.current !== null) return;

    turboPointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic capture error
    }
    touchInputRef.current.turbo = true;
    if (turboBtnRef.current) {
      turboBtnRef.current.style.borderColor = 'rgba(249, 115, 22, 0.95)';
      turboBtnRef.current.style.backgroundColor = 'rgba(249, 115, 22, 0.34)';
    }
  };

  const handleTurboPointerEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (turboPointerIdRef.current !== event.pointerId) return;
    event.stopPropagation();
    turboPointerIdRef.current = null;
    touchInputRef.current.turbo = false;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore synthetic capture error
    }
    if (turboBtnRef.current) {
      turboBtnRef.current.style.borderColor = 'rgba(245, 158, 11, 0.5)';
      turboBtnRef.current.style.backgroundColor = 'rgba(12, 16, 28, 0.86)';
    }
  };

  const handleLaserPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    if (laserPointerIdRef.current !== null) return;

    laserPointerIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic capture error
    }
    touchInputRef.current.fire = true;
    touchInputRef.current.firePending = true;
    if (laserBtnRef.current) {
      laserBtnRef.current.style.borderColor = 'rgba(34, 211, 238, 0.95)';
      laserBtnRef.current.style.backgroundColor = 'rgba(14, 116, 144, 0.42)';
    }
  };

  const handleLaserPointerEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (laserPointerIdRef.current !== event.pointerId) return;
    event.stopPropagation();
    laserPointerIdRef.current = null;
    touchInputRef.current.fire = false;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore synthetic capture error
    }
    if (laserBtnRef.current) {
      laserBtnRef.current.style.borderColor = 'rgba(34, 211, 238, 0.5)';
      laserBtnRef.current.style.backgroundColor = 'rgba(8, 13, 26, 0.86)';
    }
  };

  const isVoyager = lockedBodyId === 'voyager';
  const lockedBody =
    !isVoyager && lockedBodyId
      ? celestialBodiesMap.get(lockedBodyId as CelestialBodyId)
      : undefined;

  return (
    <div
      data-ui="true"
      className="pointer-events-none fixed inset-0 z-20 select-none"
      style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {/* Top-Right Compact CAM & SAIR Buttons (replaces C & ESC on touch devices) */}
      <div className="pointer-events-none fixed right-3 top-[68px] z-30 flex items-center gap-1.5">
        {onToggleCamera && (
          <button
            type="button"
            data-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onToggleCamera}
            aria-pressed={isCockpitCam}
            aria-label={locale === 'pt' ? 'Alternar câmera Cockpit / Terceira Pessoa' : 'Toggle Cockpit Cam'}
            className={`pointer-events-auto inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] transition-colors ${
              isCockpitCam
                ? 'border-sky-400/75 bg-sky-500/25 text-white'
                : 'border-white/15 bg-[#080d1a]/90 text-slate-200 hover:border-sky-400/55'
            }`}
            style={{ touchAction: 'none' }}
          >
            <Camera className="h-3.5 w-3.5 text-sky-300" />
            <span>CAM</span>
          </button>
        )}

        <button
          type="button"
          data-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onExitFlight}
          aria-label={locale === 'pt' ? 'Sair do Modo Foguete' : 'Exit Rocket Mode'}
          className="pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-400/50 bg-[#1a0a10]/90 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-rose-200 hover:border-rose-300 hover:text-white active:scale-95 transition-transform"
          style={{ touchAction: 'none' }}
        >
          <LogOut className="h-3.5 w-3.5 text-rose-300" />
          <span>{locale === 'pt' ? 'SAIR' : 'EXIT'}</span>
        </button>
      </div>

      {/* Bottom-Left Multi-Touch Virtual Joystick (~110px base, 46px GPU-transformed knob) */}
      <div
        role="application"
        aria-label={locale === 'pt' ? 'Joystick de direção do foguete' : 'Rocket steering joystick'}
        onPointerDown={handleJoystickPointerDown}
        onPointerMove={handleJoystickPointerMove}
        onPointerUp={handleJoystickPointerEnd}
        onPointerCancel={handleJoystickPointerEnd}
        onLostPointerCapture={handleJoystickPointerEnd}
        className="pointer-events-auto fixed left-3 sm:left-5 flex h-[110px] w-[110px] items-center justify-center rounded-full border border-cyan-400/45 bg-[#050c16]/82 shadow-[0_0_24px_rgba(34,211,238,0.12)]"
        style={{
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-[52px] w-[52px] rounded-full border border-amber-400/20"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 right-2.5 top-1/2 h-[1px] -translate-y-1/2 bg-cyan-400/15"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 bottom-2.5 left-1/2 w-[1px] -translate-x-1/2 bg-cyan-400/15"
        />

        <div
          ref={knobRef}
          aria-hidden="true"
          className="pointer-events-none flex h-[46px] w-[46px] items-center justify-center rounded-full border-2 border-cyan-300/85 bg-cyan-400/25 shadow-[0_0_16px_rgba(34,211,238,0.35)] will-change-transform"
          style={{ transform: 'translate3d(0px, 0px, 0)' }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
        </div>
      </div>

      {/* Bottom-Right Ergonomic Action Buttons (ABRIR contextual + Barrel Roll L/R + TURBO + LASER) */}
      <div
        className="pointer-events-none fixed right-3 sm:right-5 flex flex-col items-end gap-1.5"
        style={{
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
          touchAction: 'none',
        }}
      >
        {(lockedBody || isVoyager) && (
          <button
            type="button"
            data-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onOpenLockedBody(lockedBody?.id ?? 'voyager')}
            aria-label={
              isVoyager
                ? locale === 'pt'
                  ? 'Abrir contato direto da Sonda Voyager'
                  : 'Open Voyager direct contact'
                : locale === 'pt'
                  ? `Abrir detalhes de ${lockedBody!.name.pt}`
                  : `Open details for ${lockedBody!.name.en}`
            }
            className="pointer-events-auto inline-flex min-h-[56px] min-w-[122px] items-center justify-center gap-1.5 rounded-2xl border border-amber-400/85 bg-amber-500/25 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.3)] active:scale-95 transition-transform"
            style={{ touchAction: 'none' }}
          >
            <Crosshair className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{locale === 'pt' ? 'ABRIR' : 'OPEN'}</span>
          </button>
        )}

        {/* Discrete 360° Barrel Roll dodge triggers */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-ui="true"
            onPointerDown={(e) => {
              e.stopPropagation();
              touchInputRef.current.rollRequest = -1;
            }}
            aria-label="Barrel Roll Esquerda"
            className="pointer-events-auto flex h-7 w-[58px] items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#080d1a]/86 font-mono text-[9px] font-semibold text-slate-200 active:scale-95"
            style={{ touchAction: 'none' }}
          >
            <RotateCcw className="h-3 w-3 text-cyan-300" />
            <span>Q</span>
          </button>
          <button
            type="button"
            data-ui="true"
            onPointerDown={(e) => {
              e.stopPropagation();
              touchInputRef.current.rollRequest = 1;
            }}
            aria-label="Barrel Roll Direita"
            className="pointer-events-auto flex h-7 w-[58px] items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#080d1a]/86 font-mono text-[9px] font-semibold text-slate-200 active:scale-95"
            style={{ touchAction: 'none' }}
          >
            <RotateCw className="h-3 w-3 text-cyan-300" />
            <span>E</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-ui="true"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              touchInputRef.current.superBeamPending = true;
            }}
            aria-label={locale === 'pt' ? 'Disparar Super Raio-X' : 'Fire Super Ray Beam'}
            className="pointer-events-auto flex min-h-[58px] min-w-[54px] flex-col items-center justify-center gap-1 rounded-2xl border border-sky-400/60 bg-[#07152a]/88 px-2 py-2 font-mono text-[9px] font-bold uppercase tracking-wider text-sky-200 select-none active:scale-95"
            style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
          >
            <Zap className="h-4 w-4 text-sky-300 pointer-events-none" />
            <span className="pointer-events-none">RAIO-X</span>
          </button>

          <button
            ref={turboBtnRef}
            type="button"
            data-ui="true"
            onPointerDown={handleTurboPointerDown}
            onPointerUp={handleTurboPointerEnd}
            onPointerCancel={handleTurboPointerEnd}
            onLostPointerCapture={handleTurboPointerEnd}
            aria-label={locale === 'pt' ? 'Segurar para Turbo Warp' : 'Hold for Turbo Warp'}
            className="pointer-events-auto flex min-h-[58px] min-w-[58px] flex-col items-center justify-center gap-1 rounded-2xl border border-amber-500/50 bg-[#0c101c]/86 px-2.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-200 select-none"
            style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
          >
            <Flame className="h-4 w-4 text-amber-400 pointer-events-none" />
            <span className="pointer-events-none">TURBO</span>
          </button>

          <button
            ref={laserBtnRef}
            type="button"
            data-ui="true"
            onPointerDown={handleLaserPointerDown}
            onPointerUp={handleLaserPointerEnd}
            onPointerCancel={handleLaserPointerEnd}
            onLostPointerCapture={handleLaserPointerEnd}
            aria-label={locale === 'pt' ? 'Disparar Laser' : 'Fire Laser'}
            className="pointer-events-auto flex min-h-[58px] min-w-[58px] flex-col items-center justify-center gap-1 rounded-2xl border border-cyan-500/50 bg-[#080d1a]/86 px-2.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-200 select-none"
            style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
          >
            <Zap className="h-4 w-4 text-cyan-300 pointer-events-none" />
            <span className="pointer-events-none">LASER</span>
          </button>
        </div>
      </div>
    </div>
  );
}
