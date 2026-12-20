import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Star, X } from 'lucide-react';
import { constellationCategories, technologiesData } from '../../data/technologies';
import { uiStrings } from '../../data/i18n';
import type { KnowledgeLevel, Locale, TechnologyCategoryId } from '../../types/portfolio';
import { TechStarLogo } from '../constellations/TechStarLogo';
import { KnowledgeConstellationGraph } from '../constellations/KnowledgeConstellationGraph';

interface TechnologiesPanelProps {
  locale: Locale;
  selectedTechId: string | null;
  onSelectTechId: (id: string) => void;
  onClose: () => void;
}

export function TechnologiesPanel({
  locale,
  selectedTechId,
  onSelectTechId,
  onClose,
}: TechnologiesPanelProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | TechnologyCategoryId>('all');
  const [activeLevel, setActiveLevel] = useState<'all' | KnowledgeLevel>('all');
  const strings = uiStrings[locale];

  const getLevelBadge = (level: KnowledgeLevel) => {
    if (level === 'used') {
      return {
        label: strings.levelUsed,
        className: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
      };
    }
    if (level === 'fundamentals') {
      return {
        label: strings.levelFundamentals,
        className: 'border-sky-400/40 bg-sky-500/15 text-sky-300',
      };
    }
    return {
      label: strings.levelLearning,
      className: 'border-purple-400/40 bg-purple-500/15 text-purple-300',
    };
  };

  const filteredTechs = technologiesData.filter((t) => {
    const matchesCategory = activeCategory === 'all' || t.category === activeCategory;
    const matchesLevel = activeLevel === 'all' || t.level === activeLevel;
    return matchesCategory && matchesLevel;
  });

  const highlightedTech =
    technologiesData.find((t) => t.id === selectedTechId) ?? filteredTechs[0] ?? null;

  return (
    <motion.section
      data-ui="true"
      initial={{ opacity: 0, x: -36 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -36 }}
      transition={{ duration: 0.26 }}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      aria-label={strings.constellationsLabel}
      className="pointer-events-auto fixed left-3 top-20 bottom-4 sm:bottom-6 z-40 w-[calc(100vw-1.5rem)] sm:w-[490px] lg:w-[560px] flex flex-col rounded-3xl hud-glass overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/35 bg-purple-500/15 text-purple-300">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-300">
              {locale === 'pt' ? 'Mapa de Conhecimentos' : 'Knowledge Star Map'}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              {strings.constellationsLabel}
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

      {/* Category & Familiarity Filters */}
      <div className="space-y-2 border-b border-white/10 px-5 py-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition-colors ${
              activeCategory === 'all'
                ? 'border-sky-400/60 bg-sky-500/20 text-white'
                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
            }`}
          >
            {strings.allCategories}
          </button>
          {constellationCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                activeCategory === cat.id
                  ? 'border-sky-400/60 bg-sky-500/20 text-white'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
              <span>{cat.name[locale]}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'used', 'fundamentals', 'learning'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setActiveLevel(lvl)}
              className={`rounded-lg px-2 py-0.5 text-[10px] font-medium border transition-colors ${
                activeLevel === lvl
                  ? 'border-purple-400/60 bg-purple-500/20 text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200'
              }`}
            >
              {lvl === 'all'
                ? strings.allStatuses
                : lvl === 'used'
                  ? strings.levelUsed
                  : lvl === 'fundamentals'
                    ? strings.levelFundamentals
                    : strings.levelLearning}
            </button>
          ))}
        </div>
      </div>

      {/* Highlighted Star Details */}
      {highlightedTech && (
        <div className="mx-5 mt-4 rounded-2xl border border-sky-400/25 bg-slate-900/75 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <TechStarLogo tech={highlightedTech} size="md" />
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  {highlightedTech.name}
                </h3>
                <span className="text-[11px] text-slate-400">
                  {
                    constellationCategories.find((c) => c.id === highlightedTech.category)?.name[
                      locale
                    ]
                  }
                </span>
              </div>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                getLevelBadge(highlightedTech.level).className
              }`}
            >
              {getLevelBadge(highlightedTech.level).label}
            </span>
          </div>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-200">
            {highlightedTech.description[locale]}
          </p>
          {(() => {
            const cat = constellationCategories.find((c) => c.id === highlightedTech.category);
            if (!cat) return null;
            const neighborIds = new Set<string>();
            for (const [a, b] of cat.connections) {
              if (a === highlightedTech.id) neighborIds.add(b);
              if (b === highlightedTech.id) neighborIds.add(a);
            }
            const neighbors = technologiesData.filter((t) => neighborIds.has(t.id));
            if (neighbors.length === 0) return null;
            return (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {locale === 'pt' ? 'Conexões:' : 'Connections:'}
                </span>
                {neighbors.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onSelectTechId(n.id)}
                    className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-sky-200 hover:border-sky-400/50 hover:text-white transition-colors"
                  >
                    {n.name}
                  </button>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* Technology Stars Grid + Knowledge Constellation Graph */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        <KnowledgeConstellationGraph
          locale={locale}
          selectedId={highlightedTech?.id ?? null}
          onSelectId={onSelectTechId}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredTechs.map((tech) => {
            const isSelected = highlightedTech?.id === tech.id;
            const badge = getLevelBadge(tech.level);
            return (
              <button
                key={tech.id}
                type="button"
                onClick={() => onSelectTechId(tech.id)}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? 'border-sky-400/60 bg-sky-500/15 shadow-glow'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <span
                  className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-950/90 font-mono text-[10px] font-bold"
                  style={{ color: tech.color }}
                >
                  {tech.iconKey}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-semibold text-white">{tech.name}</span>
                    <Star className="h-3 w-3 shrink-0" style={{ color: tech.color }} />
                  </div>
                  <span
                    className={`mt-1 inline-block rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}
