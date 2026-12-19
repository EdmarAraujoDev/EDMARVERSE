import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Rocket,
  Star,
  X,
} from 'lucide-react';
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

const STATUS_STYLES: Record<
  TimelineStatus,
  {
    ring: string;
    badge: string;
    glow: string;
  }
> = {
  completed: {
    ring: 'border-emerald-400 bg-emerald-500/20 text-emerald-300',
    badge: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
    glow: '0 0 14px rgba(52, 211, 153, 0.45)',
  },
  current: {
    ring: 'border-sky-400 bg-sky-500/25 text-sky-200',
    badge: 'border-sky-400/50 bg-sky-500/20 text-sky-200',
    glow: '0 0 18px rgba(56, 189, 248, 0.7)',
  },
  future: {
    ring: 'border-purple-400/80 bg-purple-500/20 text-purple-300',
    badge: 'border-purple-400/40 bg-purple-500/15 text-purple-300',
    glow: '0 0 14px rgba(168, 85, 247, 0.45)',
  },
};

function renderMilestoneIcon(status: TimelineStatus, reducedMotion: boolean) {
  if (status === 'completed') return <Check className="h-3.5 w-3.5" />;
  if (status === 'current')
    return <Compass className={`h-3.5 w-3.5 ${reducedMotion ? '' : 'animate-pulse'}`} />;
  return <Rocket className="h-3.5 w-3.5" />;
}

