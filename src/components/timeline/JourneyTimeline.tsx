import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, ChevronUp, Star, X } from 'lucide-react';
import { timelineData } from '../../data/timeline';
import { uiStrings } from '../../data/i18n';
import type { Locale, TimelineMilestone, TimelineStatus } from '../../types/portfolio';

interface JourneyTimelineProps {
  locale: Locale;
  selectedMilestoneId: string | null;
  prefersReducedMotion?: boolean;
  onSelectMilestone: (milestone: TimelineMilestone | null) => void;
  onOpenFullJourney: () => void;
  onNavigateTarget?: (target: NonNullable<TimelineMilestone['targetLink']>) => void;
}

const STATUS_DOT: Record<TimelineStatus, string> = {
  completed: 'bg-slate-400 border-white/40 group-hover:bg-sky-300',
  current: 'bg-sky-300 border-white shadow-[0_0_12px_rgba(56,189,248,0.95)]',
  future: 'bg-purple-400/80 border-purple-200/60 group-hover:bg-purple-300',
};

const STATUS_BADGE: Record<TimelineStatus, string> = {
  completed: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  current: 'border-sky-400/50 bg-sky-500/20 text-sky-200',
  future: 'border-purple-400/40 bg-purple-500/15 text-purple-300',
};

export function JourneyTimeline({
  locale,
  selectedMilestoneId,
  prefersReducedMotion = false,
  onSelectMilestone,
  onOpenFullJourney,
  onNavigateTarget,
}: JourneyTimelineProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const strings = uiStrings[locale];
  const activeIndex = timelineData.findIndex((m) => m.id === selectedMilestoneId);
  const activeMilestone = activeIndex >= 0 ? (timelineData[activeIndex] ?? null) : null;

  const getStatusLabel = (status: TimelineStatus) => {
    if (status === 'completed') return strings.timelineCompleted;
    if (status === 'current') return strings.timelineCurrent;
    return strings.timelineFuture;
  };

  useEffect(() => {
    if (!selectedMilestoneId) return;
    const node = itemRefs.current[selectedMilestoneId];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedMilestoneId, prefersReducedMotion]);

  const stepMilestone = (delta: -1 | 1) => {
    const baseIndex = activeIndex >= 0 ? activeIndex : delta > 0 ? -1 : timelineData.length;
    const nextIdx = Math.max(0, Math.min(timelineData.length - 1, baseIndex + delta));
    const next = timelineData[nextIdx];
    if (next) {
      onSelectMilestone(next);
    }
  };

  const handleHorizontalKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepMilestone(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepMilestone(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      if (timelineData[0]) onSelectMilestone(timelineData[0]);
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = timelineData[timelineData.length - 1];
      if (last) onSelectMilestone(last);
    }
  };

  const handleDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const el = scrollContainerRef.current;
    if (!el || event.pointerType === 'touch') return;
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleDragMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const el = scrollContainerRef.current;
    if (!state.active || !el) return;
    const dx = event.clientX - state.startX;
    if (Math.abs(dx) > 6) state.moved = true;
    if (state.moved) el.scrollLeft = state.scrollLeft - dx;
  };

  const handleDragEnd = () => {
    dragStateRef.current.active = false;
    setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  return (
    <section
      data-ui="true"
      aria-label={strings.timelineLabel}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="pointer-events-none fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 w-[calc(100vw-1.5rem)] md:w-[min(640px,calc(100vw-25rem))] lg:w-[min(700px,calc(100vw-26rem))]"
    >
      {/* Selected Milestone Detail Popover */}
      <AnimatePresence>
        {activeMilestone && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            className="pointer-events-auto mx-auto mb-2.5 max-w-xl rounded-2xl p-4 hud-glass"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold tracking-wider text-white">
                    {activeMilestone.year}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      STATUS_BADGE[activeMilestone.status]
                    }`}
                  >
                    {getStatusLabel(activeMilestone.status)}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {activeIndex + 1} / {timelineData.length}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-sm sm:text-base font-semibold text-white">
                  {activeMilestone.title[locale]}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectMilestone(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Fechar detalhes do marco"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-200">
              {activeMilestone.description[locale]}
            </p>
            <ul className="mt-2 space-y-1">
              {activeMilestone.details.map((detail, idx) => (
                <li key={idx} className="flex items-start gap-2 text-[11px] text-slate-200">
                  <Star className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                  <span>{detail[locale]}</span>
                </li>
              ))}
            </ul>
            {activeMilestone.targetLink && onNavigateTarget && (
              <div className="mt-3 pt-2 border-t border-white/10 flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigateTarget(activeMilestone.targetLink!)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-100 hover:bg-sky-500/25 transition-colors"
                >
                  <span>{activeMilestone.targetLink.label[locale]}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop & Tablet Chronological Bar */}
      <div
        tabIndex={0}
        onKeyDown={handleHorizontalKeyDown}
        className="pointer-events-auto hidden md:block rounded-2xl px-3 py-2.5 hud-glass focus:outline-none focus:ring-2 focus:ring-sky-400/50"
      >
        <div className="mb-1.5 text-center text-[10px] font-semibold tracking-[0.2em] text-slate-300 uppercase">
          {locale === 'pt' ? 'LINHA DO TEMPO CRONOLÓGICA' : 'CHRONOLOGICAL TIMELINE'}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepMilestone(-1)}
            disabled={activeIndex === 0}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 transition-colors"
            aria-label={locale === 'pt' ? 'Marco anterior' : 'Previous milestone'}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <div
            ref={scrollContainerRef}
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            className="relative flex-1 overflow-x-auto pb-0.5 cursor-grab active:cursor-grabbing select-none"
          >
            <div className="relative min-w-[780px] px-3">
              {/* Thin Horizontal Timeline Track */}
              <div
                className="absolute left-8 right-8 top-[24px] h-[1.5px] bg-white/20"
                aria-hidden="true"
              />

              <div className="relative grid grid-cols-9 gap-1.5">
                {timelineData.map((milestone) => {
                  const isSelected = selectedMilestoneId === milestone.id;
                  const isCurrentOrSelected = isSelected || milestone.status === 'current';

                  return (
                    <button
                      key={milestone.id}
                      ref={(el) => {
                        itemRefs.current[milestone.id] = el;
                      }}
                      type="button"
                      onClick={() => {
                        if (dragStateRef.current.moved) return;
                        onSelectMilestone(isSelected ? null : milestone);
                      }}
                      className="group flex flex-col items-center text-center focus:outline-none focus:ring-2 focus:ring-sky-400/60 rounded-lg py-0.5"
                      title={`${milestone.year} — ${milestone.shortLabel[locale]}`}
                      aria-pressed={isSelected}
                    >
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                          isSelected
                            ? 'bg-sky-500/35 text-white border border-sky-300/60'
                            : 'bg-white/[0.06] text-slate-200 group-hover:text-white'
                        }`}
                      >
                        {milestone.year}
                      </span>

                      <span
                        className={`relative z-10 mt-1 h-2.5 w-2.5 rounded-full border transition-transform duration-150 group-hover:scale-125 ${
                          STATUS_DOT[milestone.status]
                        } ${isCurrentOrSelected ? 'scale-125 ring-2 ring-white/50' : ''}`}
                      />

                      <span className="mt-1 line-clamp-1 text-[10px] text-slate-300 group-hover:text-white">
                        {milestone.title[locale]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => stepMilestone(1)}
            disabled={activeIndex >= timelineData.length - 1}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 transition-colors"
            aria-label={locale === 'pt' ? 'Próximo marco' : 'Next milestone'}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Timeline */}
      <div className="pointer-events-auto md:hidden pr-[184px]">
        {mobileExpanded && (
          <div className="mb-2 max-h-[50vh] overflow-y-auto rounded-2xl p-3.5 hud-glass">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="font-display text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                {locale === 'pt' ? 'Linha do Tempo' : 'Timeline'}
              </span>
              <button
                type="button"
                onClick={onOpenFullJourney}
                className="text-xs font-medium text-sky-300 underline"
              >
                {locale === 'pt' ? 'Ver tudo' : 'View all'}
              </button>
            </div>
            <div className="relative space-y-2.5 pl-4 border-l border-white/15">
              {timelineData.map((milestone) => (
                <button
                  key={milestone.id}
                  type="button"
                  onClick={() => {
                    onSelectMilestone(selectedMilestoneId === milestone.id ? null : milestone);
                    setMobileExpanded(false);
                  }}
                  className="relative min-h-[44px] w-full text-left rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 hover:bg-white/[0.1]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#f8fafc]">
                      {milestone.year}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9px] ${STATUS_BADGE[milestone.status]}`}
                    >
                      {getStatusLabel(milestone.status)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#f8fafc]">
                    {milestone.title[locale]}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2 hud-glass text-left"
        >
          <div>
            <div className="font-mono text-[10px] font-bold text-sky-300">2014 → 2030+</div>
            <div className="text-xs font-medium text-[#f8fafc]">
              {locale === 'pt' ? 'Linha do Tempo' : 'Timeline'}
            </div>
          </div>
          <ChevronUp
            className={`h-4 w-4 text-[#cbd5e1] transition-transform ${
              mobileExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>
    </section>
  );
}
