import { useEffect } from 'react';
import {
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  FolderGit2,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  UserCheck,
  X,
} from 'lucide-react';
import { experiencesData } from '../../data/experiences';
import { profileData } from '../../data/profile';
import { projectsData } from '../../data/projects';
import { constellationCategories, technologiesData } from '../../data/technologies';
import type { Locale } from '../../types/portfolio';

interface RecruiterSummaryModalProps {
  isOpen: boolean;
  locale: Locale;
  webglUnavailableNotice?: boolean;
  onExploreProject?: (projectId: string) => void;
  onClose: () => void;
}

export function RecruiterSummaryModal({
  isOpen,
  locale,
  webglUnavailableNotice = false,
  onExploreProject,
  onClose,
}: RecruiterSummaryModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resumeHref = profileData.links.resumeUrl ?? '/cv/curriculo-edmar-araujo.pdf';

  return (
    <div
      data-ui="true"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'pt' ? 'Resumo Profissional / Currículo' : 'Recruiter Summary / CV'}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 sm:p-6 pointer-events-auto"
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#080d1a] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        {webglUnavailableNotice && (
          <div
            role="status"
            className="border-b border-amber-400/35 bg-amber-500/15 px-5 py-2 text-xs font-medium text-amber-200 sm:px-7"
          >
            {locale === 'pt'
              ? 'WebGL indisponível neste dispositivo — exibindo o Modo Recrutador completo sem renderização 3D.'
              : 'WebGL is unavailable on this device — displaying the full Recruiter Summary without 3D rendering.'}
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 bg-[#0b1121] px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF7A00]/35 bg-[#FF6B00]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FF9B3D]">
              <UserCheck className="h-3 w-3" />
              <span>{locale === 'pt' ? 'Modo Recrutador • Leitura Rápida' : 'Recruiter Mode • Quick Brief'}</span>
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {profileData.name}
            </h2>
            <p className="text-sm sm:text-base font-semibold text-[#FF7A00]">
              {profileData.role[locale]}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-sky-400" />
                {profileData.location}
              </span>
              {profileData.links.email && (
                <a
                  href={`mailto:${profileData.links.email}`}
                  className="pointer-events-auto inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-sky-400" />
                  <span>{profileData.links.email}</span>
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={resumeHref}
              download="curriculo-edmar-araujo.pdf"
              className="pointer-events-auto inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#FF6B00] px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{locale === 'pt' ? 'Baixar Currículo (PDF)' : 'Download Resume (PDF)'}</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label={locale === 'pt' ? 'Fechar resumo' : 'Close summary'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/14 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Direct Links Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-[#090f1d] px-5 py-2.5 sm:px-7">
          <a
            href={profileData.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white transition-colors"
          >
            <Github className="h-3.5 w-3.5 text-slate-300" />
            <span>GitHub</span>
          </a>
          <a
            href={profileData.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white transition-colors"
          >
            <Linkedin className="h-3.5 w-3.5 text-sky-400" />
            <span>LinkedIn</span>
          </a>
          {profileData.links.whatsapp && (
            <a
              href={profileData.links.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:border-emerald-400/55 hover:text-white transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
              <span>WhatsApp</span>
            </a>
          )}
        </div>

        {/* Scrollable Single-Screen Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 space-y-6">
          {/* 1. About & Education */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-sky-300">
                <UserCheck className="h-3.5 w-3.5" />
                <span>{locale === 'pt' ? 'Sobre Mim' : 'About Me'}</span>
              </h3>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-200">
                {profileData.about.summary[locale]}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {profileData.about.careerVision[locale]}
              </p>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-amber-300">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>{locale === 'pt' ? 'Formação Acadêmica' : 'Education'}</span>
              </h3>
              <div className="mt-2.5 space-y-2.5">
                {profileData.education.credentials.map((cred) => (
                  <div
                    key={cred.institution}
                    className="rounded-lg border border-white/8 bg-[#0b1224] px-3 py-2"
                  >
                    <div className="text-xs font-semibold text-white">{cred.title[locale]}</div>
                    <div className="text-[11px] text-slate-300">
                      {cred.institution} • <span className="text-slate-400">{cred.period[locale]}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Categorized Tech Stack */}
          <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-cyan-300">
              <Code2 className="h-3.5 w-3.5" />
              <span>{locale === 'pt' ? 'Stack Técnica por Categoria' : 'Technical Stack by Category'}</span>
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {constellationCategories.map((cat) => {
                const items = technologiesData.filter((tech) => tech.category === cat.id);
                return (
                  <div
                    key={cat.id}
                    className="rounded-lg border border-white/8 bg-[#0b1224] p-3"
                  >
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name[locale]}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {items.map((tech) => (
                        <span
                          key={tech.id}
                          className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-200"
                        >
                          {tech.name}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Work Experience Summary */}
          <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-300">
              <Briefcase className="h-3.5 w-3.5" />
              <span>{locale === 'pt' ? 'Experiência Profissional' : 'Professional Experience'}</span>
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              {experiencesData.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-lg border border-white/8 bg-[#0b1224] p-3"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: exp.accentColor }}
                    />
                    <span className="text-xs font-semibold text-white">{exp.sector[locale]}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-sky-300">
                    {exp.role[locale]}
                    {exp.organization ? ` • ${exp.organization}` : ''}
                  </div>
                  {exp.period && (
                    <div className="mt-0.5 text-[10px] font-mono text-slate-400">
                      {exp.period[locale]}
                    </div>
                  )}
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                    {exp.summary[locale]}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. All 6 Real Projects */}
          <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#FF9B3D]">
              <FolderGit2 className="h-3.5 w-3.5" />
              <span>
                {locale === 'pt'
                  ? `Projetos (${projectsData.length})`
                  : `Projects (${projectsData.length})`}
              </span>
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {projectsData.map((project) => (
                <article
                  key={project.id}
                  className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0b1224] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-white">{project.name}</h4>
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: project.accentColor }}
                      />
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-sky-300/90">
                      {project.category[locale]}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {project.description[locale]}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-white/8 bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-mono text-slate-300"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-white/8">
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onExploreProject?.(project.id)}
                        className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md bg-sky-500/20 border border-sky-400/40 px-2.5 py-1 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/30 transition-colors"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>{locale === 'pt' ? 'Acessar Site' : 'Live Site'}</span>
                      </a>
                    )}
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onExploreProject?.(project.id)}
                        className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-white/14 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-white/30 hover:text-white transition-colors"
                      >
                        <Github className="h-3 w-3" />
                        <span>{locale === 'pt' ? 'Ver no GitHub' : 'GitHub'}</span>
                      </a>
                    )}
                    {!project.liveUrl && !project.repoUrl && (
                      <button
                        type="button"
                        onClick={() => onExploreProject?.(project.id)}
                        className="text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
                      >
                        {locale === 'pt' ? 'Projeto Privado / Em Portfólio' : 'Private / Portfolio Project'}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
