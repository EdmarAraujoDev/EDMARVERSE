import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { CheckCircle2, Link2, Loader2, Sparkles, Star } from 'lucide-react';
import { addCommunityStar, type CommunityStar } from '../../services/communityStars';
import type { Locale } from '../../types/portfolio';

interface LeaveStarFormProps {
  locale: Locale;
  starsCount: number;
  onStarCreated: (star: CommunityStar) => void;
  onFocusStar?: (star: CommunityStar) => void;
}

export function LeaveStarForm({
  locale,
  starsCount,
  onStarCreated,
  onFocusStar,
}: LeaveStarFormProps) {
  const [name, setName] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lastCreatedStar, setLastCreatedStar] = useState<CommunityStar | null>(null);

  const stopShortcutPropagation = (event: KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setLastCreatedStar(null);
    setIsSubmitting(true);

    try {
      const created = await addCommunityStar(name, githubUrl);
      onStarCreated(created);
      setLastCreatedStar(created);
      setName('');
      setGithubUrl('');
      setSuccessMsg(
        locale === 'pt'
          ? `★ ${created.name}, sua estrela agora brilha no universo 3D!`
          : `★ ${created.name}, your star now shines in the 3D universe!`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : locale === 'pt'
            ? 'Erro ao criar estrela.'
            : 'Error creating star.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-label={locale === 'pt' ? 'Deixar Minha Estrela' : 'Leave My Star'}
      className="rounded-2xl border border-yellow-400/30 bg-[#0b1326] p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-yellow-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{locale === 'pt' ? 'Estrelas da Comunidade' : 'Community Stars'}</span>
          </div>
          <h3 className="mt-1 font-display text-base font-bold text-white">
            {locale === 'pt' ? 'Faça parte do meu universo' : 'Become part of my universe'}
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
            {locale === 'pt'
              ? 'Deixe seu nome e LinkedIn ou GitHub para ganhar uma estrela permanente no espaço 3D.'
              : 'Leave your name and LinkedIn or GitHub to earn a permanent 3D star in space.'}
          </p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-yellow-400/35 bg-yellow-400/15 text-yellow-300">
          <Star className="h-4 w-4 fill-yellow-300/70" />
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div>
          <label
            htmlFor="community-star-name"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            {locale === 'pt' ? 'Nome' : 'Name'}
          </label>
          <input
            id="community-star-name"
            type="text"
            required
            maxLength={25}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={stopShortcutPropagation}
            onKeyUp={stopShortcutPropagation}
            placeholder={locale === 'pt' ? 'Seu nome (2 a 25 letras)' : 'Your name (2-25 chars)'}
            className="w-full rounded-xl border border-white/15 bg-[#060a14] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-yellow-400/70 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="community-star-github"
            className="block text-[11px] font-medium text-slate-300 mb-1"
          >
            {locale === 'pt' ? 'LinkedIn ou GitHub' : 'LinkedIn or GitHub'}
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              id="community-star-github"
              type="text"
              required
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              onKeyDown={stopShortcutPropagation}
              onKeyUp={stopShortcutPropagation}
              placeholder={
                locale === 'pt'
                  ? 'linkedin.com/in/seu-perfil ou github.com/usuario'
                  : 'linkedin.com/in/your-profile or github.com/user'
              }
              className="w-full rounded-xl border border-white/15 bg-[#060a14] pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-yellow-400/70 focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs text-rose-200"
          >
            {errorMsg}
          </p>
        )}

        {successMsg && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200 space-y-2"
          >
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span>{successMsg}</span>
            </div>
            {lastCreatedStar && onFocusStar && (
              <button
                type="button"
                onClick={() => onFocusStar(lastCreatedStar)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-400/50 bg-yellow-400/20 px-2.5 py-1 text-[11px] font-semibold text-yellow-100 hover:bg-yellow-400/30 transition-colors"
              >
                <span>{locale === 'pt' ? 'Ir até minha estrela ↗' : 'Go to my star ↗'}</span>
              </button>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl border border-yellow-400/60 bg-yellow-400/20 px-4 py-2 text-xs font-bold uppercase tracking-wider text-yellow-200 hover:bg-yellow-400/30 disabled:opacity-60 transition-colors"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{locale === 'pt' ? 'Criando estrela...' : 'Creating star...'}</span>
            </>
          ) : (
            <span>{locale === 'pt' ? 'Criar minha Estrela ★' : 'Create my Star ★'}</span>
          )}
        </button>
      </form>

      <div className="border-t border-white/10 pt-2 text-[11px] font-medium text-slate-400">
        {locale === 'pt'
          ? `${starsCount} desenvolvedores já fazem parte deste universo.`
          : `${starsCount} developers are already part of this universe.`}
      </div>
    </section>
  );
}
