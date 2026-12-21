import { Lock, Trophy, X } from 'lucide-react';
import type { AchievementDefinition } from '../../data/achievements';
import type { Locale } from '../../types/portfolio';

interface AchievementInfoCardProps {
  achievement: AchievementDefinition | null;
  isUnlocked: boolean;
  locale: Locale;
  onClose: () => void;
}

export function AchievementInfoCard({
  achievement,
  isUnlocked,
  locale,
  onClose,
}: AchievementInfoCardProps) {
  if (!achievement) return null;

  const heading = isUnlocked
    ? `🏆 ${achievement.title[locale]} — ${locale === 'pt' ? 'Desbloqueada!' : 'Unlocked!'}`
    : locale === 'pt'
      ? '🔒 Conquista Bloqueada'
      : '🔒 Locked Achievement';

  const bodyCopy = isUnlocked ? achievement.description[locale] : achievement.unlockHint[locale];

  return (
    <aside
      data-ui="true"
      role="dialog"
      aria-label={heading}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed left-1/2 bottom-32 sm:bottom-36 z-40 -translate-x-1/2 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border bg-[#080d1a] p-4 shadow-2xl ${
        isUnlocked ? 'border-amber-400/50' : 'border-slate-500/45'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              isUnlocked
                ? 'border-amber-400/45 bg-amber-400/15 text-amber-300'
                : 'border-slate-500/40 bg-slate-800/70 text-slate-300'
            }`}
          >
            {isUnlocked ? <Trophy className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <div
              className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${
                isUnlocked ? 'text-amber-300' : 'text-slate-400'
              }`}
            >
              {locale === 'pt' ? 'Hall Espacial 3D' : '3D Spatial Hall'}
            </div>
            <h3 className="text-sm font-bold text-white leading-snug">{heading}</h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={locale === 'pt' ? 'Fechar conquista' : 'Close achievement'}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-3 border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-300">
        {!isUnlocked && (
          <span className="mr-1 font-semibold text-slate-200">
            {locale === 'pt' ? 'Dica:' : 'Hint:'}
          </span>
        )}
        {bodyCopy}
      </p>
    </aside>
  );
}
