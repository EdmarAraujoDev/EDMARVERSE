import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { celestialBodiesMap, orbitingBodiesData } from '../../data/celestialBodies';
import type { UniversePerformanceProfile } from '../../hooks/useUniversePerformance';
import { computeEllipticalOrbitPositionInto } from '../../lib/orbitMath';
import { disposeSolarModelsCache, useSolarSystemModels } from '../../lib/solarModels';
import { disposeCachedTextures } from '../../lib/textures';
import { clearExternalShipCache } from '../../lib/shipLoader';
import type {
  CameraInteractionState,
  CelestialBodyId,
  Locale,
  OrbitingBodyId,
  RuntimeTelemetrySnapshot,
  TechnologyNode,
} from '../../types/portfolio';
import { TechConstellations } from '../constellations/TechConstellations';
import { PlanetMesh, type OrbitingBodyHandles } from '../planets/PlanetMesh';
import type { FlightHudDomRefs } from './FlightFighterHud';
import type { TouchFlightInputState } from './MobileFlightControls';
import { CameraRig, type CameraRigHandle } from './CameraRig';
import { CommunityStarsField } from './CommunityStarsField';
import { CosmicEnvironment } from './CosmicEnvironment';
import {
  computeCommunityStarPositionInto,
  type CommunityStar,
} from '../../services/communityStars';
import { Sun } from './Sun';
import { AchievementsHall3D } from './AchievementsHall3D';
import { VoyagerProbe } from './VoyagerProbe';

const RocketFlightActor = lazy(() =>
  import('./RocketFlightActor').then((m) => ({
    default: m.RocketFlightActor,
  })),
);