export function JourneyTimeline({
  locale,
  selectedMilestoneId,
  prefersReducedMotion = false,
  onSelectMilestone,
  onOpenFullJourney,
  onNavigateTarget,
}: JourneyTimelineProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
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
  const previewMilestone = previewId
    ? (timelineData.find((m) => m.id === previewId) ?? null)
    : null;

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
    if (Math.abs(dx) > 6) {
      state.moved = true;
    }
    if (state.moved) {
      el.scrollLeft = state.scrollLeft - dx;
    }
  };

  const handleDragEnd = () => {
    dragStateRef.current.active = false;
    setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  const displayedPosition = activeIndex >= 0 ? activeIndex + 1 : 1;

  return (
    <section
      aria-label={strings.timelineLabel}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-6 sm:pb-4"
    >
      <div className="mx-auto max-w-7xl">
        {/* Selected Milestone Detail Popover */}
        <AnimatePresence>
          {activeMilestone && (
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="pointer-events-auto mx-auto mb-3 max-w-xl rounded-2xl p-4 hud-glass"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold tracking-wider text-white">
                      {activeMilestone.year}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        STATUS_STYLES[activeMilestone.status].badge
                      }`}
                    >
                      {getStatusLabel(activeMilestone.status)}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {activeIndex + 1} / {timelineData.length}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-white">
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
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-200">
                {activeMilestone.description[locale]}
              </p>
              <ul className="mt-2.5 space-y-1">
                {activeMilestone.details.map((detail, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                    <Star className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                    <span>{detail[locale]}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepMilestone(-1)}
                    disabled={activeIndex <= 0}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40"
                    aria-label={locale === 'pt' ? 'Marco anterior' : 'Previous milestone'}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMilestone(1)}
                    disabled={activeIndex >= timelineData.length - 1}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-40"
                    aria-label={locale === 'pt' ? 'Próximo marco' : 'Next milestone'}
                  >
                    →
                  </button>
                </div>
                {activeMilestone.targetLink && onNavigateTarget && (
                  <button
                    type="button"
                    onClick={() => onNavigateTarget(activeMilestone.targetLink!)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-500/25 transition-colors"
                  >
                    <span>{activeMilestone.targetLink.label[locale]}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Timeline 2.0 User-Controlled Horizontal Strip (Desktop & Tablet) */}
        <div
          tabIndex={0}
          onKeyDown={handleHorizontalKeyDown}
          className="pointer-events-auto hidden md:block rounded-2xl px-3 py-2.5 hud-glass-subtle focus:outline-none focus:ring-2 focus:ring-sky-400/50"
        >
          <div className="mb-1.5 flex items-center justify-between gap-3 px-2 text-[11px] text-slate-300">
            <div className="flex items-center gap-2">
              <span className="font-display font-semibold uppercase tracking-wider text-sky-300">
                Timeline 2.0
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {activeMilestone
                  ? `${activeIndex + 1}/${timelineData.length}`
                  : `${displayedPosition}/${timelineData.length}`}
              </span>
              {previewMilestone && !activeMilestone && (
                <span className="hidden lg:inline text-slate-200">
                  · {previewMilestone.year} — {previewMilestone.shortLabel[locale]}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepMilestone(-1)}
                disabled={activeIndex === 0}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 disabled:opacity-35"
                aria-label={locale === 'pt' ? 'Marco anterior' : 'Previous milestone'}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => stepMilestone(1)}
                disabled={activeIndex >= timelineData.length - 1}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 disabled:opacity-35"
                aria-label={locale === 'pt' ? 'Próximo marco' : 'Next milestone'}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenFullJourney}
                className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-sky-200 hover:bg-white/10"
              >
                {locale === 'pt' ? 'Ver tudo' : 'View all'}
              </button>
            </div>
          </div>

          <div
            ref={scrollContainerRef}
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            className="relative overflow-x-auto pb-1 cursor-grab active:cursor-grabbing select-none"
          >
            <div className="relative min-w-[880px] px-4">
              {/* Static Base & Gradient Progress Track (100% user-controlled, zero auto-scroll) */}
              <div
                className="absolute left-10 right-10 top-4 h-[2px] bg-slate-700/70"
                aria-hidden="true"
              />
              <div
                className="absolute left-10 right-10 top-4 h-[2px] bg-gradient-to-r from-emerald-400 via-sky-400 to-purple-500 opacity-85"
                aria-hidden="true"
              />

              <div className="relative grid grid-cols-9 gap-2">
                {timelineData.map((milestone) => {
                  const style = STATUS_STYLES[milestone.status];
                  const isSelected = selectedMilestoneId === milestone.id;

                  return (
                    <button
                      key={milestone.id}
                      ref={(el) => {
                        itemRefs.current[milestone.id] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setPreviewId(milestone.id)}
                      onMouseLeave={() =>
                        setPreviewId((prev) => (prev === milestone.id ? null : prev))
                      }
                      onClick={() => {
                        if (dragStateRef.current.moved) return;
                        onSelectMilestone(isSelected ? null : milestone);
                      }}
                      className="group flex flex-col items-center text-center focus:outline-none focus:ring-2 focus:ring-sky-400/60 rounded-xl py-0.5"
                      title={`${milestone.year} — ${milestone.shortLabel[locale]}`}
                      aria-pressed={isSelected}
                    >
                      <span
                        className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform duration-200 group-hover:scale-110 ${
                          style.ring
                        } ${isSelected ? 'scale-110 ring-2 ring-white/75' : ''}`}
                        style={{ boxShadow: style.glow }}
                      >
                        {renderMilestoneIcon(milestone.status, prefersReducedMotion)}
                      </span>

                      <span className="mt-1 font-mono text-[11px] font-bold tracking-wide text-white group-hover:text-sky-300 transition-colors">
                        {milestone.year}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-[10px] font-medium text-slate-200 group-hover:text-white">
                        {milestone.title[locale]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Compact Bar + Expandable Vertical Timeline */}
        <div className="pointer-events-auto md:hidden">
          {mobileExpanded && (
            <div className="mb-2 max-h-[55vh] overflow-y-auto rounded-2xl p-4 hud-glass">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-display text-xs font-semibold uppercase tracking-wider text-sky-300">
                  {strings.timelineLabel}
                </span>
                <button
                  type="button"
                  onClick={onOpenFullJourney}
                  className="text-xs font-medium text-sky-300 underline"
                >
                  {locale === 'pt' ? 'Tela completa' : 'Full view'}
                </button>
              </div>
              <div className="relative space-y-3 pl-5 border-l border-slate-700">
                {timelineData.map((milestone) => {
                  const style = STATUS_STYLES[milestone.status];
                  const isSelected = selectedMilestoneId === milestone.id;
                  return (
                    <button
                      key={milestone.id}
                      type="button"
                      onClick={() => {
                        onSelectMilestone(isSelected ? null : milestone);
                        setMobileExpanded(false);
                      }}
                      className="relative w-full text-left rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 hover:bg-white/[0.07]"
                    >
                      <span
                        className={`absolute -left-[27px] top-3 flex h-4 w-4 items-center justify-center rounded-full border ${style.ring}`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-white">
                          {milestone.year}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[9px] ${style.badge}`}
                        >
                          {getStatusLabel(milestone.status)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-slate-100">
                        {milestone.title[locale]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-2xl px-4 py-2.5 hud-glass-subtle text-left"
          >
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8]" />
              <div>
                <div className="font-mono text-[10px] font-bold text-sky-300">
                  2014 → 2026 → 2030+
                </div>
                <div className="text-xs font-medium text-white">{strings.timelineLabel}</div>
              </div>
            </div>
            <ChevronUp
              className={`h-4 w-4 text-slate-300 transition-transform ${
                mobileExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>
    </section>
  );
}
