import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronUp, Compass, Rocket, Star, X } from 'lucide-react';
import { timelineData } from '../../data/timeline';
import { uiStrings } from '../../data/i18n';
import type { Locale, TimelineMilestone, TimelineStatus } from '../../types/portfolio';

interface JourneyTimelineProps {
  locale: Locale;
  selectedMilestoneId: string | null;
  onSelectMilestone: (milestone: TimelineMilestone | null) => void;
  onOpenFullJourney: () => void;
  onNavigateTarget?: (target: NonNullable<TimelineMilestone['targetLink']>) => void;
}

const STATUS_STYLES: Record<
  TimelineStatus,
  {
    ring: string;
    dot: string;
    badge: string;
    glow: string;
  }
> = {
  completed: {
    ring: 'border-emerald-400 bg-emerald-500/20 text-emerald-300',
    dot: 'bg-emerald-400',
    badge: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
    glow: '0 0 16px rgba(52, 211, 153, 0.55)',
  },
  current: {
    ring: 'border-sky-400 bg-sky-500/25 text-sky-200',
    dot: 'bg-sky-400',
    badge: 'border-sky-400/50 bg-sky-500/20 text-sky-200',
    glow: '0 0 20px rgba(56, 189, 248, 0.75)',
  },
  future: {
    ring: 'border-purple-400/80 bg-purple-500/20 text-purple-300',
    dot: 'bg-purple-400',
    badge: 'border-purple-400/40 bg-purple-500/15 text-purple-300',
    glow: '0 0 16px rgba(168, 85, 247, 0.5)',
  },
};

function renderMilestoneIcon(status: TimelineStatus) {
  if (status === 'completed') return <Check className="h-3.5 w-3.5" />;
  if (status === 'current') return <Compass className="h-3.5 w-3.5 animate-pulse" />;
  return <Rocket className="h-3.5 w-3.5" />;
}

export function JourneyTimeline({
  locale,
  selectedMilestoneId,
  onSelectMilestone,
  onOpenFullJourney,
  onNavigateTarget,
}: JourneyTimelineProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const strings = uiStrings[locale];

  const activeMilestone = timelineData.find((m) => m.id === selectedMilestoneId) ?? null;

  const getStatusLabel = (status: TimelineStatus) => {
    if (status === 'completed') return strings.timelineCompleted;
    if (status === 'current') return strings.timelineCurrent;
    return strings.timelineFuture;
  };

  return (
    <section
      aria-label={strings.timelineLabel}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-6 sm:pb-4"
    >
      <div className="mx-auto max-w-7xl">
        {/* Selected Milestone Detail Popover */}
        <AnimatePresence>
          {activeMilestone && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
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
              {activeMilestone.targetLink && onNavigateTarget && (
                <div className="mt-3 pt-2.5 border-t border-white/10 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onNavigateTarget(activeMilestone.targetLink!)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-500/25 transition-colors"
                  >
                    <span>{activeMilestone.targetLink.label[locale]}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Desktop / Tablet Straight Horizontal Timeline */}
        <div className="pointer-events-auto hidden md:block rounded-2xl px-5 py-3 hud-glass-subtle">
          <div className="relative">
            {/* Base Track Line */}
            <div
              className="absolute left-6 right-6 top-4 h-[2px] bg-slate-700/70"
              aria-hidden="true"
            />
            {/* Animated Gradient Progress Line (Completed Green -> Current Blue -> Future Purple) */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              style={{ originX: 0 }}
              className="absolute left-6 right-6 top-4 h-[2px] bg-gradient-to-r from-emerald-400 via-sky-400 to-purple-500 opacity-90"
              aria-hidden="true"
            />

            <div className="relative grid grid-cols-7 gap-2">
              {timelineData.map((milestone) => {
                const style = STATUS_STYLES[milestone.status];
                const isSelected = selectedMilestoneId === milestone.id;

                return (
                  <button
                    key={milestone.id}
                    type="button"
                    onClick={() => onSelectMilestone(isSelected ? null : milestone)}
                    className="group flex flex-col items-center text-center focus:outline-none"
                    title={milestone.shortLabel[locale]}
                  >
                    <span
                      className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform duration-200 group-hover:scale-110 ${
                        style.ring
                      } ${isSelected ? 'scale-115 ring-2 ring-white/60' : ''}`}
                      style={{ boxShadow: style.glow }}
                    >
                      {renderMilestoneIcon(milestone.status)}
                    </span>

                    <span className="mt-1.5 font-mono text-[11px] font-bold tracking-wide text-white group-hover:text-sky-300 transition-colors">
                      {milestone.year}
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-200 group-hover:text-white">
                      {milestone.title[locale]}
                    </span>
                  </button>
                );
              })}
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
                  onClick={() => setMobileExpanded(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white"
                  aria-label="Recolher linha do tempo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-[2px] before:bg-gradient-to-b before:from-emerald-400 before:via-sky-400 before:to-purple-500">
                {timelineData.map((milestone) => {
                  const style = STATUS_STYLES[milestone.status];
                  return (
                    <button
                      key={milestone.id}
                      type="button"
                      onClick={() => onSelectMilestone(milestone)}
                      className="relative block w-full text-left"
                    >
                      <span
                        className={`absolute -left-6 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border ${style.ring}`}
                      >
                        {renderMilestoneIcon(milestone.status)}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white">
                          {milestone.year}
                        </span>
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase ${style.badge}`}
                        >
                          {getStatusLabel(milestone.status)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-slate-100">
                        {milestone.title[locale]}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        {milestone.description[locale]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 hud-glass-subtle">
            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => !prev)}
              className="flex flex-1 items-center gap-2.5 text-left"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8]" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">2019 → 2026 → 2030+</div>
                <div className="text-[10px] text-slate-300 truncate">{strings.timelineLabel}</div>
              </div>
              <ChevronUp
                className={`ml-auto h-4 w-4 text-sky-300 transition-transform ${
                  mobileExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onOpenFullJourney}
              className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-200"
            >
              Ver
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
