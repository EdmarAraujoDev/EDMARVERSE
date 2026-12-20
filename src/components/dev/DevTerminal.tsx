import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Terminal, X } from 'lucide-react';
import { celestialBodiesData } from '../../data/celestialBodies';
import { technologiesData } from '../../data/technologies';
import type { CelestialBodyId, Locale } from '../../types/portfolio';

interface DevTerminalProps {
  isOpen: boolean;
  locale: Locale;
  isWireframeMode: boolean;
  isAutoTourActive: boolean;
  onClose: () => void;
  onGotoBody: (id: CelestialBodyId) => void;
  onStartFlight: () => void;
  onToggleTour: () => void;
  onOpenCv: () => void;
  onToggleWireframe: () => void;
}

interface TerminalLine {
  id: number;
  kind: 'cmd' | 'out' | 'err';
  text: string;
}

const PLANET_ALIAS_MAP: Record<string, CelestialBodyId> = {
  sun: 'sun',
  sol: 'sun',
  mercury: 'mercury',
  mercurio: 'mercury',
  venus: 'venus',
  earth: 'earth',
  terra: 'earth',
  moon: 'moon',
  lua: 'moon',
  mars: 'mars',
  marte: 'mars',
  jupiter: 'jupiter',
  saturn: 'saturn',
  saturno: 'saturn',
  uranus: 'uranus',
  urano: 'uranus',
  neptune: 'neptune',
  netuno: 'neptune',
};

