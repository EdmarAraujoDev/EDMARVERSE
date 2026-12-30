import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Compass,
  EyeOff,
  Loader2,
  Rocket,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { spaceAudio } from './audio/spaceAudio';
import { DevTerminal } from './components/dev/DevTerminal';
import { CommunityStarInfoCard } from './components/community/CommunityStarInfoCard';
import { CommunityStarModal } from './components/community/CommunityStarModal';
import { AchievementInfoCard } from './components/panels/AchievementInfoCard';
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
import {
  achievementsMap,
  persistAchievementIds,
  readStoredAchievementIds,
  type AchievementId,
} from './data/achievements';
import {
  persistShipId,
  readStoredShipId,
  shipsData,
  shipsMap,
} from './data/ships';
import { useUniversePerformance } from './hooks/useUniversePerformance';
import { fetchCommunityStars, type CommunityStar } from './services/communityStars';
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
  const [showConstellations, setShowConstellations] = useState(true);
  const [hoveredBody, setHoveredBody] = useState<CelestialBodyId | null>(null);
  const [loadedBodiesCount, setLoadedBodiesCount] = useState<number>(celestialBodiesData.length);
  const [webglVersion, setWebglVersion] = useState<'WebGL2' | 'WebGL' | '2D'>('WebGL2');
  const [resetTrigger, setResetTrigger] = useState(0);
  const [isFlightMode, setIsFlightMode] = useState(false);
  const [hasActivatedFlight, setHasActivatedFlight] = useState(false);
  const [isFlightAudioEnabled, setIsFlightAudioEnabled] = useState(false);
  const [isAutoTourActive, setIsAutoTourActive] = useState(false);
  const [isCockpitCam, setIsCockpitCam] = useState(false);
  const [isWireframeMode, setIsWireframeMode] = useState(false);
  const [superBeamTrigger, setSuperBeamTrigger] = useState(0);
  const [isSuperBeamActive, setIsSuperBeamActive] = useState(false);
  const [isCinemaMode, setIsCinemaMode] = useState(false);
  const [cinemaNoticeVisible, setCinemaNoticeVisible] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [selectedShipId, setSelectedShipId] = useState<string>(() => readStoredShipId());
  const [isShipMenuOpen, setIsShipMenuOpen] = useState(false);
  const [isShipLoading, setIsShipLoading] = useState(false);
  const [isRecruiterOpen, setIsRecruiterOpen] = useState(false);
  const [communityStars, setCommunityStars] = useState<CommunityStar[]>([]);
  const [selectedCommunityStar, setSelectedCommunityStar] = useState<CommunityStar | null>(null);
  const [focusedCommunityStarId, setFocusedCommunityStarId] = useState<string | null>(null);
  const [isStarModalOpen, setIsStarModalOpen] = useState(false);
  const [unlockedAchievementIds, setUnlockedAchievementIds] = useState<string[]>(() =>
    readStoredAchievementIds(),
  );
  const [selectedAchievementId, setSelectedAchievementId] = useState<string | null>(null);
  const [resetFlightTrigger, setResetFlightTrigger] = useState(0);
  const [flightNearestBody, setFlightNearestBody] = useState<CelestialBodyId | null>(null);
  const [flightLockedBody, setFlightLockedBody] = useState<string | null>(null);
  const [flightAtBoundary, setFlightAtBoundary] = useState(false);
  const [exploredProjects, setExploredProjects] = useState<string[]>([]);
  const [collectedTechs, setCollectedTechs] = useState<
    Array<{ id: string; name: string; color: string }>
  >([]);
  const [trophyToast, setTrophyToast] = useState<{
    title: string;
    subtitle: string;
    completedAll: boolean;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const cinemaTimerRef = useRef<number | null>(null);
  const heroExitTimerRef = useRef<number | null>(null);
  const exploredProjectsRef = useRef<Set<string>>(new Set());
  const collectedTechIdsRef = useRef<Set<string>>(new Set());
  const unlockedAchievementsRef = useRef<Set<string>>(new Set(unlockedAchievementIds));

  const unlockAchievement = useCallback((id: AchievementId) => {
    if (unlockedAchievementsRef.current.has(id)) return;
    unlockedAchievementsRef.current.add(id);
    const next = Array.from(unlockedAchievementsRef.current);
    persistAchievementIds(next);
    setUnlockedAchievementIds(next);
  }, []);
  const lastShipWheelSwitchRef = useRef(0);
  const cameraRigRef = useRef<CameraRigHandle>(null);
  const flightHudRefs = useRef<FlightHudDomRefs>({
    speedText: null,
    rpmText: null,
    rpmBarMask: null,
    impactBanner: null,
    solarVignette: null,
    solarWarningBanner: null,
    lockBox: null,
    lockLabel: null,
    radarDots: {},
  });
  const touchFlightInputRef = useRef<TouchFlightInputState>({
    joyX: 0,
    joyY: 0,
    turbo: false,
    fire: false,
    firePending: false,
    rollRequest: 0,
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

  const showAchievementToast = useCallback(
    (title: string, subtitle: string, completedAll = false) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setTrophyToast({ title, subtitle, completedAll });
      toastTimerRef.current = window.setTimeout(() => {
        setTrophyToast(null);
      }, 3000);
    },
    [],
  );

  const handleExploreProject = useCallback(
    (projectId: string) => {
      if (exploredProjectsRef.current.has(projectId)) return;
      exploredProjectsRef.current.add(projectId);
      const count = exploredProjectsRef.current.size;
      setExploredProjects(Array.from(exploredProjectsRef.current));

      if (count === 1 && !unlockedAchievementsRef.current.has('first_project')) {
        unlockAchievement('first_project');
        showAchievementToast(
          locale === 'pt' ? 'Conquista Desbloqueada' : 'Achievement Unlocked',
          locale === 'pt' ? 'Primeiro Projeto Explorado (1/6)' : 'First Project Explored (1/6)',
          false,
        );
      } else if (count >= 6 && !unlockedAchievementsRef.current.has('all_projects')) {
        unlockAchievement('all_projects');
        showAchievementToast(
          locale === 'pt' ? 'Universo Completo!' : 'Complete Universe!',
          locale === 'pt' ? 'Todos os 6 Projetos Explorados (6/6)' : 'All 6 Projects Explored (6/6)',
          true,
        );
      }
    },
    [locale, showAchievementToast, unlockAchievement],
  );

  const handleMeteorDestroyedAchievement = useCallback(() => {
    if (unlockedAchievementsRef.current.has('meteors_5')) return;
    unlockAchievement('meteors_5');
    showAchievementToast(
      locale === 'pt' ? 'Conquista Desbloqueada' : 'Achievement Unlocked',
      locale === 'pt' ? '5 Meteoros Destruídos!' : '5 Meteors Destroyed!',
      false,
    );
  }, [locale, showAchievementToast, unlockAchievement]);

  const handleSurviveSolarHeatAchievement = useCallback(() => {
    if (unlockedAchievementsRef.current.has('survived_sun')) return;
    unlockAchievement('survived_sun');
    showAchievementToast(
      locale === 'pt' ? 'Conquista Desbloqueada' : 'Achievement Unlocked',
      locale === 'pt' ? 'Sobreviveu ao Sol!' : 'Survived the Sun!',
      false,
    );
  }, [locale, showAchievementToast, unlockAchievement]);

  const handleCollectTechnology = useCallback(
    (tech: { id: string; name: string; color: string }) => {
      if (collectedTechIdsRef.current.has(tech.id)) return;
      collectedTechIdsRef.current.add(tech.id);
      const count = collectedTechIdsRef.current.size;
      const total = 12;
      const completedAll = count >= total;
      setCollectedTechs((prev) => (prev.some((t) => t.id === tech.id) ? prev : [...prev, tech]));

      if (completedAll && !unlockedAchievementsRef.current.has('full_stack')) {
        unlockAchievement('full_stack');
      }
      showAchievementToast(
        completedAll
          ? locale === 'pt'
            ? 'Stack Completa Coletada!'
            : 'Full Stack Collected!'
          : locale === 'pt'
            ? 'Tecnologia Desbloqueada'
            : 'Technology Unlocked',
        `${tech.name} (${count}/${total})`,
        completedAll,
      );
    },
    [locale, showAchievementToast, unlockAchievement],
  );

  useEffect(() => {
    let active = true;
    void fetchCommunityStars().then((stars) => {
      if (active) setCommunityStars(stars);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCommunityStarCreated = useCallback((star: CommunityStar) => {
    setCommunityStars((prev) => [star, ...prev.filter((item) => item.id !== star.id)]);
  }, []);

  const handleFocusCommunityStar = useCallback((star: CommunityStar) => {
    setIsStarModalOpen(false);
    setActivePanel(null);
    setIsFlightMode(false);
    setSelectedBody(null);
    setSelectedMilestoneId(null);
    setSelectedTechId(null);
    setHoveredBody(null);
    setFocusedCommunityStarId(star.id);
    setSelectedCommunityStar(star);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (cinemaTimerRef.current !== null) {
        window.clearTimeout(cinemaTimerRef.current);
      }
      if (heroExitTimerRef.current !== null) {
        window.clearTimeout(heroExitTimerRef.current);
      }
      spaceAudio.dispose();
    };
  }, []);

  // Smart WebGL Fallback: open Recruiter Mode automatically instead of showing a black 3D viewport
  useEffect(() => {
    const isHeadlessJsdom =
      typeof navigator !== 'undefined' && /\bjsdom\b/i.test(navigator.userAgent);
    if (!perf.webglSupported && !isHeadlessJsdom) {
      setIsRecruiterOpen(true);
    }
  }, [perf.webglSupported]);

  // Ensure turbine synthesizer & touch/tour inputs reset cleanly whenever Flight Mode turns off
  useEffect(() => {
    if (!isFlightMode) {
      spaceAudio.silenceEngine();
      setIsAutoTourActive(false);
      setIsCockpitCam(false);
      setIsShipMenuOpen(false);
      touchFlightInputRef.current.joyX = 0;
      touchFlightInputRef.current.joyY = 0;
      touchFlightInputRef.current.turbo = false;
      touchFlightInputRef.current.fire = false;
      touchFlightInputRef.current.firePending = false;
      touchFlightInputRef.current.rollRequest = 0;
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
    setSelectedCommunityStar(null);
    setFocusedCommunityStarId(null);
    setSelectedAchievementId(null);
    setActivePanel(null);
    setSelectedTechId(null);
    setSelectedMilestoneId(null);
    setHoveredBody(null);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const handleExitFlight = useCallback(() => {
    setIsFlightMode(false);
    setIsAutoTourActive(false);
    setIsCockpitCam(false);
    setFlightNearestBody(null);
    setFlightLockedBody(null);
    setFlightAtBoundary(false);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const handleToggleCinema = useCallback(() => {
    setIsCinemaMode((prev) => {
      const next = !prev;
      if (cinemaTimerRef.current !== null) {
        window.clearTimeout(cinemaTimerRef.current);
      }
      if (next) {
        setIsTerminalOpen(false);
        setCinemaNoticeVisible(true);
        cinemaTimerRef.current = window.setTimeout(() => {
          setCinemaNoticeVisible(false);
        }, 2000);
      } else {
        setCinemaNoticeVisible(false);
      }
      return next;
    });
  }, []);

  const handleStartAutoTour = useCallback(() => {
    if (!canUseFlightMode) return;
    setShowHero(false);
    setIsHeroExiting(false);
    setHasEnteredUniverse(true);
    setHasActivatedFlight(true);
    setActivePanel(null);
    setSelectedBody(null);
    setSelectedMilestoneId(null);
    setSelectedTechId(null);
    setHoveredBody(null);
    setIsFlightMode(true);
    setIsAutoTourActive((prev) => !prev);
  }, [canUseFlightMode]);

  const handleFlightExploreTarget = useCallback(
    (targetId: string) => {
      if (targetId === 'voyager') {
        handleSelectNav('contact');
        return;
      }
      openBodyDetailDrawer(targetId as CelestialBodyId);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleToggleFlightMode = useCallback(() => {
    setIsFlightMode((prev) => {
      if (!prev) {
        setHasActivatedFlight(true);
        setActivePanel(null);
        setSelectedBody(null);
        setSelectedCommunityStar(null);
        setFocusedCommunityStarId(null);
        setSelectedAchievementId(null);
        setIsStarModalOpen(false);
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
    setSelectedCommunityStar(null);
    setFocusedCommunityStarId(null);
    setSelectedAchievementId(null);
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
      setSelectedAchievementId(null);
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
    setSelectedAchievementId(null);
    setSelectedTechId(tech.id);
    setActivePanel({ kind: 'technologies' });
  }, []);

  const handleSelectMilestone = useCallback((milestone: TimelineMilestone | null) => {
    setSelectedAchievementId(null);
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
      const activeEl = document.activeElement as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable ||
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement;
      if (isEditable) return;

      if (event.key === 'Escape') {
        if (isStarModalOpen) {
          setIsStarModalOpen(false);
          return;
        }
        if (selectedAchievementId) {
          setSelectedAchievementId(null);
          return;
        }
        if (selectedCommunityStar) {
          setSelectedCommunityStar(null);
          setFocusedCommunityStarId(null);
          return;
        }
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
    isStarModalOpen,
    openBodyDetailDrawer,
    selectedAchievementId,
    selectedBody,
    selectedCommunityStar,
    showHero,
  ]);

  // Global Hotkeys: H (Cinema), C (Cockpit Cam in Flight), ` / ~ (Dev Terminal)
  useEffect(() => {
    if (!hasEnteredUniverse || showHero) return;

    const onGlobalKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const activeEl = document.activeElement as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable ||
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement;
      if (isEditable || isStarModalOpen) return;

      if (event.key === '`' || event.key === '~' || event.code === 'Backquote') {
        event.preventDefault();
        setIsTerminalOpen((prev) => !prev);
        return;
      }

      if (event.code === 'KeyH') {
        event.preventDefault();
        handleToggleCinema();
        return;
      }

      if (event.code === 'KeyC' && isFlightMode) {
        event.preventDefault();
        setIsCockpitCam((prev) => !prev);
        return;
      }

      if (
        isFlightMode &&
        isAutoTourActive &&
        (event.code === 'KeyW' ||
          event.code === 'KeyA' ||
          event.code === 'KeyS' ||
          event.code === 'KeyD' ||
          event.code === 'KeyQ' ||
          event.code === 'KeyE' ||
          event.code === 'ArrowUp' ||
          event.code === 'ArrowDown' ||
          event.code === 'ArrowLeft' ||
          event.code === 'ArrowRight' ||
          event.code === 'ShiftLeft' ||
          event.code === 'ShiftRight' ||
          event.code === 'ControlLeft' ||
          event.code === 'ControlRight' ||
          event.code === 'Space')
      ) {
        setIsAutoTourActive(false);
      }
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [handleToggleCinema, hasEnteredUniverse, isAutoTourActive, isFlightMode, isStarModalOpen, showHero]);

  // Switch active 3D ship via mouse wheel in Flight Mode (~250ms throttle, disabled while any panel/modal/terminal is open)
  useEffect(() => {
    if (!hasEnteredUniverse || showHero || !isFlightMode) return;
    if (
      activePanel !== null ||
      isTerminalOpen ||
      isRecruiterOpen ||
      isStarModalOpen ||
      selectedCommunityStar !== null
    ) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 1) return;
      const now = performance.now();
      if (now - lastShipWheelSwitchRef.current < 250) return;
      lastShipWheelSwitchRef.current = now;

      const direction = event.deltaY > 0 ? 1 : -1;
      setSelectedShipId((prevId) => {
        const currentIndex = shipsData.findIndex((ship) => ship.id === prevId);
        const safeIndex = currentIndex >= 0 ? currentIndex : 0;
        const nextIndex = (safeIndex + direction + shipsData.length) % shipsData.length;
        const nextShip = shipsData[nextIndex] ?? shipsData[0]!;
        persistShipId(nextShip.id);
        return nextShip.id;
      });
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [
    activePanel,
    hasEnteredUniverse,
    isFlightMode,
    isRecruiterOpen,
    isStarModalOpen,
    isTerminalOpen,
    selectedCommunityStar,
    showHero,
  ]);

  const effectiveWebgl = perf.webglSupported ? webglVersion : '2D';
  const nearestFlightBodyConfig = flightNearestBody
    ? celestialBodiesMap.get(flightNearestBody)
    : undefined;

  return (
    <div className="relative h-screen h-[100dvh] w-screen overflow-hidden bg-[#030712] text-slate-100">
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
          {/* Top Translucent HUD Header (hidden during Cinema Mode) */}
          {!isCinemaMode && (
            <TopNavbar
              locale={locale}
              activeNav={activeNav}
              selectedBody={selectedBody}
              loadedBodiesCount={loadedBodiesCount}
              exploredCount={exploredProjects.length}
              isOverview={isOverview}
              isOrbitPaused={isOrbitPaused}
              isFlightMode={isFlightMode}
              canUseFlightMode={canUseFlightMode}
              qualityMode={perf.qualityMode}
              isTerminalOpen={isTerminalOpen}
              onSelectNav={handleSelectNav}
              onSelectBody={openBodyDetailDrawer}
              onToggleLocale={() => setLocale((prev) => (prev === 'pt' ? 'en' : 'pt'))}
              onToggleOrbitPause={() => setIsOrbitPaused((prev) => !prev)}
              onToggleFlightMode={handleToggleFlightMode}
              onToggleQualityMode={perf.toggleQualityMode}
              onToggleTerminal={() => setIsTerminalOpen((prev) => !prev)}
              onResetOverview={handleResetOverview}
              onReturnHome={handleReturnHome}
              onOpenRecruiter={() => setIsRecruiterOpen(true)}
              onOpenLeaveStar={() => {
                setSelectedCommunityStar(null);
                setIsStarModalOpen(true);
              }}
            />
          )}

          {/* Discreet Top-Right Exploration Counter (Overview Desktop/Tablet) */}
          {!isCinemaMode && !isFlightMode && !showHero && (
            <div
              data-ui="true"
              className="pointer-events-none fixed right-3 sm:right-6 top-[62px] z-20 hidden md:inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#080d1a]/88 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-slate-200"
            >
              <Trophy className="h-3 w-3 text-amber-300" />
              <span>
                {locale === 'pt'
                  ? `Explorados: ${exploredProjects.length}/6`
                  : `Explored: ${exploredProjects.length}/6`}
              </span>
            </div>
          )}

          {/* Brief Cinema Mode Restore Prompt (auto-fades after 2s) */}
          {isCinemaMode && cinemaNoticeVisible && (
            <div
              role="status"
              className="pointer-events-none fixed top-5 left-1/2 -translate-x-1/2 z-50 rounded-full border border-white/20 bg-[#080d1a]/90 px-4 py-1.5 font-mono text-xs font-medium text-white shadow-xl"
            >
              {locale === 'pt'
                ? 'Modo Cinema — Pressione H para restaurar'
                : 'Cinema Mode — Press H to restore'}
            </div>
          )}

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
                isAutoTourActive={isAutoTourActive}
                isCockpitCam={isCockpitCam}
                isWireframeMode={isWireframeMode}
                superBeamTrigger={superBeamTrigger}
                selectedShipId={selectedShipId}
                hasActivatedFlight={hasActivatedFlight}
                resetFlightTrigger={resetFlightTrigger}
                collectedTechIds={collectedTechs.map((t) => t.id)}
                flightHudRefs={flightHudRefs}
                touchInputRef={touchFlightInputRef}
                showConstellations={showConstellations}
                selectedTechId={selectedTechId}
                communityStars={communityStars}
                selectedCommunityStarId={selectedCommunityStar?.id ?? null}
                focusedCommunityStarId={focusedCommunityStarId}
                unlockedAchievementIds={unlockedAchievementIds}
                selectedAchievementId={selectedAchievementId}
                isOverview={isOverview}
                isOrbitPaused={isOrbitPaused}
                isPaused={showHero}
                resetTrigger={resetTrigger}
                cameraRigRef={cameraRigRef}
                telemetryRef={telemetryRef}
                onLoadedBodiesCount={setLoadedBodiesCount}
                onWebglContextDetected={setWebglVersion}
                onSelectBody={(bodyId) => {
                  setSelectedAchievementId(null);
                  setSelectedCommunityStar(null);
                  openBodyDetailDrawer(bodyId);
                }}
                onHoverBodyChange={setHoveredBody}
                onSelectTech={handleSelectTech}
                onSelectCommunityStar={(star) => {
                  setActivePanel(null);
                  setSelectedBody(null);
                  setSelectedAchievementId(null);
                  setFocusedCommunityStarId(star?.id ?? null);
                  setSelectedCommunityStar(star);
                }}
                onSelectAchievement={(achievementId) => {
                  setActivePanel(null);
                  setSelectedBody(null);
                  setSelectedCommunityStar(null);
                  setFocusedCommunityStarId(null);
                  setSelectedAchievementId(achievementId);
                }}
                onClearSelection={handleResetOverview}
                onCollectTechnology={handleCollectTechnology}
                onFlightNearestBodyChange={setFlightNearestBody}
                onFlightLockedTargetChange={setFlightLockedBody}
                onFlightBoundaryWarningChange={setFlightAtBoundary}
                onFlightExploreNearest={handleFlightExploreTarget}
                onCancelAutoTour={() => setIsAutoTourActive(false)}
                onShipLoadingChange={setIsShipLoading}
                onSuperBeamStateChange={setIsSuperBeamActive}
                onMeteorDestroyed={handleMeteorDestroyedAchievement}
                onSurviveSolarHeat={handleSurviveSolarHeatAchievement}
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
            {!isCinemaMode &&
              !isFlightMode &&
              !(perf.isMobile && isDetailDrawerOpen) &&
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

            {/* Trophy & Achievement Notification Toast (pure CSS transform & opacity, zero blur) */}
            {trophyToast && !isCinemaMode && (
              <div
                role="status"
                aria-live="polite"
                className={`pointer-events-none fixed left-1/2 z-40 animate-toast-in flex items-center gap-2.5 rounded-xl border border-amber-400/45 bg-[#080d1a]/95 px-4 py-2 shadow-xl ${
                  isFlightMode && isTouchFlight ? 'top-[114px]' : 'top-[106px]'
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

            {/* Flight Mode Fighter HUD, Tactical Bar, Mobile Multi-Touch Controls, Stack & Proximity Pills */}
            {isFlightMode && (
              <>
                <FlightFighterHud
                  locale={locale}
                  lockedBodyId={flightLockedBody}
                  hudRefs={flightHudRefs}
                  isTouchFlight={isTouchFlight}
                  isCinemaMode={isCinemaMode}
                />

                {!isCinemaMode && (
                  <>
                    {/* Desktop Tactical Top Strip (Ship Selector, Tour Auto, CAM, Raio-X, Cinema, Explorados) */}
                    {!isTouchFlight && (
                      <div
                        data-ui="true"
                        onPointerDown={(e) => e.stopPropagation()}
                        onWheel={!isFlightMode ? (e) => e.stopPropagation() : undefined}
                        className="fixed left-1/2 top-[64px] -translate-x-1/2 z-20 flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#080d1a]/88 px-2.5 py-1 text-[10px] font-mono text-slate-200"
                      >
                        {/* 3D Ship Model Selector Dropdown */}
                        <div className="relative pr-1.5 border-r border-white/10">
                          <button
                            type="button"
                            onClick={() => setIsShipMenuOpen((prev) => !prev)}
                            aria-expanded={isShipMenuOpen}
                            aria-label={locale === 'pt' ? 'Selecionar Nave 3D' : 'Select 3D Ship'}
                            className="inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.04] px-2 py-0.5 text-cyan-200 hover:border-cyan-400/50 hover:text-white transition-colors"
                          >
                            {isShipLoading ? (
                              <Loader2 className="h-3 w-3 animate-spin text-amber-300" />
                            ) : (
                              <Rocket className="h-3 w-3 text-amber-300" />
                            )}
                            <span>{(shipsMap.get(selectedShipId) ?? shipsData[0]!).name[locale]}</span>
                            <ChevronDown className="h-3 w-3 text-slate-400" />
                          </button>

                          {isShipMenuOpen && (
                            <div
                              role="menu"
                              aria-label={locale === 'pt' ? 'Naves disponíveis' : 'Available ships'}
                              className="absolute left-0 top-full mt-1.5 z-40 w-44 rounded-xl border border-white/15 bg-[#080d1a] p-1 shadow-2xl"
                            >
                              {shipsData.map((ship) => {
                                const isActive = ship.id === selectedShipId;
                                return (
                                  <button
                                    key={ship.id}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setSelectedShipId(ship.id);
                                      persistShipId(ship.id);
                                      setIsShipMenuOpen(false);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                                      isActive
                                        ? 'bg-sky-500/20 text-white font-semibold'
                                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                                    }`}
                                  >
                                    <span>{ship.name[locale]}</span>
                                    <span
                                      className="h-2 w-2 rounded-full shrink-0"
                                      style={{ backgroundColor: ship.accentColor }}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsAutoTourActive((prev) => !prev)}
                          aria-pressed={isAutoTourActive}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${
                            isAutoTourActive
                              ? 'bg-amber-500/25 text-amber-200 border border-amber-400/55'
                              : 'hover:bg-white/10 text-slate-200'
                          }`}
                        >
                          <Compass className="h-3 w-3" />
                          <span>Tour Auto</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsCockpitCam((prev) => !prev)}
                          aria-pressed={isCockpitCam}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${
                            isCockpitCam
                              ? 'bg-sky-500/25 text-sky-200 border border-sky-400/55'
                              : 'hover:bg-white/10 text-slate-200'
                          }`}
                        >
                          <Camera className="h-3 w-3" />
                          <span>CAM (C)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSuperBeamTrigger((prev) => prev + 1)}
                          aria-pressed={isSuperBeamActive}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${
                            isSuperBeamActive
                              ? 'bg-cyan-500/35 text-cyan-100 border border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.5)]'
                              : 'hover:bg-white/10 text-cyan-200'
                          }`}
                        >
                          <Zap className="h-3 w-3 text-cyan-300" />
                          <span>Raio-X (X)</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleToggleCinema}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-slate-200 hover:bg-white/10 transition-colors"
                        >
                          <EyeOff className="h-3 w-3" />
                          <span>Cinema (H)</span>
                        </button>

                        <span className="border-l border-white/10 pl-1.5 text-amber-300 font-semibold">
                          {locale === 'pt'
                            ? `Explorados: ${exploredProjects.length}/6`
                            : `Explored: ${exploredProjects.length}/6`}
                        </span>
                      </div>
                    )}

                    {/* Mobile Compact Ship Selector & Tour Auto below STACK */}
                    {isTouchFlight && (
                      <div
                        data-ui="true"
                        onPointerDown={(e) => e.stopPropagation()}
                        className="fixed left-3 top-[106px] z-20 flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#080d1a]/88 px-2 py-1"
                      >
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setIsShipMenuOpen((prev) => !prev)}
                            aria-expanded={isShipMenuOpen}
                            aria-label={locale === 'pt' ? 'Selecionar Nave 3D' : 'Select 3D Ship'}
                            className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-200"
                          >
                            {isShipLoading ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin text-amber-300" />
                            ) : (
                              <Rocket className="h-2.5 w-2.5 text-amber-300" />
                            )}
                            <span>{(shipsMap.get(selectedShipId) ?? shipsData[0]!).name[locale]}</span>
                            <ChevronDown className="h-2.5 w-2.5 text-slate-400" />
                          </button>

                          {isShipMenuOpen && (
                            <div
                              role="menu"
                              aria-label={locale === 'pt' ? 'Naves disponíveis' : 'Available ships'}
                              className="absolute left-0 top-full mt-1 z-40 w-40 rounded-xl border border-white/15 bg-[#080d1a] p-1 shadow-2xl"
                            >
                              {shipsData.map((ship) => (
                                <button
                                  key={ship.id}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setSelectedShipId(ship.id);
                                    persistShipId(ship.id);
                                    setIsShipMenuOpen(false);
                                  }}
                                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left font-mono text-[10px] ${
                                    ship.id === selectedShipId
                                      ? 'bg-sky-500/25 text-white font-semibold'
                                      : 'text-slate-300 hover:bg-white/10'
                                  }`}
                                >
                                  <span>{ship.name[locale]}</span>
                                  <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: ship.accentColor }}
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsAutoTourActive((prev) => !prev)}
                          aria-pressed={isAutoTourActive}
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            isAutoTourActive
                              ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                              : 'bg-white/5 text-slate-200'
                          }`}
                        >
                          Tour
                        </button>
                      </div>
                    )}

                    {isTouchFlight && (
                      <MobileFlightControls
                        locale={locale}
                        lockedBodyId={flightLockedBody}
                        isCockpitCam={isCockpitCam}
                        touchInputRef={touchFlightInputRef}
                        onOpenLockedBody={handleFlightExploreTarget}
                        onToggleCamera={() => setIsCockpitCam((prev) => !prev)}
                        onExitFlight={handleExitFlight}
                      />
                    )}

                    {/* Compact Vertical Collected Stack List */}
                    <div
                      className={`pointer-events-none fixed left-3 sm:left-6 z-20 rounded-xl border border-white/12 bg-[#080d1a]/80 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-[11px] text-slate-200 min-w-[116px] sm:min-w-[132px] ${
                        isTouchFlight ? 'top-[68px]' : 'top-[74px]'
                      }`}
                    >
                      <div className="font-mono font-bold tracking-wider text-sky-300">
                        STACK {collectedTechs.length}/12
                      </div>
                      {collectedTechs.length > 0 && (
                        <ul className="mt-1 space-y-0.5 max-h-[84px] md:max-h-[140px] overflow-hidden">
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
                          ? 'fixed right-[154px] top-[68px] z-30 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#080d1a]/90 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-sky-400/55 hover:text-white transition-colors'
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
                        className="fixed bottom-4 left-3 sm:left-6 z-20 flex max-w-[430px] items-center gap-2 rounded-xl px-3 py-1.5 hud-glass text-[10px] leading-snug text-slate-200"
                      >
                        <Rocket className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                        <span>
                          {locale === 'pt'
                            ? 'W/A/S/D Voar • Espaço/Ctrl Pitch • Q/E Roll • Shift Boost • Scroll Nave • Clique Laser • X Super Raio • C Cam'
                            : 'W/A/S/D Fly • Space/Ctrl Pitch • Q/E Roll • Shift Boost • Scroll Ship • Click Laser • X Super Ray • C Cam'}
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
              </>
            )}

            {/* Contextual Detailed Panels */}
            {!isCinemaMode && (
              <Suspense fallback={null}>
                {activePanel?.kind === 'planet' && (
                  <PlanetDetailPanel
                    key={`planet-${activePanel.planetId}`}
                    planetId={activePanel.planetId}
                    locale={locale}
                    communityStarsCount={communityStars.length}
                    onCommunityStarCreated={handleCommunityStarCreated}
                    onFocusCommunityStar={handleFocusCommunityStar}
                    onExploreProject={handleExploreProject}
                    onClose={handleResetOverview}
                    onNavigateSection={handleSelectNav}
                    onSelectPlanet={openBodyDetailDrawer}
                  />
                )}
                {activePanel?.kind === 'projects' && (
                  <ProjectsPanel
                    key="projects"
                    locale={locale}
                    onExploreProject={handleExploreProject}
                    onClose={handleResetOverview}
                  />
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
                  communityStarsCount={communityStars.length}
                  onCommunityStarCreated={handleCommunityStarCreated}
                  onFocusCommunityStar={handleFocusCommunityStar}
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
            )}
          </main>

          {/* Bottom-Center Chronological Timeline (hidden during Flight & Cinema Mode) */}
          {!isFlightMode && !isCinemaMode && (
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
          {!isCinemaMode && (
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
          )}

          <DevTerminal
            isOpen={isTerminalOpen && !isCinemaMode}
            locale={locale}
            isWireframeMode={isWireframeMode}
            isAutoTourActive={isAutoTourActive}
            onClose={() => setIsTerminalOpen(false)}
            onGotoBody={(bodyId) => openBodyDetailDrawer(bodyId)}
            onStartFlight={() => {
              if (!isFlightMode && canUseFlightMode) {
                handleToggleFlightMode();
              }
            }}
            onToggleTour={handleStartAutoTour}
            onOpenCv={() => setIsRecruiterOpen(true)}
            onToggleWireframe={() => setIsWireframeMode((prev) => !prev)}
          />
        </>
      )}

      <RecruiterSummaryModal
        isOpen={isRecruiterOpen}
        locale={locale}
        webglUnavailableNotice={!perf.webglSupported}
        onExploreProject={handleExploreProject}
        onClose={() => setIsRecruiterOpen(false)}
      />

      {!isCinemaMode && (
        <CommunityStarInfoCard
          star={selectedCommunityStar}
          locale={locale}
          onClose={() => {
            setSelectedCommunityStar(null);
            setFocusedCommunityStarId(null);
          }}
        />
      )}

      {!isCinemaMode && selectedAchievementId && (
        <AchievementInfoCard
          achievement={achievementsMap.get(selectedAchievementId) ?? null}
          isUnlocked={unlockedAchievementIds.includes(selectedAchievementId)}
          locale={locale}
          onClose={() => setSelectedAchievementId(null)}
        />
      )}

      <CommunityStarModal
        isOpen={isStarModalOpen}
        locale={locale}
        starsCount={communityStars.length}
        onStarCreated={handleCommunityStarCreated}
        onFocusStar={handleFocusCommunityStar}
        onClose={() => setIsStarModalOpen(false)}
      />
    </div>
  );
}

export default App;
