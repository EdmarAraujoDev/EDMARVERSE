import { useMemo } from 'react';
import type { Locale } from '../../types/portfolio';

interface GraphNode {
  id: string;
  label: string;
  x: number;
  y: number;
  color: string;
  group: string;
}

const GRAPH_NODES: GraphNode[] = [
  // Web & API Pathway
  { id: 'javascript', label: 'JavaScript', x: 90, y: 50, color: '#facc15', group: 'Web' },
  { id: 'typescript', label: 'TypeScript', x: 210, y: 38, color: '#38bdf8', group: 'Web' },
  { id: 'react', label: 'React', x: 335, y: 34, color: '#22d3ee', group: 'Web' },
  { id: 'nodejs', label: 'Node.js', x: 210, y: 98, color: '#4ade80', group: 'Back-end' },
  { id: 'rest-apis', label: 'APIs REST', x: 335, y: 98, color: '#60a5fa', group: 'Back-end' },

  // Data & Engineering Pathway
  { id: 'sql', label: 'SQL', x: 90, y: 158, color: '#38bdf8', group: 'Dados' },
  { id: 'postgresql', label: 'PostgreSQL', x: 210, y: 158, color: '#60a5fa', group: 'Dados' },
  { id: 'docker', label: 'Docker', x: 335, y: 158, color: '#0ea5e9', group: 'DevOps' },
  { id: 'git', label: 'Git', x: 465, y: 158, color: '#f97316', group: 'Versionamento' },
  { id: 'github', label: 'GitHub', x: 585, y: 158, color: '#94a3b8', group: 'Versionamento' },

  // AI & Automation Pathway
  { id: 'python', label: 'Python', x: 465, y: 50, color: '#60a5fa', group: 'IA' },
  { id: 'llms', label: 'LLMs', x: 585, y: 36, color: '#c084fc', group: 'IA' },
  { id: 'ai-agents', label: 'Agentes de IA', x: 585, y: 98, color: '#d8b4fe', group: 'IA' },
];

const GRAPH_EDGES: Array<[string, string]> = [
  ['javascript', 'typescript'],
  ['typescript', 'react'],
  ['javascript', 'nodejs'],
  ['nodejs', 'rest-apis'],
  ['rest-apis', 'postgresql'],
  ['sql', 'postgresql'],
  ['postgresql', 'docker'],
  ['docker', 'github'],
  ['git', 'github'],
  ['python', 'llms'],
  ['python', 'ai-agents'],
  ['llms', 'ai-agents'],
  ['rest-apis', 'ai-agents'],
];

interface KnowledgeConstellationGraphProps {
  locale: Locale;
  selectedId: string | null;
  onSelectId: (id: string) => void;
}

export function KnowledgeConstellationGraph({
  locale,
  selectedId,
  onSelectId,
}: KnowledgeConstellationGraphProps) {
  const activeId =
    selectedId && GRAPH_NODES.some((n) => n.id === selectedId) ? selectedId : 'javascript';

  const { nodeMap, connectedIds } = useMemo(() => {
    const map = new Map(GRAPH_NODES.map((n) => [n.id, n]));
    const related = new Set<string>([activeId]);
    for (const [a, b] of GRAPH_EDGES) {
      if (a === activeId) related.add(b);
      if (b === activeId) related.add(a);
    }
    return { nodeMap: map, connectedIds: related };
  }, [activeId]);

  const activeNode = nodeMap.get(activeId);

  return (
    <div className="rounded-2xl border border-purple-400/25 bg-slate-900/65 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-purple-300">
            Knowledge Constellation
          </div>
          <div className="text-xs text-slate-300">
            {locale === 'pt'
              ? 'Selecione um nó para destacar conexões técnicas diretas'
              : 'Select a node to highlight direct technical connections'}
          </div>
        </div>
        {activeNode && (
          <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
            {activeNode.label} · {connectedIds.size - 1}{' '}
            {locale === 'pt' ? 'conexões' : 'connections'}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 675 196"
        className="w-full h-auto rounded-xl bg-slate-950/65 border border-white/10"
        role="img"
        aria-label={
          locale === 'pt'
            ? 'Mapa interativo de conexões entre tecnologias'
            : 'Interactive technology connection graph'
        }
      >
        {GRAPH_EDGES.map(([fromId, toId]) => {
          const from = nodeMap.get(fromId);
          const to = nodeMap.get(toId);
          if (!from || !to) return null;
          const isDirect = fromId === activeId || toId === activeId;
          return (
            <line
              key={`${fromId}-${toId}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={isDirect ? '#38bdf8' : '#475569'}
              strokeWidth={isDirect ? 2.2 : 1.1}
              strokeOpacity={isDirect ? 0.95 : 0.45}
            />
          );
        })}

        {GRAPH_NODES.map((node) => {
          const isSelected = node.id === activeId;
          const isConnected = connectedIds.has(node.id);
          return (
            <g
              key={node.id}
              onClick={() => onSelectId(node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectId(node.id);
                }
              }}
              tabIndex={0}
              role="button"
              aria-pressed={isSelected}
              aria-label={node.label}
              className="cursor-pointer focus:outline-none"
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={isSelected ? 11 : 8}
                fill={node.color}
                fillOpacity={isConnected ? 0.95 : 0.35}
                stroke={isSelected ? '#ffffff' : node.color}
                strokeWidth={isSelected ? 2.5 : 1.2}
              />
              <text
                x={node.x}
                y={node.y + 22}
                textAnchor="middle"
                fill={isConnected ? '#f8fafc' : '#94a3b8'}
                fontSize="10.5"
                fontWeight={isSelected ? '700' : '500'}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
