import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  Rocket,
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
import { uiStrings } from '../../data/i18n';
import type { CourseStatus, Locale, NavSection, PlanetId } from '../../types/portfolio';

interface PlanetDetailPanelProps {
  planetId: PlanetId;
  locale: Locale;
  onClose: () => void;
  onNavigateSection: (section: NavSection) => void;
  onSelectPlanet: (id: PlanetId) => void;
}

function getPlanetIcon(id: PlanetId) {
  if (id === 'about') return <User className="h-5 w-5" />;
  if (id === 'experience') return <Briefcase className="h-5 w-5" />;
  if (id === 'objectives') return <Target className="h-5 w-5" />;
  return <GraduationCap className="h-5 w-5" />;
}

export function PlanetDetailPanel({
  planetId,
  locale,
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

  const currentIndex = planetsData.findIndex((p) => p.id === planetId);
  const nextPlanet =
    currentIndex >= 0 && currentIndex < planetsData.length - 1
      ? planetsData[currentIndex + 1]
      : null;

  return (
    <motion.aside
      initial={{ opacity: 0, x: 42 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 42 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      aria-label={planet.name[locale]}
      className="fixed right-3 top-20 bottom-24 md:bottom-[120px] z-30 w-[calc(100vw-1.5rem)] sm:w-[460px] lg:w-[520px] flex flex-col rounded-3xl hud-glass overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 text-white"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${planet.atmosphereColor}55, ${planet.primaryColor}30)`,
              boxShadow: `0 0 22px ${planet.primaryColor}45`,
            }}
          >
            {getPlanetIcon(planet.id)}
          </span>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
              {planet.subtitle[locale]}
            </div>
            <h2 className="font-display text-xl font-bold text-white">{planet.name[locale]}</h2>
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

      {/* Quick Planet Switcher */}
      <div className="flex flex-wrap gap-1.5 border-b border-white/10 px-5 py-2.5">
        {planetsData.map((item) => {
          const active = item.id === planetId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPlanet(item.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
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

        {/* PLANET 1: ABOUT */}
        {planetId === 'about' && (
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

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigateSection('projects')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 px-3.5 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-500/30 transition-colors"
              >
                <span>{strings.projectsLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('contact')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
              >
                <span>{strings.contactLabel}</span>
              </button>
            </div>
          </div>
        )}

        {/* PLANET 2: EXPERIENCE */}
        {planetId === 'experience' && (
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
                    <span className="rounded-full border border-white/15 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                      {exp.period}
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
          </div>
        )}

        {/* PLANET 3: OBJECTIVES */}
        {planetId === 'objectives' && (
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

        {/* PLANET 4: COURSES & EDUCATION */}
        {planetId === 'courses' && (
          <div className="space-y-4">
            {/* Core Academic Degree */}
            <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sky-300">
                  <Award className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    {locale === 'pt' ? 'Graduação Superior' : 'Undergraduate Degree'}
                  </span>
                </div>
                <span className="rounded-full border border-sky-400/40 bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200">
                  {strings.statusInProgress} · {profileData.education.expectedGraduation}
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-white">
                {profileData.education.degree[locale]}
              </h3>
              {profileData.education.institution && (
                <div className="text-xs text-slate-300">{profileData.education.institution}</div>
              )}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {profileData.education.focusAreas.map((area, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1 text-[11px] text-slate-200"
                  >
                    {area[locale]}
                  </span>
                ))}
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <BookOpen className="h-4 w-4 text-sky-400" />
                <span>
                  {locale === 'pt'
                    ? 'Capacitação Profissional e Cursos'
                    : 'Professional Training & Courses'}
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

            {/* Course List */}
            {filteredCourses.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-center text-xs text-slate-300">
                {locale === 'pt'
                  ? 'Nenhum item classificado nesta categoria no momento.'
                  : 'No items currently listed under this status.'}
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
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                            {course.platform}
                          </div>
                          <h4 className="font-display text-sm sm:text-base font-semibold text-white">
                            {course.title[locale]}
                          </h4>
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
      </div>

      {/* Guided Sequential Tour Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-slate-950/60 px-5 py-3">
        <button
          type="button"
          onClick={() => onNavigateSection('projects')}
          className="text-xs font-medium text-sky-300 hover:text-white transition-colors"
        >
          {strings.exploreProjectsCta}
        </button>
        {nextPlanet ? (
          <button
            type="button"
            onClick={() => onSelectPlanet(nextPlanet.id)}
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
