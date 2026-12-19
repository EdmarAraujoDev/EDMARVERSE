import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { TopNavbar } from './components/navigation/TopNavbar';
import { CelestialContextCard } from './components/panels/CelestialContextCard';
import { UniverseBottomRightControls } from './components/controls/UniverseBottomRightControls';
import type { CameraRigHandle } from './components/solar-system/CameraRig';
import { Universe2DFallback } from './components/solar-system/Universe2DFallback';
import { JourneyTimeline } from './components/timeline/JourneyTimeline';
import { celestialBodiesData } from './data/celestialBodies';
import { useUniversePerformance } from './hooks/useUniversePerformance';
import type {
  CelestialBodyId,
  Locale,
  NavSection,
  OrbitingBodyId,
  TechnologyNode,
  TimelineMilestone,
} from './types/portfolio';

const SolarSystemCanvas = lazy(() =>
  import('./components/solar-system/SolarSystemCanvas').then((m) => ({
    default: m.SolarSystemCanvas,
  })),
);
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
  | { kind: 'planet'; planetId: OrbitingBodyId }
  | { kind: 'projects' }
  | { kind: 'technologies' }
  | { kind: 'journey' }
  | { kind: 'contact' }
  | { kind: 'technical' };

export function App() {
  const [locale, setLocale] = useState<Locale>('pt');
  const [selectedBody, setSelectedBody] = useState<CelestialBodyId | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);
  const [isOrbitPaused, setIsOrbitPaused] = useState(false);
  const [showConstellations, setShowConstellations] = useState(false);
  const [hoveredBody, setHoveredBody] = useState<CelestialBodyId | null>(null);
  const [loadedBodiesCount, setLoadedBodiesCount] = useState<number>(celestialBodiesData.length);
  const [webglVersion, setWebglVersion] = useState<'WebGL2' | 'WebGL' | '2D'>('WebGL2');
  const [resetTrigger, setResetTrigger] = useState(0);

  const cameraRigRef = useRef<CameraRigHandle>(null);
  const perf = useUniversePerformance();

  const selectedPlanet: OrbitingBodyId | null =
    selectedBody && selectedBody !== 'sun' ? selectedBody : null;

  const isDetailDrawerOpen = activePanel !== null;
  const isOverview = selectedBody === null && activePanel === null && selectedMilestoneId === null;
  const activeContextBody: CelestialBodyId = selectedBody ?? 'sun';

  const activeNav: NavSection = (() => {
    if (activePanel?.kind === 'projects') return 'projects';
    if (activePanel?.kind === 'technologies') return 'technologies';
    if (activePanel?.kind === 'journey') return 'journey';
    if (activePanel?.kind === 'contact') return 'contact';
    if (activePanel?.kind === 'technical') return 'technical';
    if (activePanel?.kind === 'planet') {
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
    setSelectedBody(null);
    setActivePanel(null);
    setSelectedTechId(null);
    setSelectedMilestoneId(null);
    setHoveredBody(null);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const openBodyDetailDrawer = useCallback((bodyId: CelestialBodyId) => {
    setSelectedMilestoneId(null);
    setSelectedTechId(null);
    setSelectedBody(bodyId);
    if (bodyId === 'sun') {
      setActivePanel({ kind: 'sun' });
      return;
    }
    setActivePanel({ kind: 'planet', planetId: bodyId });
  }, []);

  // Clicking a body in 3D focuses camera & updates contextual card; clicking again expands full drawer
  const handleSelectBodyInScene = useCallback(
    (bodyId: CelestialBodyId) => {
      setSelectedMilestoneId(null);
      setSelectedTechId(null);
      if (selectedBody === bodyId && activePanel === null) {
        openBodyDetailDrawer(bodyId);
        return;
      }
      setSelectedBody(bodyId);
      if (activePanel?.kind === 'sun' || activePanel?.kind === 'planet') {
        setActivePanel(bodyId === 'sun' ? { kind: 'sun' } : { kind: 'planet', planetId: bodyId });
      }
    },
    [activePanel, openBodyDetailDrawer, selectedBody],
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
        openBodyDetailDrawer('jupiter');
        return;
      }
      if (section === 'about') {
        openBodyDetailDrawer('mercury');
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
    [handleResetOverview, openBodyDetailDrawer],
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

  const handleNavigateTimelineTarget = useCallback(
    (target: NonNullable<TimelineMilestone['targetLink']>) => {
      setSelectedMilestoneId(null);
      if (target.kind === 'projects') {
        setActivePanel({ kind: 'projects' });
      } else if (target.kind === 'technologies') {
        setActivePanel({ kind: 'technologies' });
      } else {
        openBodyDetailDrawer(target.bodyId);
      }
    },
    [openBodyDetailDrawer],
  );

  // Reset cursor on panel change & handle Escape + Left/Right keyboard body navigation
  useEffect(() => {
    document.body.style.cursor = 'auto';
  }, [activePanel, selectedBody]);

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
          if (isDetailDrawerOpen) {
            openBodyDetailDrawer(nextBody.id);
          } else {
            setSelectedBody(nextBody.id);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetOverview, isDetailDrawerOpen, openBodyDetailDrawer, selectedBody]);

  const effectiveWebgl = perf.webglSupported ? webglVersion : '2D';

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#030712] text-slate-100">
      {/* Top Translucent HUD Header */}
      <TopNavbar
        locale={locale}
        activeNav={activeNav}
        selectedBody={selectedBody}
        loadedBodiesCount={loadedBodiesCount}
        isOverview={isOverview}
        isOrbitPaused={isOrbitPaused}
        onSelectNav={handleSelectNav}
        onSelectBody={openBodyDetailDrawer}
        onToggleLocale={() => setLocale((prev) => (prev === 'pt' ? 'en' : 'pt'))}
        onToggleOrbitPause={() => setIsOrbitPaused((prev) => !prev)}
        onResetOverview={handleResetOverview}
      />

      {/* Main 3D Solar System & Cosmic Stage */}
      <main className="relative h-full w-full">
        <Suspense
          fallback={
            <Universe2DFallback
              locale={locale}
              selectedPlanet={selectedPlanet}
              onSelectPlanet={openBodyDetailDrawer}
              onSelectSun={() => openBodyDetailDrawer('sun')}
            />
          }
        >
          <SolarSystemCanvas
            locale={locale}
            perf={perf}
            selectedBody={selectedBody}
            activeContextBody={activeContextBody}
            hoveredBody={hoveredBody}
            isDetailDrawerOpen={isDetailDrawerOpen}
            showConstellations={showConstellations}
            selectedTechId={selectedTechId}
            isOverview={isOverview}
            isOrbitPaused={isOrbitPaused}
            resetTrigger={resetTrigger}
            cameraRigRef={cameraRigRef}
            onLoadedBodiesCount={setLoadedBodiesCount}
            onWebglContextDetected={setWebglVersion}
            onSelectBody={handleSelectBodyInScene}
            onHoverBodyChange={setHoveredBody}
            onSelectTech={handleSelectTech}
            onClearSelection={handleResetOverview}
            fallback={
              <Universe2DFallback
                locale={locale}
                selectedPlanet={selectedPlanet}
                onSelectPlanet={openBodyDetailDrawer}
                onSelectSun={() => openBodyDetailDrawer('sun')}
              />
            }
          />
        </Suspense>

        {/* Top-Left Contextual Celestial Body Card */}
        {(!isDetailDrawerOpen || activePanel?.kind === 'planet' || activePanel?.kind === 'sun') && (
          <CelestialContextCard
            locale={locale}
            activeBodyId={activeContextBody}
            isSelectedInScene={selectedBody !== null}
            onExploreBody={openBodyDetailDrawer}
            onNavigateSection={handleSelectNav}
            onResetOverview={handleResetOverview}
          />
        )}

        {/* Contextual Detailed Panels */}
        <Suspense fallback={null}>
          {activePanel?.kind === 'planet' && (
            <PlanetDetailPanel
              key={`planet-${activePanel.planetId}`}
              planetId={activePanel.planetId}
              locale={locale}
              onClose={handleResetOverview}
              onNavigateSection={handleSelectNav}
              onSelectPlanet={openBodyDetailDrawer}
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
              onSelectPlanet={openBodyDetailDrawer}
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

      {/* Bottom-Center Chronological Timeline */}
      <JourneyTimeline
        locale={locale}
        selectedMilestoneId={selectedMilestoneId}
        prefersReducedMotion={perf.prefersReducedMotion}
        onSelectMilestone={handleSelectMilestone}
        onOpenFullJourney={() => handleSelectNav('journey')}
        onNavigateTarget={handleNavigateTimelineTarget}
      />

      {/* Bottom-Right Camera D-Pad, Knowledge Constellations Switch & Telemetry */}
      <UniverseBottomRightControls
        locale={locale}
        webglVersion={effectiveWebgl}
        showConstellations={showConstellations}
        onNudgeCamera={(az, pol) => cameraRigRef.current?.nudgeOrbit(az, pol)}
        onFocusSun={() => setSelectedBody('sun')}
        onResetOverview={handleResetOverview}
        onToggleConstellations={() => setShowConstellations((prev) => !prev)}
        onOpenTechnicalOverview={() => handleSelectNav('technical')}
      />
    </div>
  );
}

export default App;
