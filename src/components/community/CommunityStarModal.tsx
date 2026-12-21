import { X } from 'lucide-react';
import type { CommunityStar } from '../../services/communityStars';
import type { Locale } from '../../types/portfolio';
import { LeaveStarForm } from './LeaveStarForm';

interface CommunityStarModalProps {
  isOpen: boolean;
  locale: Locale;
  starsCount: number;
  onStarCreated: (star: CommunityStar) => void;
  onFocusStar?: (star: CommunityStar) => void;
  onClose: () => void;
}

export function CommunityStarModal({
  isOpen,
  locale,
  starsCount,
  onStarCreated,
  onFocusStar,
  onClose,
}: CommunityStarModalProps) {
  if (!isOpen) return null;

  return (
    <div
      data-ui="true"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'pt' ? 'Deixar Minha Estrela' : 'Leave My Star'}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      onWheel={(e) => e.stopPropagation()}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-yellow-400/35 bg-[#080d1a] p-4 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === 'pt' ? 'Fechar formulário de estrela' : 'Close star form'}
          className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <LeaveStarForm
          locale={locale}
          starsCount={starsCount}
          onStarCreated={onStarCreated}
          onFocusStar={onFocusStar}
        />
      </div>
    </div>
  );
}
