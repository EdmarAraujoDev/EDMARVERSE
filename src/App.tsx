import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Layers, Sparkles } from 'lucide-react';
import { TopNavbar } from './components/navigation/TopNavbar';
import { Universe2DFallback } from './components/solar-system/Universe2DFallback';
import { JourneyTimeline } from './components/timeline/JourneyTimeline';

const SolarSystemCanvas = lazy(() =>
  import('./components/solar-system/SolarSystemCanvas').then((m) => ({
    default: m.SolarSystemCanvas,
  })),
);
import { celestialBodiesData, celestialBodiesMap } from './data/celestialBodies';
import { planetsData } from './data/planets';
import { profileData } from './data/profile';
import { uiStrings } from './data/i18n';
import { useUniversePerformance } from './hooks/useUniversePerformance';
import type {
  CameraInteractionState,
  CelestialBodyId,
  Locale,
  NavSection,
  TechnologyNode,
  TimelineMilestone,
} from './types/portfolio';

const PlanetDetailPanel = lazy(() =>
  import('./components/panels/PlanetDetailPanel').then((m) => ({
    default: m.PlanetDetailPanel,
  })),
);
const ProjectsPanel = lazy(() =>
  import('./components/projects/ProjectsPanel').then((m) => ({
    default: m.ProjectsPanel,
  })),
);
const TechnologiesPanel = lazy(() =>
  import('./components/panels/TechnologiesPanel').then((m) => ({
    default: m.TechnologiesPanel,
  })),
);
const JourneyPanel = lazy(() =>
  import('./components/panels/JourneyPanel').then((m) => ({
    default: m.JourneyPanel,
  })),
);
const ContactPanel = lazy(() =>
  import('./components/panels/ContactPanel').then((m) => ({
    default: m.ContactPanel,
  })),
);
const SunIdentityPanel = lazy(() =>
  import('./components/panels/SunIdentityPanel').then((m) => ({
    default: m.SunIdentityPanel,
  })),
);
const TechnicalOverviewPanel = lazy(() =>
  import('./components/panels/TechnicalOverviewPanel').then((m) => ({
    default: m.TechnicalOverviewPanel,
  })),
);

type ActivePanel =
  | null
  | { kind: 'sun' }
  | { kind: 'planet'; planetId: Exclude<CelestialBodyId, 'sun'> }
  | { kind: 'projects' }
  | { kind: 'technologies' }
  | { kind: 'journey' }
  | { kind: 'contact' }
  | { kind: 'technical' };

