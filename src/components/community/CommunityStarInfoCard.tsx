import { ExternalLink, Star, X } from 'lucide-react';
import type { CommunityStar } from '../../services/communityStars';
import type { Locale } from '../../types/portfolio';

interface CommunityStarInfoCardProps {
  star: CommunityStar | null;
  locale: Locale;
  onClose: () => void;
}

export function CommunityStarInfoCard({ star, locale, onClose }: CommunityStarInfoCardProps) {
  if (!star) return null;

  const isLinkedIn = star.github_url.toLowerCase().includes('linkedin.com');
  const buttonLabel = isLinkedIn
    ? locale === 'pt'
      ? 'Ver LinkedIn'
      : 'View LinkedIn'
    : locale === 'pt'
      ? 'Ver GitHub'
      : 'View GitHub';

  return (
    <aside
      data-ui="true"
      role="dialog"
      aria-label={`★ ${star.name}`}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="pointer-events-auto fixed left-1/2 bottom-24 sm:bottom-28 z-40 -translate-x-1/2 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-yellow-400/45 bg-[#080d1a] p-4 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-yellow-400/40 bg-yellow-400/15 text-yellow-300">
            <Star className="h-4 w-4 fill-yellow-300" />
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-yellow-300">
              {locale === 'pt' ? 'Estrela da Comunidade' : 'Community Star'}
            </div>
            <h3 className="text-sm font-bold text-white leading-snug">
              {locale === 'pt'
                ? `★ ${star.name} faz parte deste universo`
                : `★ ${star.name} is part of this universe`}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === 'pt' ? 'Fechar estrela' : 'Close star'}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
        <span className="truncate font-mono text-[11px] text-slate-400">{star.github_url}</span>
        <a
          href={star.github_url}
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-yellow-400/55 bg-yellow-400/20 px-3 py-1.5 text-xs font-semibold text-yellow-100 hover:bg-yellow-400/30 transition-colors"
        >
          <span>{buttonLabel}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </aside>
  );
}