function normalizeCmdArg(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function DevTerminal({
  isOpen,
  locale,
  isWireframeMode,
  isAutoTourActive,
  onClose,
  onGotoBody,
  onStartFlight,
  onToggleTour,
  onOpenCv,
  onToggleWireframe,
}: DevTerminalProps) {
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 1,
      kind: 'out',
      text:
        locale === 'pt'
          ? 'EDMARVERSE Dev Terminal v2.0 — Digite `help` para listar comandos.'
          : 'EDMARVERSE Dev Terminal v2.0 — Type `help` for commands.',
    },
  ]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  const lineIdRef = useRef(2);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  if (!isOpen) return null;

  const pushLines = (entries: Array<{ kind: TerminalLine['kind']; text: string }>) => {
    setLines((prev) => [
      ...prev.slice(-60),
      ...entries.map((e) => ({ id: lineIdRef.current++, kind: e.kind, text: e.text })),
    ]);
  };

  const executeCommand = (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev.slice(0, 24)]);
    setHistoryIdx(-1);

    const parts = trimmed.split(/\s+/);
    const cmd = normalizeCmdArg(parts[0] ?? '');
    const arg = normalizeCmdArg(parts.slice(1).join(' '));

    if (cmd === 'clear') {
      setLines([]);
      return;
    }

    if (cmd === 'exit' || cmd === 'quit') {
      onClose();
      return;
    }

    if (cmd === 'help') {
      pushLines([
        { kind: 'cmd', text: `> ${trimmed}` },
        {
          kind: 'out',
          text:
            locale === 'pt'
              ? 'Comandos: help | goto <planeta> | fly | tour | skills | cv | wireframe | clear | exit'
              : 'Commands: help | goto <planet> | fly | tour | skills | cv | wireframe | clear | exit',
        },
        {
          kind: 'out',
          text: `Corpos: ${celestialBodiesData.map((b) => b.id).join(', ')}`,
        },
      ]);
      return;
    }

    if (cmd === 'goto') {
      const targetId = PLANET_ALIAS_MAP[arg];
      if (!targetId) {
        pushLines([
          { kind: 'cmd', text: `> ${trimmed}` },
          {
            kind: 'err',
            text:
              locale === 'pt'
                ? `Corpo "${arg || '?'}" não encontrado. Tente: goto jupiter`
                : `Body "${arg || '?'}" not found. Try: goto jupiter`,
          },
        ]);
        return;
      }
      onGotoBody(targetId);
      pushLines([
        { kind: 'cmd', text: `> ${trimmed}` },
        {
          kind: 'out',
          text:
            locale === 'pt'
              ? `Navegando câmera para ${targetId.toUpperCase()}...`
              : `Focusing camera on ${targetId.toUpperCase()}...`,
        },
      ]);
      return;
    }

    if (cmd === 'fly') {
      onStartFlight();
      pushLines([
        { kind: 'cmd', text: `> ${trimmed}` },
        {
          kind: 'out',
          text: locale === 'pt' ? 'Modo Foguete ativado.' : 'Rocket Flight Mode engaged.',
        },
      ]);
      return;
    }

    if (cmd === 'tour') {
      const nextState = !isAutoTourActive;
      onToggleTour();
      pushLines([
        { kind: 'cmd', text: `> ${trimmed}` },
        {
          kind: 'out',
          text: nextState
            ? locale === 'pt'
              ? 'Tour Automático iniciado.'
              : 'Auto Tour started.'
            : locale === 'pt'
              ? 'Tour Automático pausado.'
              : 'Auto Tour stopped.',
        },
      ]);
      return;
    }

    if (cmd === 'skills') {
      const coreStack = technologiesData
        .slice(0, 14)
        .map((t) => t.name)
        .join(' • ');
      pushLines([
        { kind: 'cmd', text: `> ${trimmed}` },
        { kind: 'out', text: `Stack (${technologiesData.length}): ${coreStack}` },
      ]);
      return;
    }

    if (cmd === 'cv') {
      onOpenCv();
      pushLines([
        { kind: 'cmd', text: `> ${trimmed}` },
        {
          kind: 'out',
          text:
            locale === 'pt'
              ? 'Abrindo Modo Recrutador / Currículo...'
              : 'Opening Recruiter Mode / CV...',
        },
      ]);
      return;
    }

    if (cmd === 'wireframe') {
      const nextWireframe = !isWireframeMode;
      onToggleWireframe();
      pushLines([
        { kind: 'cmd', text: `> ${trimmed}` },
        {
          kind: 'out',
          text: `Wireframe / Raio-X: ${nextWireframe ? 'ON' : 'OFF'}`,
        },
      ]);
      return;
    }

    pushLines([
      { kind: 'cmd', text: `> ${trimmed}` },
      {
        kind: 'err',
        text:
          locale === 'pt'
            ? `Comando desconhecido: "${cmd}". Digite help.`
            : `Unknown command: "${cmd}". Type help.`,
      },
    ]);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    executeCommand(input);
    setInput('');
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    // Isolate all typing & hotkeys cleanly inside terminal input so flight/canvas hotkeys never fire
    event.stopPropagation();

    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx] ?? '');
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
        return;
      }
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx] ?? '');
    }
  };

  return (
    <section
      data-ui="true"
      aria-label="Dev Command Terminal"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="fixed bottom-16 right-3 sm:right-6 z-40 flex w-[calc(100vw-24px)] sm:w-[430px] max-h-[320px] flex-col overflow-hidden rounded-xl border border-cyan-400/40 bg-[#070b14] font-mono text-xs text-slate-200 shadow-2xl pointer-events-auto"
    >
      <div className="flex items-center justify-between border-b border-white/10 bg-[#0b1121] px-3 py-2">
        <div className="flex items-center gap-2 text-cyan-300">
          <Terminal className="h-3.5 w-3.5" />
          <span className="text-[11px] font-bold tracking-wider uppercase">
            DEV TERMINAL (~)
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === 'pt' ? 'Fechar terminal' : 'Close terminal'}
          className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2.5 space-y-1.5 min-h-[140px]">
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === 'cmd'
                ? 'text-amber-300 font-semibold'
                : line.kind === 'err'
                  ? 'text-rose-300'
                  : 'text-slate-200 leading-relaxed'
            }
          >
            {line.text}
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-white/10 bg-[#050811] px-3 py-2"
      >
        <span className="text-cyan-400 font-bold">$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleInputKeyDown}
          onKeyUp={(e) => e.stopPropagation()}
          placeholder={locale === 'pt' ? 'help, goto jupiter, fly, tour...' : 'help, goto jupiter, fly...'}
          aria-label="Comando do terminal"
          className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
        />
      </form>
    </section>
  );
}