export function App() {
  const [locale, setLocale] = useState<Locale>('pt');
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);
  const [isOrbitPaused, setIsOrbitPaused] = useState(false);
  const [isCameraMoved, setIsCameraMoved] = useState(false);
  const [hoveredBody, setHoveredBody] = useState<CelestialBodyId | null>(null);
  const [cameraState, setCameraState] = useState<CameraInteractionState>('overview');
  const [resetTrigger, setResetTrigger] = useState(0);

  const perf = useUniversePerformance();
  const strings = uiStrings[locale];

  const selectedBody: CelestialBodyId | null =
    activePanel?.kind === 'sun'
      ? 'sun'
      : activePanel?.kind === 'planet'
        ? activePanel.planetId
        : null;

  const selectedPlanet: Exclude<CelestialBodyId, 'sun'> | null =
    activePanel?.kind === 'planet' ? activePanel.planetId : null;

  const isOverview = activePanel === null && selectedMilestoneId === null;

  const activeNav: NavSection = (() => {
    if (!activePanel) return 'home';
    if (activePanel.kind === 'projects') return 'projects';
    if (activePanel.kind === 'technologies') return 'technologies';
    if (activePanel.kind === 'journey') return 'journey';
    if (activePanel.kind === 'contact') return 'contact';
    if (activePanel.kind === 'technical') return 'technical';
    if (activePanel.kind === 'planet') {
      if (activePanel.planetId === 'jupiter' || activePanel.planetId === 'neptune') {
        return 'education';
      }
      if (activePanel.planetId === 'mars') return 'projects';
      if (activePanel.planetId === 'saturn' || activePanel.planetId === 'uranus') {
        return 'technologies';
      }
      return 'about';
    }
    return 'home';
  })();

  const handleResetOverview = useCallback(() => {
    setActivePanel(null);
    setSelectedTechId(null);
    setSelectedMilestoneId(null);
    setHoveredBody(null);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const handleRecenterCamera = useCallback(() => {
    setResetTrigger((prev) => prev + 1);
  }, []);

  const handleNavigateTimelineTarget = useCallback(
    (target: NonNullable<TimelineMilestone['targetLink']>) => {
      setSelectedMilestoneId(null);
      if (target.kind === 'projects') {
        setActivePanel({ kind: 'projects' });
      } else if (target.kind === 'technologies') {
        setActivePanel({ kind: 'technologies' });
      } else if (target.bodyId === 'sun') {
        setActivePanel({ kind: 'sun' });
      } else {
        setActivePanel({ kind: 'planet', planetId: target.bodyId });
      }
    },
    [],
  );

  const handleSelectNav = useCallback(
    (section: NavSection) => {
      setSelectedMilestoneId(null);
      if (section === 'home') {
        handleResetOverview();
        return;
      }
      if (section === 'journey') {
        setActivePanel({ kind: 'journey' });
        return;
      }
      if (section === 'projects') {
        setActivePanel({ kind: 'projects' });
        return;
      }
      if (section === 'technologies') {
        setActivePanel({ kind: 'technologies' });
        return;
      }
      if (section === 'education') {
        setActivePanel({ kind: 'planet', planetId: 'jupiter' });
        return;
      }
      if (section === 'about') {
        setActivePanel({ kind: 'planet', planetId: 'mercury' });
        return;
      }
      if (section === 'contact') {
        setActivePanel({ kind: 'contact' });
        return;
      }
      if (section === 'technical') {
        setActivePanel({ kind: 'technical' });
      }
    },
    [handleResetOverview],
  );

  const handleSelectBody = useCallback((bodyId: CelestialBodyId) => {
    setSelectedMilestoneId(null);
    setSelectedTechId(null);
    if (bodyId === 'sun') {
      setActivePanel({ kind: 'sun' });
      return;
    }
    setActivePanel({ kind: 'planet', planetId: bodyId });
  }, []);

  const handleSelectPlanet = useCallback(
    (planetId: Exclude<CelestialBodyId, 'sun'>) => {
      handleSelectBody(planetId);
    },
    [handleSelectBody],
  );

  const handleSelectTech = useCallback((tech: TechnologyNode) => {
    setSelectedMilestoneId(null);
    setSelectedTechId(tech.id);
    setActivePanel({ kind: 'technologies' });
  }, []);

  const handleSelectMilestone = useCallback((milestone: TimelineMilestone | null) => {
    if (milestone) {
      setActivePanel(null);
      setSelectedMilestoneId(milestone.id);
    } else {
      setSelectedMilestoneId(null);
    }
  }, []);

  // Reset cursor when panels change & support Escape + ArrowLeft/ArrowRight celestial keyboard navigation
  useEffect(() => {
    document.body.style.cursor = 'auto';
  }, [activePanel]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;
      if (isEditable) return;

      if (event.key === 'Escape') {
        handleResetOverview();
        return;
      }

      if (selectedBody && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        const currentIdx = celestialBodiesData.findIndex((b) => b.id === selectedBody);
        if (currentIdx === -1) return;
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          (currentIdx + delta + celestialBodiesData.length) % celestialBodiesData.length;
        const nextBody = celestialBodiesData[nextIdx];
        if (nextBody) {
          handleSelectBody(nextBody.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetOverview, handleSelectBody, selectedBody]);

  const hoveredBodyConfig = hoveredBody ? celestialBodiesMap.get(hoveredBody) : undefined;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#02040a] text-slate-100">
      {/* Top HUD Navigation */}
      <TopNavbar
        locale={locale}
        activeNav={activeNav}
        selectedBody={selectedBody}
        isOverview={isOverview}
        isCameraMoved={isCameraMoved}
        isOrbitPaused={isOrbitPaused}
        onSelectNav={handleSelectNav}
        onSelectBody={handleSelectBody}
        onToggleLocale={() => setLocale((prev) => (prev === 'pt' ? 'en' : 'pt'))}
        onToggleOrbitPause={() => setIsOrbitPaused((prev) => !prev)}
        onResetOverview={handleResetOverview}
        onRecenterCamera={handleRecenterCamera}
      />

      {/* Main 3D Solar System & Constellations Stage */}
      <main className="relative h-full w-full">
        <Suspense
          fallback={
            <Universe2DFallback
              locale={locale}
              selectedPlanet={selectedPlanet}
              onSelectPlanet={handleSelectPlanet}
              onSelectSun={() => setActivePanel({ kind: 'sun' })}
            />
          }
        >
          <SolarSystemCanvas
            locale={locale}
            perf={perf}
            selectedBody={selectedBody}
            hoveredBody={hoveredBody}
            selectedTechId={selectedTechId}
            isOverview={isOverview}
            isOrbitPaused={isOrbitPaused}
            resetTrigger={resetTrigger}
            onCameraMovedChange={setIsCameraMoved}
            onCameraStateChange={setCameraState}
            onSelectBody={handleSelectBody}
            onHoverBodyChange={setHoveredBody}
            onSelectTech={handleSelectTech}
            onClearSelection={handleResetOverview}
            fallback={
              <Universe2DFallback
                locale={locale}
                selectedPlanet={selectedPlanet}
                onSelectPlanet={handleSelectPlanet}
                onSelectSun={() => setActivePanel({ kind: 'sun' })}
              />
            }
          />
        </Suspense>

        {/* Clean Centered Hero Identity (below navbar, clear of Sun & orbits) */}
        {isOverview && (
          <div className="pointer-events-none fixed inset-x-0 top-[70px] sm:top-[76px] z-20 flex flex-col items-center px-4 text-center">
            <div className="font-display text-lg sm:text-2xl font-bold tracking-[0.24em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
              EDMAR ARAÚJO
            </div>
            <div className="mt-0.5 text-[10px] sm:text-xs font-semibold tracking-[0.22em] text-amber-200/95 uppercase drop-shadow">
              {profileData.tagline}
            </div>
            <p className="mt-1 hidden sm:block text-xs tracking-wide text-slate-200/85 drop-shadow">
              “{profileData.subTagline[locale]}”
            </p>
          </div>
        )}

        {/* Discrete Hover Preview Pill in Overview */}
        {isOverview && cameraState === 'hovered' && hoveredBodyConfig && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 top-[134px] sm:top-[146px] -translate-x-1/2 z-20 flex items-center gap-2 rounded-full px-3.5 py-1 text-xs hud-glass-subtle"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: hoveredBodyConfig.primaryColor,
                boxShadow: `0 0 8px ${hoveredBodyConfig.atmosphereColor}`,
              }}
            />
            <span className="font-semibold text-white">{hoveredBodyConfig.name[locale]}</span>
            <span className="text-sky-300">· {hoveredBodyConfig.sectionTitle[locale]}</span>
          </div>
        )}

        {/* Clean Quick Access Strip */}
        {isOverview && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="pointer-events-none fixed inset-x-0 bottom-[74px] md:bottom-[118px] z-20 flex flex-col items-center px-4"
          >
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
              {perf.isMobile &&
                planetsData.map((planet) => (
                  <button
                    key={planet.id}
                    type="button"
                    onClick={() => handleSelectPlanet(planet.id)}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-slate-100 hud-glass-subtle"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: planet.primaryColor }}
                    />
                    <span>{planet.shortName[locale]}</span>
                  </button>
                ))}
              <button
                type="button"
                onClick={() => handleSelectNav('projects')}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium text-sky-100 hud-glass-subtle hover:border-sky-400/50 hover:text-white transition-colors"
              >
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                <span>{strings.projectsLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectNav('technologies')}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium text-purple-100 hud-glass-subtle hover:border-purple-400/50 hover:text-white transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                <span>{strings.constellationsLabel}</span>
              </button>
            </div>
          </div>
        )}

        {/* Contextual Holographic Panels */}
        <Suspense fallback={null}>
          {activePanel?.kind === 'planet' && (
            <PlanetDetailPanel
              key={`planet-${activePanel.planetId}`}
              planetId={activePanel.planetId}
              locale={locale}
              onClose={handleResetOverview}
              onNavigateSection={handleSelectNav}
              onSelectPlanet={handleSelectPlanet}
            />
          )}
          {activePanel?.kind === 'projects' && (
            <ProjectsPanel key="projects" locale={locale} onClose={handleResetOverview} />
          )}
          {activePanel?.kind === 'technologies' && (
            <TechnologiesPanel
              key="technologies"
              locale={locale}
              selectedTechId={selectedTechId}
              onSelectTechId={setSelectedTechId}
              onClose={handleResetOverview}
            />
          )}
          {activePanel?.kind === 'journey' && (
            <JourneyPanel key="journey" locale={locale} onClose={handleResetOverview} />
          )}
          {activePanel?.kind === 'contact' && (
            <ContactPanel key="contact" locale={locale} onClose={handleResetOverview} />
          )}
          {activePanel?.kind === 'sun' && (
            <SunIdentityPanel
              key="sun"
              locale={locale}
              onClose={handleResetOverview}
              onSelectPlanet={handleSelectPlanet}
              onNavigateSection={handleSelectNav}
            />
          )}
          {activePanel?.kind === 'technical' && (
            <TechnicalOverviewPanel
              key="technical"
              locale={locale}
              perf={perf}
              onClose={handleResetOverview}
            />
          )}
        </Suspense>
      </main>

      {/* Bottom Interactive Timeline 2.0 */}
      <JourneyTimeline
        locale={locale}
        selectedMilestoneId={selectedMilestoneId}
        prefersReducedMotion={perf.prefersReducedMotion}
        onSelectMilestone={handleSelectMilestone}
        onOpenFullJourney={() => handleSelectNav('journey')}
        onNavigateTarget={handleNavigateTimelineTarget}
      />
    </div>
  );
}

export default App;
