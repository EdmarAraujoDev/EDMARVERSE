import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  FolderGit2,
  Github,
  GraduationCap,
  MapPin,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import { coursesData } from '../../data/courses';
import { experiencesData } from '../../data/experiences';
import { objectivesData } from '../../data/objectives';
import { planetsData } from '../../data/planets';
import { profileData } from '../../data/profile';
import { projectsData } from '../../data/projects';
import { technologiesData } from '../../data/technologies';
import { uiStrings } from '../../data/i18n';
import type { CourseStatus, Locale, NavSection, OrbitingBodyId } from '../../types/portfolio';
import type { CommunityStar } from '../../services/communityStars';
import { LeaveStarForm } from '../community/LeaveStarForm';

interface PlanetDetailPanelProps {
  planetId: OrbitingBodyId;
  locale: Locale;
  communityStarsCount?: number;
  onCommunityStarCreated?: (star: CommunityStar) => void;
  onFocusCommunityStar?: (star: CommunityStar) => void;
  onExploreProject?: (projectId: string) => void;
  onClose: () => void;
  onNavigateSection: (section: NavSection) => void;
  onSelectPlanet: (id: OrbitingBodyId) => void;
}

function getBodyIcon(id: OrbitingBodyId) {
  switch (id) {
    case 'mercury':
      return <User className="h-5 w-5" />;
    case 'venus':
      return <ShieldCheck className="h-5 w-5" />;
    case 'earth':
      return <Briefcase className="h-5 w-5" />;
    case 'mars':
      return <FolderGit2 className="h-5 w-5" />;
    case 'jupiter':
      return <GraduationCap className="h-5 w-5" />;
    case 'saturn':
      return <Code2 className="h-5 w-5" />;
    case 'uranus':
      return <Cpu className="h-5 w-5" />;
    case 'neptune':
      return <BookOpen className="h-5 w-5" />;
    case 'moon':
      return <Target className="h-5 w-5" />;
  }
}

