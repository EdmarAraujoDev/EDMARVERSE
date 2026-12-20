import { motion } from 'framer-motion';
import { Code2, ExternalLink, Github, Layers, Lock, Sparkles, X } from 'lucide-react';
import { projectsData } from '../../data/projects';
import { uiStrings } from '../../data/i18n';
import type { Locale, ProjectItem } from '../../types/portfolio';

interface ProjectsPanelProps {
  locale: Locale;
  onExploreProject?: (projectId: string) => void;
  onClose: () => void;
}

function ProjectVisualPreview({ project }: { project: ProjectItem }) {
  if (project.imageUrl) {
    return (
      <img
        src={project.imageUrl}
        alt={project.name}
        loading="lazy"
        className="h-36 w-full object-cover"
      />
    );
  }

  return (
    <div
      className="relative flex h-36 w-full items-center justify-center overflow-hidden border-b border-white/10"
      style={{
        background: `radial-gradient(circle at 25% 25%, ${project.accentColor}38, rgba(5,9,20,0.96) 72%)`,
      }}
    >
      <svg
        viewBox="0 0 400 160"
        className="absolute inset-0 h-full w-full opacity-40"
        aria-hidden="true"
      >
        <ellipse
          cx="200"
          cy="80"
          rx="160"
          ry="48"
          fill="none"
          stroke={project.accentColor}
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <circle cx="325" cy="44" r="18" fill={project.accentColor} fillOpacity="0.22" />
        <circle cx="72" cy="112" r="10" fill="#38bdf8" fillOpacity="0.28" />
      </svg>
      <div className="relative z-10 flex flex-col items-center text-center px-4">
        <span
          className="mb-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75"
          style={{ color: project.accentColor }}
        >
          <Code2 className="h-5 w-5" />
        </span>
        <span className="font-display text-sm font-bold tracking-wide text-white">
          {project.name}
        </span>
      </div>
    </div>
  );
}

export function ProjectsPanel({ locale, onExploreProject, onClose }: ProjectsPanelProps) {
  const strings = uiStrings[locale];

  return (
    <div
      data-ui="true"
      className="pointer-events-none fixed inset-x-3 top-20 bottom-4 sm:bottom-6 md:inset-x-6 z-40 flex items-center justify-center"
    >
      <motion.section
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        aria-label={strings.projectsLabel}
        className="pointer-events-auto flex h-full max-h-full w-full max-w-[980px] flex-col rounded-3xl hud-glass overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
                {locale === 'pt' ? 'Soluções Construídas' : 'Built Solutions'}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {strings.projectsLabel}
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

        <div className="flex-1 overflow-y-auto scroll-smooth p-5 sm:p-6">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projectsData.map((project) => (
              <article
                key={project.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/65 transition-colors hover:border-sky-400/40"
              >
                <ProjectVisualPreview project={project} />

                <div className="flex flex-1 flex-col p-4 space-y-3">
                  <div>
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: project.accentColor }}
                    >
                      {project.category[locale]}
                    </span>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                      {project.name}
                    </h3>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed text-slate-200">
                    {project.description[locale]}
                  </p>

                  {project.objective && (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                        {strings.objectiveLabel}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                        {project.objective[locale]}
                      </p>
                    </div>
                  )}

                  {project.features && project.features.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {strings.featuresLabel}
                      </div>
                      <ul className="space-y-1">
                        {project.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-300">
                            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                            <span>{feat[locale]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-white/10 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-200"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap gap-2 pt-3 border-t border-white/10">
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onExploreProject?.(project.id)}
                        className="pointer-events-auto inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 px-3 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-500/30 transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        <span>{strings.viewLive}</span>
                      </a>
                    )}
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onExploreProject?.(project.id)}
                        className="pointer-events-auto inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/5 border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
                      >
                        <Github className="h-3.5 w-3.5 shrink-0" />
                        <span>{strings.viewRepo}</span>
                      </a>
                    )}
                    {!project.liveUrl && !project.repoUrl && (
                      <button
                        type="button"
                        onClick={() => onExploreProject?.(project.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-slate-300 hover:border-white/25 hover:text-white text-center transition-colors"
                      >
                        <Lock className="h-3 w-3 shrink-0" />
                        <span>{strings.repoPrivateOrPending}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </motion.section>
    </div>
  );
}
