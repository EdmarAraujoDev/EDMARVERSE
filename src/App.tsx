import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Rocket, Trophy, Volume2, VolumeX } from 'lucide-react';
import { spaceAudio } from './audio/spaceAudio';
import { HeroLanding, type HeroNavigationTarget } from './components/hero/HeroLanding';
import { TopNavbar } from './components/navigation/TopNavbar';
import { CelestialContextCard } from './components/panels/CelestialContextCard';
import { RecruiterSummaryModal } from './components/panels/RecruiterSummaryModal';
import { UniverseBottomRightControls } from './components/controls/UniverseBottomRightControls';
import type { CameraRigHandle } from './components/solar-system/CameraRig';
import {
  FlightFighterHud,
  type FlightHudDomRefs,
} from './components/solar-system/FlightFighterHud';
import {
  MobileFlightControls,
  type TouchFlightInputState,
} from './components/solar-system/MobileFlightControls';
import { Universe2DFallback } from './components/solar-system/Universe2DFallback';
import { JourneyTimeline } from './components/timeline/JourneyTimeline';
import { celestialBodiesData, celestialBodiesMap } from './data/celestialBodies';
import { useUniversePerformance } from './hooks/useUniversePerformance';
import type {
  CelestialBodyId,
  Locale,
  NavSection,
  OrbitingBodyId,
  RuntimeTelemetrySnapshot,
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
  const [showHero, setShowHero] = useState(true);
  const [isHeroExiting, setIsHeroExiting] = useState(false);
  const [hasEnteredUniverse, setHasEnteredUniverse] = useState(false);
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
  const [isFlightMode, setIsFlightMode] = useState(false);
  const [hasActivatedFlight, setHasActivatedFlight] = useState(false);
  const [isFlightAudioEnabled, setIsFlightAudioEnabled] = useState(false);
  const [isRecruiterOpen, setIsRecruiterOpen] = useState(false);
  const [resetFlightTrigger, setResetFlightTrigger] = useState(0);
  const [flightNearestBody, setFlightNearestBody] = useState<CelestialBodyId | null>(null);
  const [flightLockedBody, setFlightLockedBody] = useState<CelestialBodyId | null>(null);
  const [flightAtBoundary, setFlightAtBoundary] = useState(false);
  const [collectedTechs, setCollectedTechs] = useState<
    Array<{ id: string; name: string; color: string }>
  >([]);
  const [trophyToast, setTrophyToast] = useState<{
    title: string;
    subtitle: string;
    completedAll: boolean;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const heroExitTimerRef = useRef<number | null>(null);
  const cameraRigRef = useRef<CameraRigHandle>(null);
  const flightHudRefs = useRef<FlightHudDomRefs>({
    speedText: null,
    rpmText: null,
    rpmBarMask: null,
    impactBanner: null,
    lockBox: null,
    lockLabel: null,
  });
  const touchFlightInputRef = useRef<TouchFlightInputState>({
    joyX: 0,
    joyY: 0,
    turbo: false,
    fire: false,
    firePending: false,
  });
  const perf = useUniversePerformance();
  const telemetryRef = useRef<RuntimeTelemetrySnapshot>({
    fps: 60,
    calls: 0,
    triangles: 0,
    textures: 0,
    dpr: perf.maxPixelRatio,
    webglVersion: perf.webglSupported ? 'WebGL2' : '2D',
  });

  const isTouchFlight = perf.isTouchDevice;
  const canUseFlightMode = perf.webglSupported;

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

  const handleCollectTechnology = useCallback(
    (tech: { id: string; name: string; color: string }) => {
      setCollectedTechs((prev) => {
        if (prev.some((t) => t.id === tech.id)) return prev;
        const next = [...prev, tech];
        const total = 12;
        const completedAll = next.length >= total;
        if (toastTimerRef.current !== null) {
          window.clearTimeout(toastTimerRef.current);
        }
        setTrophyToast({
          title: completedAll
            ? locale === 'pt'
              ? 'Stack Completa Coletada!'
              : 'Full Stack Collected!'
            : locale === 'pt'
              ? 'Tecnologia Desbloqueada'
              : 'Technology Unlocked',
          subtitle: `${tech.name} (${next.length}/${total})`,
          completedAll,
        });
        toastTimerRef.current = window.setTimeout(() => {
          setTrophyToast(null);
        }, 3000);
        return next;
      });
    },
    [locale],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (heroExitTimerRef.current !== null) {
        window.clearTimeout(heroExitTimerRef.current);
      }
      spaceAudio.dispose();
    };
  }, []);

  // Ensure turbine synthesizer & touch inputs reset cleanly whenever Flight Mode turns off
  useEffect(() => {
    if (!isFlightMode) {
      spaceAudio.silenceEngine();
      touchFlightInputRef.current.joyX = 0;
      touchFlightInputRef.current.joyY = 0;
      touchFlightInputRef.current.turbo = false;
      touchFlightInputRef.current.fire = false;
      touchFlightInputRef.current.firePending = false;
    }
  }, [isFlightMode]);

  const handleToggleFlightAudio = useCallback(() => {
    const enabled = spaceAudio.toggle();
    setIsFlightAudioEnabled(enabled);
  }, []);

  // Silent background preload while visitor is on the Hero cover (no 3D frame loop runs)
  useEffect(() => {
    if (!showHero || hasEnteredUniverse) return;

    const triggerPreload = () => {
      void import('./components/solar-system/SolarSystemCanvas');
      void import('./lib/solarModels');
      const img = new Image();
      img.src = '/assets/cosmic-background.jpg';
    };

    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (idleWin.requestIdleCallback) {
      const idleId = idleWin.requestIdleCallback(triggerPreload, { timeout: 1200 });
      return () => idleWin.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(triggerPreload, 300);
    return () => window.clearTimeout(timer);
  }, [hasEnteredUniverse, showHero]);

  const handleResetOverview = useCallback(() => {
    setIsFlightMode(false);
    setFlightNearestBody(null);
    setFlightLockedBody(null);
    setFlightAtBoundary(false);
    setSelectedBody(null);
    setActivePanel(null);
    setSelectedTechId(null);
    setSelectedMilestoneId(null);
    setHoveredBody(null);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const handleExitFlight = useCallback(() => {
    setIsFlightMode(false);
    setFlightNearestBody(null);
    setFlightLockedBody(null);
    setFlightAtBoundary(false);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const handleToggleFlightMode = useCallback(() => {
    setIsFlightMode((prev) => {
      if (!prev) {
        setHasActivatedFlight(true);
        setActivePanel(null);
        setSelectedBody(null);
        setSelectedMilestoneId(null);
        setSelectedTechId(null);
        setHoveredBody(null);
        setFlightNearestBody(null);
        setFlightLockedBody(null);
        setFlightAtBoundary(false);
        return true;
      }
      setFlightNearestBody(null);
      setFlightLockedBody(null);
      setFlightAtBoundary(false);
      setResetTrigger((r) => r + 1);
      return false;
    });
  }, []);

  const openBodyDetailDrawer = useCallback((bodyId: CelestialBodyId) => {
    setIsFlightMode(false);
    setFlightNearestBody(null);
    setFlightLockedBody(null);
    setFlightAtBoundary(false);
    setSelectedMilestoneId(null);
    setSelectedTechId(null);
    setSelectedBody(bodyId);
    if (bodyId === 'sun') {
      setActivePanel({ kind: 'sun' });
      return;
    }
    setActivePanel({ kind: 'planet', planetId: bodyId });
  }, []);

  const handleSelectNav = useCallback(
    (section: NavSection) => {
      setIsFlightMode(false);
      setFlightNearestBody(null);
      setFlightLockedBody(null);
      setFlightAtBoundary(false);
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

  const handleEnterUniverse = useCallback(
    (target: HeroNavigationTarget = 'overview') => {
      if (heroExitTimerRef.current !== null) {
        window.clearTimeout(heroExitTimerRef.current);
      }

      setHasEnteredUniverse(true);
      if (target === 'flight') {
        setHasActivatedFlight(true);
        setActivePanel(null);
        setSelectedBody(null);
        setSelectedMilestoneId(null);
        setSelectedTechId(null);
        setHoveredBody(null);
        setFlightNearestBody(null);
        setFlightLockedBody(null);
        setFlightAtBoundary(false);
        setIsFlightMode(true);
      } else if (target === 'about') {
        openBodyDetailDrawer('mercury');
      } else if (target === 'journey') {
        setActivePanel({ kind: 'journey' });
      } else if (target === 'projects') {
        setActivePanel({ kind: 'projects' });
      } else if (target === 'contact') {
        setActivePanel({ kind: 'contact' });
      } else {
        handleResetOverview();
      }

      if (perf.prefersReducedMotion) {
        setShowHero(false);
        setIsHeroExiting(false);
        return;
      }

      setIsHeroExiting(true);
      heroExitTimerRef.current = window.setTimeout(() => {
        setShowHero(false);
        setIsHeroExiting(false);
      }, 380);
    },
    [handleResetOverview, openBodyDetailDrawer, perf.prefersReducedMotion],
  );

  const handleReturnHome = useCallback(() => {
    if (heroExitTimerRef.current !== null) {
      window.clearTimeout(heroExitTimerRef.current);
    }
    setIsFlightMode(false);
    setFlightNearestBody(null);
    setFlightLockedBody(null);
    setFlightAtBoundary(false);
    setHoveredBody(null);
    setIsHeroExiting(false);
    setShowHero(true);
  }, []);

  // Reset cursor on panel change & handle Escape + Left/Right keyboard body navigation
  useEffect(() => {
    document.body.style.cursor = 'auto';
  }, [activePanel, selectedBody]);

  useEffect(() => {
    if (isFlightMode || showHero) return;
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
  }, [
    handleResetOverview,
    isDetailDrawerOpen,
    isFlightMode,
    openBodyDetailDrawer,
    selectedBody,
    showHero,
  ]);

  const effectiveWebgl = perf.webglSupported ? webglVersion : '2D';
  const nearestFlightBodyConfig = flightNearestBody
    ? celestialBodiesMap.get(flightNearestBody)
    : undefined;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#030712] text-slate-100">
      <HeroLanding
        isVisible={showHero}
        locale={locale}
        isExiting={isHeroExiting}
        canUseFlightMode={canUseFlightMode}
        onExplore3D={handleEnterUniverse}
        onToggleLocale={() => setLocale((prev) => (prev === 'pt' ? 'en' : 'pt'))}
        onOpenRecruiter={() => setIsRecruiterOpen(true)}
      />

      {hasEnteredUniverse && (
        <>
          {/* Top Translucent HUD Header */}
          <TopNavbar
            locale={locale}
            activeNav={activeNav}
            selectedBody={selectedBody}
            loadedBodiesCount={loadedBodiesCount}
            isOverview={isOverview}
            isOrbitPaused={isOrbitPaused}
            isFlightMode={isFlightMode}
            canUseFlightMode={canUseFlightMode}
            onSelectNav={handleSelectNav}
            onSelectBody={openBodyDetailDrawer}
            onToggleLocale={() => setLocale((prev) => (prev === 'pt' ? 'en' : 'pt'))}
            onToggleOrbitPause={() => setIsOrbitPaused((prev) => !prev)}
            onToggleFlightMode={handleToggleFlightMode}
            onResetOverview={handleResetOverview}
            onReturnHome={handleReturnHome}
            onOpenRecruiter={() => setIsRecruiterOpen(true)}
          />

          {/* Main 3D Solar System & Cosmic Stage */}
          <main
            aria-hidden={showHero}
            className={`relative h-full w-full ${showHero ? 'pointer-events-none invisible' : ''}`}
          >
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
                isFlightMode={isFlightMode}
                isTouchFlight={isTouchFlight}
                hasActivatedFlight={hasActivatedFlight}
                resetFlightTrigger={resetFlightTrigger}
                collectedTechIds={collectedTechs.map((t) => t.id)}
                flightHudRefs={flightHudRefs}
                touchInputRef={touchFlightInputRef}
                showConstellations={showConstellations}
                selectedTechId={selectedTechId}
                isOverview={isOverview}
                isOrbitPaused={isOrbitPaused}
                isPaused={showHero}
                resetTrigger={resetTrigger}
                cameraRigRef={cameraRigRef}
                telemetryRef={telemetryRef}
                onLoadedBodiesCount={setLoadedBodiesCount}
                onWebglContextDetected={setWebglVersion}
                onSelectBody={openBodyDetailDrawer}
                onHoverBodyChange={setHoveredBody}
                onSelectTech={handleSelectTech}
                onClearSelection={handleResetOverview}
                onCollectTechnology={handleCollectTechnology}
                onFlightNearestBodyChange={setFlightNearestBody}
                onFlightLockedTargetChange={setFlightLockedBody}
                onFlightBoundaryWarningChange={setFlightAtBoundary}
                onFlightExploreNearest={openBodyDetailDrawer}
                onExitFlight={handleExitFlight}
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
            {!isFlightMode &&
              (!isDetailDrawerOpen ||
                activePanel?.kind === 'planet' ||
                activePanel?.kind === 'sun') && (
                <CelestialContextCard
                  locale={locale}
                  activeBodyId={activeContextBody}
                  isSelectedInScene={selectedBody !== null}
                  onExploreBody={openBodyDetailDrawer}
                  onNavigateSection={handleSelectNav}
                  onResetOverview={handleResetOverview}
                />
              )}

            {/* Trophy Notification Toast (pure CSS transform & opacity, zero blur) */}
            {trophyToast && (
              <div
                role="status"
                aria-live="polite"
                className={`pointer-events-none fixed left-1/2 z-40 animate-toast-in flex items-center gap-2.5 rounded-xl border border-amber-400/45 bg-[#080d1a]/95 px-4 py-2 shadow-xl ${
                  isFlightMode && isTouchFlight ? 'top-[114px]' : 'top-[68px]'
                }`}
              >
                <Trophy
                  className={`h-4 w-4 shrink-0 ${
                    trophyToast.completedAll ? 'text-amber-300' : 'text-sky-300'
                  }`}
                />
                <div className="leading-tight">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white">
                    {trophyToast.title}
                  </div>
                  <div className="text-xs font-medium text-amber-200">{trophyToast.subtitle}</div>
                </div>
              </div>
            )}

            {/* Flight Mode Fighter HUD, Mobile Multi-Touch Controls, Key Guide, Left Collected Stack List & Proximity Pills */}
            {isFlightMode && (
              <>
                <FlightFighterHud
                  locale={locale}
                  lockedBodyId={flightLockedBody}
                  hudRefs={flightHudRefs}
                  isTouchFlight={isTouchFlight}
                />

                {isTouchFlight && (
                  <MobileFlightControls
                    locale={locale}
                    lockedBodyId={flightLockedBody}
                    touchInputRef={touchFlightInputRef}
                    onOpenLockedBody={openBodyDetailDrawer}
                    onExitFlight={handleExitFlight}
                  />
                )}

                {/* Compact Vertical Collected Stack List (left side, pointer-events: none, no blur) */}
                <div
                  className={`pointer-events-none fixed left-3 sm:left-6 z-20 rounded-xl border border-white/12 bg-[#080d1a]/80 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-[11px] text-slate-200 min-w-[116px] sm:min-w-[132px] ${
                    isTouchFlight ? 'top-[68px]' : 'top-[74px]'
                  }`}
                >
                  <div className="font-mono font-bold tracking-wider text-sky-300">
                    STACK {collectedTechs.length}/12
                  </div>
                  {collectedTechs.length > 0 && (
                    <ul className="mt-1 space-y-0.5 max-h-[84px] md:max-h-none overflow-hidden">
                      {collectedTechs.map((tech) => (
                        <li key={tech.id} className="flex items-center gap-1.5 text-slate-100">
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: tech.color }}
                          />
                          <span className="truncate">{tech.name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="button"
                  data-ui="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  onWheel={(e) => e.stopPropagation()}
                  onClick={handleToggleFlightAudio}
                  aria-pressed={isFlightAudioEnabled}
                  aria-label={
                    isFlightAudioEnabled
                      ? locale === 'pt'
                        ? 'Silenciar áudio espacial'
                        : 'Mute space audio'
                      : locale === 'pt'
                        ? 'Ativar áudio espacial'
                        : 'Enable space audio'
                  }
                  className={
                    isTouchFlight
                      ? 'fixed right-[92px] top-[68px] z-30 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#080d1a]/90 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-sky-400/55 hover:text-white transition-colors'
                      : 'fixed bottom-[64px] left-3 sm:left-6 z-20 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#080d1a]/90 px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:border-sky-400/55 hover:text-white transition-colors'
                  }
                >
                  {isFlightAudioEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span className={isTouchFlight ? 'hidden sm:inline' : ''}>
                    {isFlightAudioEnabled
                      ? locale === 'pt'
                        ? 'Som Ativo'
                        : 'Audio On'
                      : locale === 'pt'
                        ? 'Som Mudo'
                        : 'Audio Muted'}
                  </span>
                </button>

                {!isTouchFlight && (
                  <div
                    data-ui="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    onWheel={(e) => e.stopPropagation()}
                    className="fixed bottom-4 left-3 sm:left-6 z-20 flex max-w-[330px] sm:max-w-[380px] items-center gap-2 rounded-xl px-3 py-1.5 hud-glass text-[10px] leading-snug text-slate-200"
                  >
                    <Rocket className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span>
                      {locale === 'pt'
                        ? 'WASD Mover • Espaço/Ctrl Altura • Shift Boost • Clique/X Laser • F Explorar • R Reset • Esc Sair'
                        : 'WASD Move • Space/Ctrl Altitude • Shift Boost • Click/X Laser • F Explore • R Reset • Esc Exit'}
                    </span>
                  </div>
                )}

                {(nearestFlightBodyConfig || flightAtBoundary) && (
                  <div
                    data-ui="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    onWheel={(e) => e.stopPropagation()}
                    aria-live="polite"
                    className={`fixed left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 ${
                      isTouchFlight ? 'bottom-[138px]' : 'bottom-[96px]'
                    }`}
                  >
                    {flightAtBoundary && (
                      <button
                        type="button"
                        onClick={() => setResetFlightTrigger((prev) => prev + 1)}
                        className="rounded-full border border-amber-400/50 bg-amber-950/90 px-4 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-900/95 transition-colors"
                      >
                        {isTouchFlight
                          ? locale === 'pt'
                            ? 'Limite do Sistema Solar — Toque para retornar'
                            : 'Solar System Boundary — Tap to return'
                          : locale === 'pt'
                            ? 'Limite do Sistema Solar — Pressione [R] para retornar'
                            : 'Solar System Boundary — Press [R] to return'}
                      </button>
                    )}

                    {nearestFlightBodyConfig && (
                      <button
                        type="button"
                        onClick={() => openBodyDetailDrawer(nearestFlightBodyConfig.id)}
                        className="rounded-full border border-sky-400/50 px-4 py-1.5 text-xs font-semibold text-white hud-glass hover:border-sky-300 transition-colors"
                      >
                        <span
                          className="mr-2 inline-block h-2 w-2 rounded-full align-middle"
                          style={{ backgroundColor: nearestFlightBodyConfig.primaryColor }}
                        />
                        <span>
                          {isTouchFlight
                            ? locale === 'pt'
                              ? `Perto de ${nearestFlightBodyConfig.name.pt} — Toque para explorar`
                              : `Near ${nearestFlightBodyConfig.name.en} — Tap to explore`
                            : locale === 'pt'
                              ? `Perto de ${nearestFlightBodyConfig.name.pt} — Pressione [F] para explorar`
                              : `Near ${nearestFlightBodyConfig.name.en} — Press [F] to explore`}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </>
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
                  telemetryRef={telemetryRef}
                  onClose={handleResetOverview}
                />
              )}
            </Suspense>
          </main>

          {/* Bottom-Center Chronological Timeline */}
          {!isFlightMode && (
            <JourneyTimeline
              locale={locale}
              selectedMilestoneId={selectedMilestoneId}
              prefersReducedMotion={perf.prefersReducedMotion}
              onSelectMilestone={handleSelectMilestone}
              onOpenFullJourney={() => handleSelectNav('journey')}
              onNavigateTarget={handleNavigateTimelineTarget}
            />
          )}

          {/* Bottom-Right Camera D-Pad, Knowledge Constellations Switch & Telemetry */}
          <UniverseBottomRightControls
            locale={locale}
            webglVersion={effectiveWebgl}
            showConstellations={showConstellations}
            isFlightMode={isFlightMode}
            isTouchFlight={isTouchFlight}
            telemetryRef={telemetryRef}
            onNudgeCamera={(az, pol) => cameraRigRef.current?.nudgeOrbit(az, pol)}
            onFocusSun={() => setSelectedBody('sun')}
            onResetOverview={handleResetOverview}
            onToggleConstellations={() => setShowConstellations((prev) => !prev)}
            onOpenTechnicalOverview={() => handleSelectNav('technical')}
          />
        </>
      )}

      <RecruiterSummaryModal
        isOpen={isRecruiterOpen}
        locale={locale}
        onClose={() => setIsRecruiterOpen(false)}
      />
    </div>
  );
}

export default App;