export function PlanetDetailPanel({
  planetId,
  locale,
  communityStarsCount = 0,
  onCommunityStarCreated,
  onFocusCommunityStar,
  onExploreProject,
  onClose,
  onNavigateSection,
  onSelectPlanet,
}: PlanetDetailPanelProps) {
  const [courseFilter, setCourseFilter] = useState<'all' | CourseStatus>('all');
  const planet = planetsData.find((p) => p.id === planetId) ?? planetsData[0]!;
  const strings = uiStrings[locale];

  const getCourseStatusBadge = (status: CourseStatus) => {
    if (status === 'completed') {
      return {
        label: strings.statusCompleted,
        className: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    }
    if (status === 'in_progress') {
      return {
        label: strings.statusInProgress,
        className: 'border-sky-400/40 bg-sky-500/15 text-sky-300',
        icon: <Clock className="h-3 w-3" />,
      };
    }
    return {
      label: strings.statusPlanned,
      className: 'border-purple-400/40 bg-purple-500/15 text-purple-300',
      icon: <Rocket className="h-3 w-3" />,
    };
  };

  const filteredCourses =
    courseFilter === 'all'
      ? coursesData
      : coursesData.filter((course) => course.status === courseFilter);

  const coreSkills = technologiesData.filter(
    (t) => t.category === 'swe' || t.category === 'backend' || t.category === 'tools',
  );
  const modernTechAi = technologiesData.filter(
    (t) => t.category === 'languages' || t.category === 'frontend' || t.category === 'ai',
  );

  const currentIndex = planetsData.findIndex((p) => p.id === planetId);
  const prevPlanet = currentIndex > 0 ? planetsData[currentIndex - 1] : null;
  const nextPlanet =
    currentIndex >= 0 && currentIndex < planetsData.length - 1
      ? planetsData[currentIndex + 1]
      : null;

  return (
    <motion.aside
      data-ui="true"
      initial={{ opacity: 0, x: 42 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 42 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      aria-label={`${planet.name[locale]} — ${planet.sectionTitle[locale]}`}
      className="pointer-events-auto fixed right-3 top-20 bottom-4 sm:bottom-6 z-40 w-[calc(100vw-1.5rem)] sm:w-[460px] lg:w-[540px] flex flex-col rounded-3xl hud-glass overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 text-white shrink-0"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${planet.atmosphereColor}55, ${planet.primaryColor}30)`,
              boxShadow: `0 0 22px ${planet.primaryColor}45`,
            }}
          >
            {getBodyIcon(planetId)}
          </span>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
              {planet.name[locale]} · {planet.subtitle[locale]}
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              {planet.sectionTitle[locale]}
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

      {/* Quick Celestial Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-5 py-2.5">
        {planetsData.map((item) => {
          const active = item.id === planetId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPlanet(item.id as OrbitingBodyId)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-sky-500/25 text-white border border-sky-400/50'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
              }`}
            >
              {item.shortName[locale]}
            </button>
          );
        })}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        <p className="text-sm leading-relaxed text-slate-200">{planet.description[locale]}</p>

        {/* MERCURY: ABOUT */}
        {planet.contentSection === 'about' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-sky-400/20 bg-slate-900/55 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <Sparkles className="h-4 w-4" />
                <span>{profileData.about.headline[locale]}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-200">
                {profileData.about.summary[locale]}
              </p>
              <p className="text-sm leading-relaxed text-slate-300">
                {profileData.about.transition[locale]}
              </p>
            </div>

            <div className="grid gap-2.5">
              {profileData.about.highlights.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    {item.label[locale]}
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-white">{item.value[locale]}</div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                {locale === 'pt' ? 'Engenharia & Visão de Carreira' : 'Engineering & Career Vision'}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                {profileData.about.engineeringFocus[locale]}
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                {profileData.about.careerVision[locale]}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-300">
              <MapPin className="h-4 w-4 text-sky-400" />
              <span>{profileData.location}</span>
            </div>

            {onCommunityStarCreated && (
              <LeaveStarForm
                locale={locale}
                starsCount={communityStarsCount}
                onStarCreated={onCommunityStarCreated}
                onFocusStar={onFocusCommunityStar}
              />
            )}
          </div>
        )}

        {/* VENUS: VALUES & PROFILE */}
        {planet.contentSection === 'values' && (
          <div className="space-y-3">
            {profileData.values.map((val) => (
              <div
                key={val.id}
                className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: val.accentColor }}
                  />
                  <h3 className="font-display text-sm sm:text-base font-semibold text-white">
                    {val.title[locale]}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                  {val.description[locale]}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* EARTH: EXPERIENCE */}
        {planet.contentSection === 'experience' && (
          <div className="space-y-3.5">
            {experiencesData.map((exp) => (
              <div
                key={exp.id}
                className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className="inline-block text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: exp.accentColor }}
                    >
                      {exp.sector[locale]}
                    </span>
                    <h3 className="font-display text-base font-semibold text-white">
                      {exp.organization ? `${exp.organization} — ` : ''}
                      {exp.role[locale]}
                    </h3>
                  </div>
                  {exp.period && (
                    <span className="shrink-0 rounded-full border border-white/15 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                      {exp.period[locale]}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                  {exp.summary[locale]}
                </p>

                <ul className="space-y-1.5 pt-1">
                  {exp.responsibilities.map((resp, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: exp.accentColor }}
                      />
                      <span>{resp[locale]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {onCommunityStarCreated && (
              <LeaveStarForm
                locale={locale}
                starsCount={communityStarsCount}
                onStarCreated={onCommunityStarCreated}
                onFocusStar={onFocusCommunityStar}
              />
            )}
          </div>
        )}

        {/* MARS: PROJECTS & DEVELOPMENT */}
        {planet.contentSection === 'projects' && (
          <div className="space-y-3.5">
            {projectsData.map((proj) => (
              <div
                key={proj.id}
                className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: proj.accentColor }}
                    >
                      {proj.category[locale]}
                    </div>
                    <h3 className="font-display text-base font-bold text-white">{proj.name}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {proj.liveUrl && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onExploreProject?.(proj.id)}
                        className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/25"
                      >
                        <span>{strings.viewLive}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {proj.repoUrl && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onExploreProject?.(proj.id)}
                        className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/10"
                      >
                        <Github className="h-3 w-3" />
                        <span>{strings.viewRepo}</span>
                      </a>
                    )}
                    {!proj.liveUrl && !proj.repoUrl && (
                      <button
                        type="button"
                        onClick={() => onExploreProject?.(proj.id)}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-slate-300 hover:border-white/25 hover:text-white transition-colors"
                      >
                        {strings.repoPrivateOrPending}
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                  {proj.description[locale]}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {proj.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* JUPITER: ACADEMIC EDUCATION */}
        {planet.contentSection === 'education' && (
          <div className="space-y-3.5">
            {profileData.education.credentials.map((cred) => {
              const badge = getCourseStatusBadge(cred.status);
              return (
                <div
                  key={cred.id}
                  className="rounded-2xl border border-sky-400/25 bg-slate-900/60 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sky-300">
                      <Award className="h-4 w-4" />
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        {cred.institution}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                    >
                      {badge.icon}
                      <span>{badge.label}</span>
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-white">
                    {cred.title[locale]}
                  </h3>
                  <div className="font-mono text-[11px] text-sky-200/90">{cred.period[locale]}</div>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                    {cred.details[locale]}
                  </p>
                </div>
              );
            })}

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {locale === 'pt'
                  ? 'Eixos da Graduação (Pitágoras)'
                  : 'Degree Focus Areas (Pitágoras)'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {profileData.education.focusAreas.map((area, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1 text-[11px] text-slate-200"
                  >
                    {area[locale]}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SATURN: TECHNICAL KNOWLEDGE */}
        {planet.contentSection === 'technical-skills' && (
          <div className="space-y-3">
            <div className="grid gap-2.5">
              {coreSkills.map((tech) => (
                <div
                  key={tech.id}
                  className="rounded-xl border border-white/10 bg-slate-900/55 px-3.5 py-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-white">
                      {tech.name}
                    </span>
                    <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                      {tech.level === 'used'
                        ? strings.levelUsed
                        : tech.level === 'fundamentals'
                          ? strings.levelFundamentals
                          : strings.levelLearning}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{tech.description[locale]}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* URANUS: TECHNOLOGIES & INNOVATION */}
        {planet.contentSection === 'tech-ai' && (
          <div className="space-y-3">
            <div className="grid gap-2.5">
              {modernTechAi.map((tech) => (
                <div
                  key={tech.id}
                  className="rounded-xl border border-white/10 bg-slate-900/55 px-3.5 py-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-white">
                      {tech.name}
                    </span>
                    <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                      {tech.level === 'used'
                        ? strings.levelUsed
                        : tech.level === 'fundamentals'
                          ? strings.levelFundamentals
                          : strings.levelLearning}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{tech.description[locale]}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NEPTUNE: COURSES & SPECIALIZATIONS */}
        {planet.contentSection === 'courses' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <BookOpen className="h-4 w-4 text-sky-400" />
                <span>
                  {locale === 'pt'
                    ? 'Cursos e Capacitação Contínua'
                    : 'Courses & Continuous Training'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(['all', 'completed', 'in_progress', 'planned'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setCourseFilter(status)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors ${
                      courseFilter === status
                        ? 'border-sky-400/60 bg-sky-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                    }`}
                  >
                    {status === 'all'
                      ? strings.allStatuses
                      : status === 'completed'
                        ? strings.statusCompleted
                        : status === 'in_progress'
                          ? strings.statusInProgress
                          : strings.statusPlanned}
                  </button>
                ))}
              </div>
            </div>

            {filteredCourses.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-5 text-center text-xs text-slate-300">
                {strings.noCoursesInFilter}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCourses.map((course) => {
                  const badge = getCourseStatusBadge(course.status);
                  return (
                    <div
                      key={course.id}
                      className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                            {course.platform}
                          </div>
                          <h4 className="font-display text-sm sm:text-base font-semibold text-white">
                            {course.title[locale]}
                          </h4>
                          {course.period && (
                            <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                              {course.period[locale]}
                            </div>
                          )}
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                        >
                          {badge.icon}
                          <span>{badge.label}</span>
                        </span>
                      </div>
                      {course.notes && (
                        <p className="text-xs leading-relaxed text-slate-200">
                          {course.notes[locale]}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {course.topics.map((topic) => (
                          <span
                            key={topic}
                            className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-200"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MOON: OBJECTIVES & FUTURE VISION */}
        {planet.contentSection === 'objectives' && (
          <div className="space-y-2.5">
            {objectivesData.map((obj, index) => (
              <div
                key={obj.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/55 px-3.5 py-3"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-purple-400/35 bg-purple-500/15 font-mono text-[11px] font-bold text-purple-300">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-slate-100">
                    {obj.title[locale]}
                  </span>
                </div>
                <span className="shrink-0 rounded-full border border-purple-400/30 bg-purple-500/10 px-2 py-0.5 text-[10px] font-medium text-purple-200">
                  {obj.horizon[locale]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Guided Sequential Tour Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-slate-950/60 px-5 py-3">
        <div className="flex items-center gap-2">
          {prevPlanet && (
            <button
              type="button"
              onClick={() => onSelectPlanet(prevPlanet.id)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
              aria-label={`${prevPlanet.shortName[locale]}`}
            >
              <span>← {prevPlanet.shortName[locale]}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateSection('journey')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-white transition-colors"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{strings.timelineLabel}</span>
          </button>
        </div>
        {nextPlanet ? (
          <button
            type="button"
            onClick={() => onSelectPlanet(nextPlanet.id as OrbitingBodyId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-500/25 transition-colors"
          >
            <span>
              {strings.nextPlanet}: {nextPlanet.shortName[locale]}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigateSection('projects')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/20 px-3.5 py-1.5 text-xs font-semibold text-purple-100 hover:bg-purple-500/30 transition-colors"
          >
            <span>{strings.projectsLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </motion.aside>
  );
}