interface SolarSystemCanvasProps {
  locale: Locale;
  perf: UniversePerformanceProfile;
  selectedBody: CelestialBodyId | null;
  activeContextBody: CelestialBodyId;
  hoveredBody: CelestialBodyId | null;
  isDetailDrawerOpen: boolean;
  isFlightMode: boolean;
  isTouchFlight?: boolean;
  isAutoTourActive?: boolean;
  isCockpitCam?: boolean;
  isWireframeMode?: boolean;
  superBeamTrigger?: number;
  selectedShipId?: string;
  hasActivatedFlight: boolean;
  resetFlightTrigger: number;
  collectedTechIds: string[];
  flightHudRefs?: MutableRefObject<FlightHudDomRefs>;
  touchInputRef?: MutableRefObject<TouchFlightInputState>;
  showConstellations: boolean;
  selectedTechId: string | null;
  communityStars?: CommunityStar[];
  selectedCommunityStarId?: string | null;
  focusedCommunityStarId?: string | null;
  unlockedAchievementIds?: readonly string[];
  selectedAchievementId?: string | null;
  isOverview: boolean;
  isOrbitPaused: boolean;
  isPaused?: boolean;
  resetTrigger: number;
  cameraRigRef?: RefObject<CameraRigHandle>;
  telemetryRef?: MutableRefObject<RuntimeTelemetrySnapshot>;
  onLoadedBodiesCount?: (count: number) => void;
  onWebglContextDetected?: (version: 'WebGL2' | 'WebGL') => void;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onHoverBodyChange?: (id: CelestialBodyId | null) => void;
  onSelectTech: (tech: TechnologyNode) => void;
  onSelectCommunityStar?: (star: CommunityStar | null) => void;
  onSelectAchievement?: (achievementId: string | null) => void;
  onClearSelection: () => void;
  onCollectTechnology: (tech: { id: string; name: string; color: string }) => void;
  onFlightNearestBodyChange: (bodyId: CelestialBodyId | null) => void;
  onFlightLockedTargetChange?: (bodyId: string | null) => void;
  onFlightBoundaryWarningChange: (atBoundary: boolean) => void;
  onFlightExploreNearest: (bodyId: string) => void;
  onCancelAutoTour?: () => void;
  onShipLoadingChange?: (loading: boolean) => void;
  onSuperBeamStateChange?: (firing: boolean) => void;
  onMeteorDestroyed?: () => void;
  onSurviveSolarHeat?: () => void;
  onExitFlight: () => void;
  fallback: ReactNode;
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface SolarSystemStageProps {
  locale: Locale;
  perf: UniversePerformanceProfile;
  selectedBody: CelestialBodyId | null;
  activeContextBody: CelestialBodyId;
  hoveredBody: CelestialBodyId | null;
  isDetailDrawerOpen: boolean;
  isFlightMode: boolean;
  isTouchFlight?: boolean;
  isAutoTourActive?: boolean;
  isCockpitCam?: boolean;
  isWireframeMode?: boolean;
  superBeamTrigger?: number;
  selectedShipId?: string;
  hasActivatedFlight: boolean;
  resetFlightTrigger: number;
  collectedTechIds: string[];
  flightHudRefs?: MutableRefObject<FlightHudDomRefs>;
  touchInputRef?: MutableRefObject<TouchFlightInputState>;
  showConstellations: boolean;
  selectedTechId: string | null;
  communityStars?: CommunityStar[];
  selectedCommunityStarId?: string | null;
  focusedCommunityStarId?: string | null;
  unlockedAchievementIds?: readonly string[];
  selectedAchievementId?: string | null;
  isOverview: boolean;
  isAnimating: boolean;
  resetTrigger: number;
  cameraRigRef?: RefObject<CameraRigHandle>;
  telemetryRef?: MutableRefObject<RuntimeTelemetrySnapshot>;
  onLoadedBodiesCount?: (count: number) => void;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onHoverBodyChange?: (id: CelestialBodyId | null) => void;
  onSelectTech: (tech: TechnologyNode) => void;
  onSelectCommunityStar?: (star: CommunityStar | null) => void;
  onSelectAchievement?: (achievementId: string | null) => void;
  onCollectTechnology: (tech: { id: string; name: string; color: string }) => void;
  onFlightNearestBodyChange: (bodyId: CelestialBodyId | null) => void;
  onFlightLockedTargetChange?: (bodyId: string | null) => void;
  onFlightBoundaryWarningChange: (atBoundary: boolean) => void;
  onFlightExploreNearest: (bodyId: string) => void;
  onCancelAutoTour?: () => void;
  onShipLoadingChange?: (loading: boolean) => void;
  onSuperBeamStateChange?: (firing: boolean) => void;
  onMeteorDestroyed?: () => void;
  onSurviveSolarHeat?: () => void;
  onExitFlight: () => void;
}

const INNER_ORBIT_IDS = new Set<CelestialBodyId>(['mercury', 'venus', 'earth', 'mars']);

function getResponsiveOverviewFov(width: number, height: number, isMobile: boolean): number {
  if (width < height) {
    return 62;
  }
  return isMobile ? 50 : 46;
}

/**
 * Synchronizes renderer drawing buffer, DPR, camera aspect & portrait/landscape FOV
 * directly from the canvas container via ResizeObserver + orientationchange, and
 * recovers cleanly from WebGL context loss.
 */
function CanvasLifecycleController({
  containerRef,
  perf,
  isFlightMode,
  onContextLostPermanent,
}: {
  containerRef: RefObject<HTMLDivElement>;
  perf: UniversePerformanceProfile;
  isFlightMode: boolean;
  onContextLostPermanent: () => void;
}) {
  const { gl, scene, camera, setSize, invalidate } = useThree();
  const contextLossTimerRef = useRef<number | null>(null);
  const orientationTimerRef = useRef<number | null>(null);
  const onLostRef = useRef(onContextLostPermanent);
  onLostRef.current = onContextLostPermanent;

  useEffect(() => {
    const domEl = gl.domElement;
    const container = containerRef.current ?? domEl.parentElement;

    const syncViewport = () => {
      const targetEl = containerRef.current ?? domEl.parentElement;
      const width = Math.max(1, targetEl?.clientWidth || window.innerWidth);
      const height = Math.max(1, targetEl?.clientHeight || window.innerHeight);

      gl.shadowMap.enabled = false;
      const targetDpr =
        perf.isMobile || perf.qualityMode === 'light'
          ? 1
          : Math.min(window.devicePixelRatio || 1, 1.5);
      gl.setPixelRatio(targetDpr);
      gl.toneMappingExposure = perf.isMobile ? 1.22 : 1.12;

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.near = 0.1;
        camera.far = 260;
        camera.aspect = width / height;
        if (!isFlightMode) {
          camera.fov = getResponsiveOverviewFov(width, height, perf.isMobile);
        }
        camera.updateProjectionMatrix();
      }

      setSize(width, height);
      gl.setSize(width, height, false);
      invalidate();
    };

    const handleOrientationChange = () => {
      syncViewport();
      if (orientationTimerRef.current !== null) {
        window.clearTimeout(orientationTimerRef.current);
      }
      // Mobile browsers sometimes settle dvh/clientHeight slightly after orientationchange fires
      orientationTimerRef.current = window.setTimeout(syncViewport, 120);
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      if (contextLossTimerRef.current !== null) {
        window.clearTimeout(contextLossTimerRef.current);
      }
      // Activate 2D fallback only if WebGL does not restore after 4s
      contextLossTimerRef.current = window.setTimeout(() => {
        onLostRef.current();
      }, 4000);
    };

    const handleContextRestored = () => {
      if (contextLossTimerRef.current !== null) {
        window.clearTimeout(contextLossTimerRef.current);
        contextLossTimerRef.current = null;
      }
      syncViewport();
      gl.render(scene, camera);
    };

    syncViewport();

    let resizeObserver: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        syncViewport();
      });
      resizeObserver.observe(container);
    }

    window.addEventListener('resize', syncViewport, { passive: true });
    window.addEventListener('orientationchange', handleOrientationChange, { passive: true });
    domEl.addEventListener('webglcontextlost', handleContextLost);
    domEl.addEventListener('webglcontextrestored', handleContextRestored);

    return () => {
      if (contextLossTimerRef.current !== null) {
        window.clearTimeout(contextLossTimerRef.current);
      }
      if (orientationTimerRef.current !== null) {
        window.clearTimeout(orientationTimerRef.current);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', handleOrientationChange);
      domEl.removeEventListener('webglcontextlost', handleContextLost);
      domEl.removeEventListener('webglcontextrestored', handleContextRestored);
    };
  }, [
    camera,
    containerRef,
    gl,
    invalidate,
    isFlightMode,
    perf.isMobile,
    perf.qualityMode,
    scene,
    setSize,
  ]);

  useEffect(() => {
    if (perf.isPageVisible) {
      invalidate();
    }
  }, [invalidate, perf.isPageVisible]);

  return null;
}

function isUiInteractionTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('[data-ui], a, button, [role="button"]'));
}

