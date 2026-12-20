import { motion } from 'framer-motion';
import { Check, Compass, Milestone, Rocket, Star, X } from 'lucide-react';
import { timelineData } from '../../data/timeline';
import { uiStrings } from '../../data/i18n';
import type { Locale, TimelineStatus } from '../../types/portfolio';

interface JourneyPanelProps {
  locale: Locale;
  onClose: () => void;
}

export function JourneyPanel({ locale, onClose }: JourneyPanelProps) {
  const strings = uiStrings[locale];

  const getStatusMeta = (status: TimelineStatus) => {
    if (status === 'completed') {
      return {
        label: strings.timelineCompleted,
        ring: 'border-emerald-400 bg-emerald-500/20 text-emerald-300',
        badge: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
        icon: <Check className="h-4 w-4" />,
      };
    }
    if (status === 'current') {
      return {
        label: strings.timelineCurrent,
        ring: 'border-sky-400 bg-sky-500/20 text-sky-200',
        badge: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
        icon: <Compass className="h-4 w-4" />,
      };
    }
    return {
      label: strings.timelineFuture,
      ring: 'border-purple-400 bg-purple-500/20 text-purple-300',
      badge: 'border-purple-400/40 bg-purple-500/15 text-purple-300',
      icon: <Rocket className="h-4 w-4" />,
    };
  };

  return (
    <div
      data-ui="true"
      className="pointer-events-none fixed inset-x-3 top-20 bottom-4 sm:bottom-6 md:inset-x-6 z-40 flex items-center justify-center"
    >
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        aria-label={strings.timelineLabel}
        className="pointer-events-auto flex h-full max-h-full w-full max-w-[760px] flex-col rounded-3xl hud-glass overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
              <Milestone className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
                2014 → 2026 → 2030+
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {strings.timelineLabel}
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

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="relative space-y-5 pl-9 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-[2px] before:bg-gradient-to-b before:from-emerald-400 before:via-sky-400 before:to-purple-500">
            {timelineData.map((item) => {
              const meta = getStatusMeta(item.status);
              return (
                <div
                  key={item.id}
                  className="relative rounded-2xl border border-white/10 bg-slate-900/60 p-4"
                >
                  <span
                    className={`absolute -left-9 top-4 flex h-8 w-8 items-center justify-center rounded-full border-2 ${meta.ring}`}
                  >
                    {meta.icon}
                  </span>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-white">{item.year}</span>
                      <h3 className="font-display text-base font-semibold text-white">
                        {item.title[locale]}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${meta.badge}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-200">
                    {item.description[locale]}
                  </p>

                  <ul className="mt-2.5 space-y-1">
                    {item.details.map((detail, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                        <Star className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                        <span>{detail[locale]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