function SolarSystemStage({
  locale,
  perf,
  selectedBody,
  activeContextBody: _activeContextBody,
  hoveredBody,
  isDetailDrawerOpen,
  isFlightMode,
  isTouchFlight = false,
  isAutoTourActive = false,
  isCockpitCam = false,
  isWireframeMode = false,
  superBeamTrigger = 0,
  selectedShipId,
  hasActivatedFlight,
  resetFlightTrigger,
  collectedTechIds,
  flightHudRefs,
  touchInputRef,
  showConstellations,
  selectedTechId,
  communityStars = [],
  selectedCommunityStarId = null,
  focusedCommunityStarId = null,
  unlockedAchievementIds = [],
  selectedAchievementId = null,
  isOverview,
  isAnimating,
  resetTrigger,
  cameraRigRef,
  telemetryRef,
  onLoadedBodiesCount,
  onCameraMovedChange,
  onCameraStateChange,
  onSelectBody,
  onHoverBodyChange,
  onSelectTech,
  onSelectCommunityStar,
  onSelectAchievement,
  onCollectTechnology,
  onFlightNearestBodyChange,
  onFlightLockedTargetChange,
  onFlightBoundaryWarningChange,
  onFlightExploreNearest,
  onCancelAutoTour,
  onShipLoadingChange,
  onSuperBeamStateChange,
  onMeteorDestroyed,
  onSurviveSolarHeat,
  onExitFlight,
}: SolarSystemStageProps) {
  const models = useSolarSystemModels();
  const { camera, gl, clock } = useThree();
  const voyagerPosRef = useRef(new THREE.Vector3(18, 1.25, 16));

  useEffect(() => {
    gl.setPixelRatio(perf.isMobile || perf.qualityMode === 'light' ? 1 : perf.maxPixelRatio);
    gl.toneMappingExposure = perf.isMobile ? 1.22 : 1.12;
  }, [gl, perf.isMobile, perf.maxPixelRatio, perf.qualityMode]);

  useEffect(() => {
    const handleVisibilityReset = () => {
      if (!document.hidden) {
        clock.getDelta();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityReset);
    return () => document.removeEventListener('visibilitychange', handleVisibilityReset);
  }, [clock]);

  useEffect(() => {
    onLoadedBodiesCount?.(Object.keys(models).length);
  }, [models, onLoadedBodiesCount]);

  const bodyPositionsRef = useRef<Record<CelestialBodyId, THREE.Vector3>>({
    sun: new THREE.Vector3(0, 0, 0),
    mercury: new THREE.Vector3(3.9, 0, 0),
    venus: new THREE.Vector3(5.4, 0, 0),
    earth: new THREE.Vector3(7.4, 0, 0),
    moon: new THREE.Vector3(8.9, 0, 0),
    mars: new THREE.Vector3(9.6, 0, 0),
    jupiter: new THREE.Vector3(12.1, 0, 0),
    saturn: new THREE.Vector3(15.1, 0, 0),
    uranus: new THREE.Vector3(17.7, 0, 0),
    neptune: new THREE.Vector3(20.1, 0, 0),
  });

  const anglesRef = useRef<Record<OrbitingBodyId, number>>({
    mercury: celestialBodiesMap.get('mercury')?.initialAngle ?? 2.4,
    venus: celestialBodiesMap.get('venus')?.initialAngle ?? 0.85,
    earth: celestialBodiesMap.get('earth')?.initialAngle ?? 3.65,
    moon: celestialBodiesMap.get('moon')?.initialAngle ?? 1.2,
    mars: celestialBodiesMap.get('mars')?.initialAngle ?? 5.15,
    jupiter: celestialBodiesMap.get('jupiter')?.initialAngle ?? 1.75,
    saturn: celestialBodiesMap.get('saturn')?.initialAngle ?? 4.15,
    uranus: celestialBodiesMap.get('uranus')?.initialAngle ?? 0.35,
    neptune: celestialBodiesMap.get('neptune')?.initialAngle ?? 2.95,
  });

  const handlesMapRef = useRef<Partial<Record<OrbitingBodyId, OrbitingBodyHandles>>>({});
  const isOrbitDraggingRef = useRef(false);
  const lastHoveredRef = useRef<CelestialBodyId | null>(null);
  const moonScratchOffset = useMemo(() => new THREE.Vector3(), []);

  // Consolidate all 8 Sun-orbiting planetary orbit lines into ONE <lineSegments> draw call
  const consolidatedOrbitsGeo = useMemo(() => {
    const segments = perf.isMobile ? 64 : 96;
    const planetOrbits = orbitingBodiesData.filter((b) => !b.parentBodyId);
    const totalFloats = planetOrbits.length * segments * 2 * 3;
    const positions = new Float32Array(totalFloats);
    const colors = new Float32Array(totalFloats);

    const innerCol = new THREE.Color('#d97706');
    const outerCol = new THREE.Color('#64748b');
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();

    let offset = 0;
    for (const body of planetOrbits) {
      const col = INNER_ORBIT_IDS.has(body.id) ? innerCol : outerCol;
      for (let i = 0; i < segments; i += 1) {
        const a0 = (i / segments) * Math.PI * 2;
        const a1 = ((i + 1) / segments) * Math.PI * 2;
        computeEllipticalOrbitPositionInto(
          pA,
          body.orbitRadius,
          body.eccentricity,
          a0,
          body.orbitInclination,
          perf.orbitScale,
        );
        computeEllipticalOrbitPositionInto(
          pB,
          body.orbitRadius,
          body.eccentricity,
          a1,
          body.orbitInclination,
          perf.orbitScale,
        );

        positions[offset] = pA.x;
        positions[offset + 1] = pA.y;
        positions[offset + 2] = pA.z;
        positions[offset + 3] = pB.x;
        positions[offset + 4] = pB.y;
        positions[offset + 5] = pB.z;

        colors[offset] = col.r;
        colors[offset + 1] = col.g;
        colors[offset + 2] = col.b;
        colors[offset + 3] = col.r;
        colors[offset + 4] = col.g;
        colors[offset + 5] = col.b;
        offset += 6;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [perf.isMobile, perf.orbitScale]);

  // Shared low-poly proxy hitbox geometry & invisible material (visible=true on mesh for Three.js Raycaster)
  const { proxyHitboxGeo, proxyHitboxMat } = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, perf.isMobile ? 8 : 12, perf.isMobile ? 8 : 12);
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    return { proxyHitboxGeo: geo, proxyHitboxMat: mat };
  }, [perf.isMobile]);

  const hitboxMapRef = useRef<Partial<Record<CelestialBodyId, THREE.Mesh>>>({});
  const hitboxListRef = useRef<THREE.Mesh[]>([]);
  const achievementHitboxesRef = useRef<THREE.Mesh[]>([]);
  const communityStarsMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const communityStarsRef = useRef<CommunityStar[]>(communityStars);
  communityStarsRef.current = communityStars;
  const [hoveredCommunityStarId, setHoveredCommunityStarId] = useState<string | null>(null);
  const [hoveredAchievementId, setHoveredAchievementId] = useState<string | null>(null);
  const lastHoveredStarRef = useRef<string | null>(null);
  const lastHoveredAchievementRef = useRef<string | null>(null);

  const handleRegisterCommunityMesh = useCallback((mesh: THREE.InstancedMesh | null) => {
    communityStarsMeshRef.current = mesh;
  }, []);

  const handleRegisterAchievementHitboxes = useCallback((meshes: THREE.Mesh[]) => {
    achievementHitboxesRef.current = meshes;
  }, []);

  const handleRegisterHitbox = useCallback((id: CelestialBodyId, mesh: THREE.Mesh | null) => {
    if (mesh) {
      hitboxMapRef.current[id] = mesh;
    } else {
      delete hitboxMapRef.current[id];
    }
    hitboxListRef.current = Object.values(hitboxMapRef.current).filter(
      (item): item is THREE.Mesh => item instanceof THREE.Mesh,
    );
  }, []);

  useEffect(() => {
    return () => {
      consolidatedOrbitsGeo.dispose();
      proxyHitboxGeo.dispose();
      proxyHitboxMat.dispose();
    };
  }, [consolidatedOrbitsGeo, proxyHitboxGeo, proxyHitboxMat]);

  // Centralized Raycaster over the 10 child proxy hitboxes using canvas.getBoundingClientRect()
  useEffect(() => {
    const domEl = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let lastMoveCheck = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownOnCanvas = false;

    const pickTargetAtPointer = (
      clientX: number,
      clientY: number,
    ): {
      bodyId: CelestialBodyId | null;
      star: CommunityStar | null;
      achievementId: string | null;
    } => {
      const hitboxes = hitboxListRef.current;
      const achievementHitboxes = achievementHitboxesRef.current;
      const starMesh = communityStarsMeshRef.current;
      if (
        hitboxes.length === 0 &&
        achievementHitboxes.length === 0 &&
        (!starMesh || starMesh.count === 0)
      ) {
        return { bodyId: null, star: null, achievementId: null };
      }
      const rect = domEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return { bodyId: null, star: null, achievementId: null };
      }
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(ndc, camera);
      const bodyHits = hitboxes.length > 0 ? raycaster.intersectObjects(hitboxes, false) : [];
      const achievementHits =
        achievementHitboxes.length > 0
          ? raycaster.intersectObjects(achievementHitboxes, false)
          : [];
      const starHits =
        starMesh && starMesh.count > 0 ? raycaster.intersectObject(starMesh, false) : [];

      const firstBody = bodyHits[0];
      const firstAchievement = achievementHits[0];
      const firstStar = starHits[0];

      const bodyDist = firstBody ? firstBody.distance : Number.POSITIVE_INFINITY;
      const achievementDist = firstAchievement
        ? firstAchievement.distance
        : Number.POSITIVE_INFINITY;
      const starDist =
        firstStar && firstStar.instanceId !== undefined
          ? firstStar.distance
          : Number.POSITIVE_INFINITY;

      const minDist = Math.min(bodyDist, achievementDist, starDist);
      if (!Number.isFinite(minDist)) {
        return { bodyId: null, star: null, achievementId: null };
      }

      if (firstBody && bodyDist === minDist) {
        return {
          bodyId: (firstBody.object.userData.bodyId as CelestialBodyId) ?? null,
          star: null,
          achievementId: null,
        };
      }
      if (firstAchievement && achievementDist === minDist) {
        return {
          bodyId: null,
          star: null,
          achievementId: (firstAchievement.object.userData.achievementId as string) ?? null,
        };
      }
      if (firstStar && firstStar.instanceId !== undefined) {
        const pickedStar = communityStarsRef.current[firstStar.instanceId] ?? null;
        if (pickedStar) {
          return { bodyId: null, star: pickedStar, achievementId: null };
        }
      }
      return { bodyId: null, star: null, achievementId: null };
    };

    const clearHover = () => {
      if (lastHoveredRef.current !== null) {
        lastHoveredRef.current = null;
        onHoverBodyChange?.(null);
      }
      if (lastHoveredStarRef.current !== null) {
        lastHoveredStarRef.current = null;
        setHoveredCommunityStarId(null);
      }
      if (lastHoveredAchievementRef.current !== null) {
        lastHoveredAchievementRef.current = null;
        setHoveredAchievementId(null);
      }
      domEl.style.cursor = 'auto';
    };

    const disableHoverRaycast = perf.isMobile || perf.isTouchDevice;

    const onPointerMove = (event: PointerEvent) => {
      if (
        disableHoverRaycast ||
        event.pointerType === 'touch' ||
        isFlightMode ||
        isDetailDrawerOpen ||
        isOrbitDraggingRef.current ||
        event.target !== domEl ||
        isUiInteractionTarget(event.target)
      ) {
        clearHover();
        return;
      }

      const now = performance.now();
      if (now - lastMoveCheck < 32) return;
      lastMoveCheck = now;

      const {
        bodyId: hitId,
        star: hitStar,
        achievementId: hitAchievementId,
      } = pickTargetAtPointer(event.clientX, event.clientY);
      if (hitId !== lastHoveredRef.current) {
        lastHoveredRef.current = hitId;
        onHoverBodyChange?.(hitId);
      }
      const nextStarId = hitStar?.id ?? null;
      if (nextStarId !== lastHoveredStarRef.current) {
        lastHoveredStarRef.current = nextStarId;
        setHoveredCommunityStarId(nextStarId);
      }
      if (hitAchievementId !== lastHoveredAchievementRef.current) {
        lastHoveredAchievementRef.current = hitAchievementId;
        setHoveredAchievementId(hitAchievementId);
      }
      domEl.style.cursor = hitId || hitStar || hitAchievementId ? 'pointer' : 'auto';
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.target !== domEl || isDetailDrawerOpen || isUiInteractionTarget(event.target)) {
        pointerDownOnCanvas = false;
        return;
      }
      pointerDownOnCanvas = true;
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;
    };

    const onPointerUp = (event: PointerEvent) => {
      const startedOnCanvas = pointerDownOnCanvas;
      pointerDownOnCanvas = false;
      if (
        !startedOnCanvas ||
        event.target !== domEl ||
        isFlightMode ||
        isDetailDrawerOpen ||
        isUiInteractionTarget(event.target)
      ) {
        return;
      }

      const dx = event.clientX - pointerDownX;
      const dy = event.clientY - pointerDownY;
      if (dx * dx + dy * dy >= 36) return;

      const {
        bodyId: hitId,
        star: hitStar,
        achievementId: hitAchievementId,
      } = pickTargetAtPointer(event.clientX, event.clientY);
      if (hitId) {
        clearHover();
        onSelectBody(hitId);
      } else if (hitAchievementId) {
        clearHover();
        onSelectAchievement?.(hitAchievementId);
      } else if (hitStar) {
        clearHover();
        onSelectCommunityStar?.(hitStar);
      }
    };

    const onPointerLeave = () => {
      pointerDownOnCanvas = false;
      clearHover();
    };

    if (!disableHoverRaycast) {
      domEl.addEventListener('pointermove', onPointerMove, { passive: true });
      domEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }
    domEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    domEl.addEventListener('pointerup', onPointerUp, { passive: true });

    return () => {
      if (!disableHoverRaycast) {
        domEl.removeEventListener('pointermove', onPointerMove);
        domEl.removeEventListener('pointerleave', onPointerLeave);
      }
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.style.cursor = 'auto';
    };
  }, [
    camera,
    gl,
    isDetailDrawerOpen,
    isFlightMode,
    onHoverBodyChange,
    onSelectAchievement,
    onSelectBody,
    onSelectCommunityStar,
    perf.isMobile,
    perf.isTouchDevice,
  ]);

  // Initial deterministic placement before first frame
  useEffect(() => {
    const mobileMoonScale = perf.isMobile ? 0.84 : 1;
    for (const body of orbitingBodiesData) {
      if (body.parentBodyId) continue;
      const id = body.id as OrbitingBodyId;
      const pos = bodyPositionsRef.current[id];
      computeEllipticalOrbitPositionInto(
        pos,
        body.orbitRadius,
        body.eccentricity,
        anglesRef.current[id],
        body.orbitInclination,
        perf.orbitScale,
      );
      const handles = handlesMapRef.current[id];
      if (handles?.group) handles.group.position.copy(pos);
    }

    const moonBody = celestialBodiesMap.get('moon');
    if (moonBody) {
      const earthPos = bodyPositionsRef.current.earth;
      computeEllipticalOrbitPositionInto(
        moonScratchOffset,
        moonBody.orbitRadius,
        moonBody.eccentricity,
        anglesRef.current.moon,
        moonBody.orbitInclination,
        mobileMoonScale,
      );
      bodyPositionsRef.current.moon.copy(earthPos).add(moonScratchOffset);
      const moonHandles = handlesMapRef.current.moon;
      if (moonHandles?.group) moonHandles.group.position.copy(bodyPositionsRef.current.moon);
      if (moonHandles?.moonOrbitRing) moonHandles.moonOrbitRing.position.copy(earthPos);
    }
  }, [perf.isMobile, perf.orbitScale, moonScratchOffset]);

  // FPS rolling monitor + adaptive DPR downshift (< 40 FPS for > 2s -> DPR 1.0)
  const perfMonitorRef = useRef({
    frames: 0,
    accumTime: 0,
    lowFpsStreak: 0,
    dprDowngraded: false,
  });

  // Single unified orbital animation + proxy update + adaptive DPR loop
  useFrame((_, rawDelta) => {
    if (document.hidden) return;
    const delta = Math.min(rawDelta, 0.05);
    const damp = 1 - Math.exp(-8 * delta);
    const mobileMoonScale = perf.isMobile ? 0.84 : 1;

    // Sample FPS once per second & auto-downgrade DPR to 1.0 if FPS < 40 for > 2s
    const mon = perfMonitorRef.current;
    mon.frames += 1;
    mon.accumTime += rawDelta;
    if (mon.accumTime >= 1.0) {
      const currentFps = Math.min(144, Math.max(1, Math.round(mon.frames / mon.accumTime)));
      if (currentFps < 40) {
        mon.lowFpsStreak += mon.accumTime;
        if (mon.lowFpsStreak >= 2.0 && !mon.dprDowngraded && gl.getPixelRatio() > 1) {
          gl.setPixelRatio(1);
          mon.dprDowngraded = true;
        }
      } else {
        mon.lowFpsStreak = 0;
      }

      if (telemetryRef) {
        telemetryRef.current.fps = currentFps;
        telemetryRef.current.calls = gl.info.render.calls;
        telemetryRef.current.triangles = gl.info.render.triangles;
        telemetryRef.current.textures = gl.info.memory.textures;
        telemetryRef.current.dpr = gl.getPixelRatio();
        telemetryRef.current.webglVersion = gl.capabilities.isWebGL2 ? 'WebGL2' : 'WebGL';
      }

      mon.frames = 0;
      mon.accumTime = 0;
    }

    for (const body of orbitingBodiesData) {
      if (body.parentBodyId) continue;
      const id = body.id as OrbitingBodyId;
      const handles = handlesMapRef.current[id];
      if (!handles) continue;

      const isBodySelected = selectedBody === id;
      const targetScale = handles.hovered || isBodySelected ? 1.12 : 1.0;
      if (handles.group && Math.abs(handles.group.scale.x - targetScale) > 0.001) {
        handles.group.scale.setScalar(
          THREE.MathUtils.lerp(handles.group.scale.x, targetScale, damp),
        );
      }

      if (!isAnimating) continue;

      if (!isBodySelected && !handles.hovered) {
        anglesRef.current[id] += delta * body.orbitSpeed;
        const pos = bodyPositionsRef.current[id];
        computeEllipticalOrbitPositionInto(
          pos,
          body.orbitRadius,
          body.eccentricity,
          anglesRef.current[id],
          body.orbitInclination,
          perf.orbitScale,
        );
        if (handles.group) handles.group.position.copy(pos);
      }

      if (handles.spin) {
        handles.spin.rotation.y += delta * body.rotationSpeed;
      }
    }

    const moonBody = celestialBodiesMap.get('moon');
    const moonHandles = handlesMapRef.current.moon;
    if (moonBody && moonHandles) {
      const isMoonSelected = selectedBody === 'moon';
      const targetScale = moonHandles.hovered || isMoonSelected ? 1.16 : 1.0;
      if (moonHandles.group && Math.abs(moonHandles.group.scale.x - targetScale) > 0.001) {
        moonHandles.group.scale.setScalar(
          THREE.MathUtils.lerp(moonHandles.group.scale.x, targetScale, damp),
        );
      }

      const earthPos = bodyPositionsRef.current.earth;
      if (moonHandles.moonOrbitRing) {
        moonHandles.moonOrbitRing.position.copy(earthPos);
      }

      if (isAnimating) {
        if (!isMoonSelected && !moonHandles.hovered) {
          anglesRef.current.moon += delta * moonBody.orbitSpeed;
        }
        computeEllipticalOrbitPositionInto(
          moonScratchOffset,
          moonBody.orbitRadius,
          moonBody.eccentricity,
          anglesRef.current.moon,
          moonBody.orbitInclination,
          mobileMoonScale,
        );
        bodyPositionsRef.current.moon.copy(earthPos).add(moonScratchOffset);
        if (moonHandles.group) {
          moonHandles.group.position.copy(bodyPositionsRef.current.moon);
        }
        if (moonHandles.spin) {
          moonHandles.spin.rotation.y += delta * moonBody.rotationSpeed;
        }
      }
    }
  });

  const sunBody = celestialBodiesMap.get('sun')!;
  const selectedBodyRadius = selectedBody
    ? (celestialBodiesMap.get(selectedBody)?.radius ?? 0.7) * (perf.isMobile ? 0.84 : 1)
    : 1;
  const focusedCommunityStarPos = useMemo(() => {
    if (!focusedCommunityStarId) return null;
    return computeCommunityStarPositionInto(focusedCommunityStarId, new THREE.Vector3());
  }, [focusedCommunityStarId]);

  return (
    <>
      {/* Dedicated Orbits Group (hidden in Flight Mode with zero geometry re-creation) */}
      <group name="orbitsGroup" visible={!isFlightMode}>
        <lineSegments geometry={consolidatedOrbitsGeo} raycast={() => null}>
          <lineBasicMaterial vertexColors transparent opacity={0.32} />
        </lineSegments>
      </group>

      <Sun
        asset={models.sun}
        radius={sunBody.radius}
        isAnimating={isAnimating}
        isMobile={perf.isMobile}
        isWireframeMode={isWireframeMode}
        isSelected={selectedBody === 'sun'}
        isHovered={hoveredBody === 'sun' && !isDetailDrawerOpen}
        pillLabel={locale === 'pt' ? 'SOL — EDMAR ARAÚJO' : 'SUN — EDMAR ARAÚJO'}
        hitboxGeometry={proxyHitboxGeo}
        hitboxMaterial={proxyHitboxMat}
        onRegisterHitbox={handleRegisterHitbox}
        onSelectSun={() => onSelectBody('sun')}
      />

      {orbitingBodiesData.map((body) => (
        <PlanetMesh
          key={body.id}
          planet={body}
          asset={models[body.id]}
          locale={locale}
          isSelected={selectedBody === body.id}
          isHovered={hoveredBody === body.id && !isDetailDrawerOpen}
          isMobile={perf.isMobile}
          isWireframeMode={isWireframeMode}
          showOrbitRing={!isFlightMode}
          hitboxGeometry={proxyHitboxGeo}
          hitboxMaterial={proxyHitboxMat}
          onRegisterHitbox={handleRegisterHitbox}
          handlesMapRef={handlesMapRef}
          onSelect={onSelectBody}
        />
      ))}

      {showConstellations && (
        <TechConstellations
          locale={locale}
          isAnimating={isAnimating}
          isMobile={perf.isMobile}
          isOverview={isOverview}
          selectedTechId={selectedTechId}
          onSelectTech={onSelectTech}
        />
      )}

      <CameraRig
        ref={cameraRigRef}
        selectedBody={selectedBody}
        selectedBodyRadius={selectedBodyRadius}
        focusedCommunityStarPos={focusedCommunityStarPos}
        hoveredBody={hoveredBody}
        isDetailDrawerOpen={isDetailDrawerOpen}
        isFlightMode={isFlightMode}
        isDraggingRef={isOrbitDraggingRef}
        bodyPositionsRef={bodyPositionsRef}
        isMobile={perf.isMobile}
        prefersReducedMotion={perf.prefersReducedMotion}
        resetTrigger={resetTrigger}
        onCameraMovedChange={onCameraMovedChange}
        onCameraStateChange={onCameraStateChange}
      />

      {/* Distant Low-Poly Voyager Easter Egg Probe */}
      <VoyagerProbe
        isAnimating={isAnimating}
        isMobile={perf.isMobile}
        isWireframeMode={isWireframeMode}
        voyagerPosRef={voyagerPosRef}
      />

      {/* Single-Draw-Call Instanced Community Developer Stars */}
      <CommunityStarsField
        stars={communityStars}
        hoveredStarId={hoveredCommunityStarId}
        selectedStarId={selectedCommunityStarId}
        isDetailDrawerOpen={isDetailDrawerOpen}
        onRegisterInstancedMesh={handleRegisterCommunityMesh}
      />

      {/* Spatial Hall 3D Achievements Arc */}
      <AchievementsHall3D
        locale={locale}
        unlockedIds={unlockedAchievementIds}
        hoveredAchievementId={hoveredAchievementId}
        selectedAchievementId={selectedAchievementId}
        isAnimating={isAnimating}
        isFlightMode={isFlightMode}
        isDetailDrawerOpen={isDetailDrawerOpen}
        onRegisterHitboxes={handleRegisterAchievementHitboxes}
      />

      {hasActivatedFlight && (
        <Suspense fallback={null}>
          <RocketFlightActor
            active={isFlightMode}
            locale={locale}
            isMobile={perf.isMobile}
            isTouchFlight={isTouchFlight}
            isLightQuality={perf.qualityMode === 'light'}
            isAutoTourActive={isAutoTourActive}
            isCockpitCam={isCockpitCam}
            isWireframeMode={isWireframeMode}
            superBeamTrigger={superBeamTrigger}
            selectedShipId={selectedShipId}
            prefersReducedMotion={perf.prefersReducedMotion}
            bodyPositionsRef={bodyPositionsRef}
            voyagerPosRef={voyagerPosRef}
            resetFlightTrigger={resetFlightTrigger}
            collectedTechIds={collectedTechIds}
            flightHudRefs={flightHudRefs}
            touchInputRef={touchInputRef}
            onCollectTechnology={onCollectTechnology}
            onNearestBodyChange={onFlightNearestBodyChange}
            onLockedTargetChange={onFlightLockedTargetChange}
            onBoundaryWarningChange={onFlightBoundaryWarningChange}
            onExploreNearest={onFlightExploreNearest}
            onCancelAutoTour={onCancelAutoTour}
            onShipLoadingChange={onShipLoadingChange}
            onSuperBeamStateChange={onSuperBeamStateChange}
            onMeteorDestroyed={onMeteorDestroyed}
            onSurviveSolarHeat={onSurviveSolarHeat}
            onExitFlight={onExitFlight}
          />
        </Suspense>
      )}
    </>
  );
}

export function SolarSystemCanvas({
  locale,
  perf,
  selectedBody,
  activeContextBody,
  hoveredBody,
  isDetailDrawerOpen,
  isFlightMode,
  isTouchFlight = false,
  isAutoTourActive = false,
  isCockpitCam = false,
  isWireframeMode = false,
  superBeamTrigger = 0,
  selectedShipId,
  hasActivatedFlight,
  resetFlightTrigger,
  collectedTechIds,
  flightHudRefs,
  touchInputRef,
  showConstellations,
  selectedTechId,
  communityStars = [],
  selectedCommunityStarId = null,
  focusedCommunityStarId = null,
  unlockedAchievementIds = [],
  selectedAchievementId = null,
  isOverview,
  isOrbitPaused,
  isPaused = false,
  resetTrigger,
  cameraRigRef,
  telemetryRef,
  onLoadedBodiesCount,
  onWebglContextDetected,
  onCameraMovedChange,
  onCameraStateChange,
  onSelectBody,
  onHoverBodyChange,
  onSelectTech,
  onSelectCommunityStar,
  onSelectAchievement,
  onClearSelection: _onClearSelection,
  onCollectTechnology,
  onFlightNearestBodyChange,
  onFlightLockedTargetChange,
  onFlightBoundaryWarningChange,
  onFlightExploreNearest,
  onCancelAutoTour,
  onShipLoadingChange,
  onSuperBeamStateChange,
  onMeteorDestroyed,
  onSurviveSolarHeat,
  onExitFlight,
  fallback,
}: SolarSystemCanvasProps) {
  const [hasUnrecoverableContextLoss, setHasUnrecoverableContextLoss] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      disposeCachedTextures();
      disposeSolarModelsCache();
      clearExternalShipCache();
    };
  }, []);

  const isAnimating =
    perf.isPageVisible && !perf.prefersReducedMotion && !isOrbitPaused && !isPaused;

  const bgColorArgs = useMemo<[string]>(() => ['#070d1f'], []);
  const fogArgs = useMemo<[string, number]>(
    () => ['#070d1f', perf.isMobile ? 0.0026 : 0.0036],
    [perf.isMobile],
  );
  const initialCameraConfig = useMemo(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const h = typeof window !== 'undefined' ? window.innerHeight : 720;
    return {
      position: [0, perf.isMobile ? 14.5 : 11.8, perf.isMobile ? 42 : 36] as [
        number,
        number,
        number,
      ],
      fov: getResponsiveOverviewFov(w, h, perf.isMobile),
      near: 0.1,
      far: 260,
    };
  }, [perf.isMobile]);
  const initialGlConfig = useMemo(
    () => ({
      alpha: false,
      antialias: perf.antialias,
      powerPreference: 'default' as WebGLPowerPreference,
      toneMapping: THREE.ACESFilmicToneMapping,
      toneMappingExposure: perf.isMobile ? 1.22 : 1.12,
    }),
    [perf.antialias, perf.isMobile],
  );

  const handlePermanentContextLoss = useCallback(() => {
    setHasUnrecoverableContextLoss(true);
  }, []);

  if (!perf.webglSupported || hasUnrecoverableContextLoss) {
    return <>{fallback}</>;
  }

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 isolate h-full w-full overflow-hidden"
        style={{ touchAction: isFlightMode ? 'none' : undefined }}
        aria-label="Interactive 3D Solar System"
      >
        <Canvas
          dpr={perf.isMobile || perf.qualityMode === 'light' ? 1 : perf.dpr}
          shadows={false}
          frameloop={perf.isPageVisible ? 'always' : 'demand'}
          camera={initialCameraConfig}
          gl={initialGlConfig}
          style={{ display: 'block', width: '100%', height: '100%' }}
          onCreated={({ gl, camera, scene, setSize }) => {
            const targetEl = containerRef.current ?? gl.domElement.parentElement;
            const w = Math.max(1, targetEl?.clientWidth || window.innerWidth);
            const h = Math.max(1, targetEl?.clientHeight || window.innerHeight);
            gl.shadowMap.enabled = false;
            gl.setPixelRatio(
              perf.isMobile || perf.qualityMode === 'light'
                ? 1
                : Math.min(window.devicePixelRatio || 1, 1.5),
            );
            gl.toneMappingExposure = perf.isMobile ? 1.22 : 1.12;
            if (camera instanceof THREE.PerspectiveCamera) {
              camera.near = 0.1;
              camera.far = 260;
              camera.aspect = w / h;
              camera.fov = getResponsiveOverviewFov(w, h, perf.isMobile);
              camera.updateProjectionMatrix();
            }
            setSize(w, h);
            gl.setSize(w, h, false);
            gl.render(scene, camera);
            onWebglContextDetected?.(gl.capabilities.isWebGL2 ? 'WebGL2' : 'WebGL');
          }}
        >
          <CanvasLifecycleController
            containerRef={containerRef}
            perf={perf}
            isFlightMode={isFlightMode}
            onContextLostPermanent={handlePermanentContextLoss}
          />

          <color attach="background" args={bgColorArgs} />
          <fogExp2 attach="fog" args={fogArgs} />

          <ambientLight
            intensity={perf.isMobile ? 0.9 : 0.34}
            color={perf.isMobile ? '#e2e8f0' : '#cbd5e1'}
          />
          <hemisphereLight
            color="#dbeafe"
            groundColor="#1e293b"
            intensity={perf.isMobile ? 0.75 : 0.18}
          />
          <directionalLight
            position={[-22, 16, -14]}
            intensity={perf.isMobile ? 1.15 : 0.95}
            color="#38bdf8"
          />
          <directionalLight
            position={[22, -12, -16]}
            intensity={perf.isMobile ? 0.85 : 0.62}
            color="#a855f7"
          />

          <CosmicEnvironment
            starCount={perf.starCount}
            asteroidCount={perf.asteroidCount}
            isAnimating={isAnimating}
            isMobile={perf.isMobile}
            isLightQuality={perf.qualityMode === 'light'}
          />

          <Suspense fallback={null}>
            <SolarSystemStage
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
              collectedTechIds={collectedTechIds}
              flightHudRefs={flightHudRefs}
              touchInputRef={touchInputRef}
              showConstellations={showConstellations}
              selectedTechId={selectedTechId}
              communityStars={communityStars}
              selectedCommunityStarId={selectedCommunityStarId}
              focusedCommunityStarId={focusedCommunityStarId}
              unlockedAchievementIds={unlockedAchievementIds}
              selectedAchievementId={selectedAchievementId}
              isOverview={isOverview}
              isAnimating={isAnimating}
              resetTrigger={resetTrigger}
              cameraRigRef={cameraRigRef}
              telemetryRef={telemetryRef}
              onLoadedBodiesCount={onLoadedBodiesCount}
              onCameraMovedChange={onCameraMovedChange}
              onCameraStateChange={onCameraStateChange}
              onSelectBody={onSelectBody}
              onHoverBodyChange={onHoverBodyChange}
              onSelectTech={onSelectTech}
              onSelectCommunityStar={onSelectCommunityStar}
              onSelectAchievement={onSelectAchievement}
              onCollectTechnology={onCollectTechnology}
              onFlightNearestBodyChange={onFlightNearestBodyChange}
              onFlightLockedTargetChange={onFlightLockedTargetChange}
              onFlightBoundaryWarningChange={onFlightBoundaryWarningChange}
              onFlightExploreNearest={onFlightExploreNearest}
              onCancelAutoTour={onCancelAutoTour}
              onShipLoadingChange={onShipLoadingChange}
              onSuperBeamStateChange={onSuperBeamStateChange}
              onMeteorDestroyed={onMeteorDestroyed}
              onSurviveSolarHeat={onSurviveSolarHeat}
              onExitFlight={onExitFlight}
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
