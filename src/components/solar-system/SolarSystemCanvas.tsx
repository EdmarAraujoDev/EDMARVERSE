import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { celestialBodiesMap, orbitingBodiesData } from '../../data/celestialBodies';
import type { UniversePerformanceProfile } from '../../hooks/useUniversePerformance';
import { computeEllipticalOrbitPositionInto } from '../../lib/orbitMath';
import { disposeSolarModelsCache, useSolarSystemModels } from '../../lib/solarModels';
import { disposeCachedTextures } from '../../lib/textures';
import type {
  CameraInteractionState,
  CelestialBodyId,
  Locale,
  OrbitingBodyId,
  TechnologyNode,
} from '../../types/portfolio';
import { TechConstellations } from '../constellations/TechConstellations';
import { PlanetMesh, type OrbitingBodyHandles } from '../planets/PlanetMesh';
import { CameraRig, type CameraRigHandle } from './CameraRig';
import { CosmicEnvironment } from './CosmicEnvironment';
import { Sun } from './Sun';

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
  hasActivatedFlight: boolean;
  resetFlightTrigger: number;
  showConstellations: boolean;
  selectedTechId: string | null;
  isOverview: boolean;
  isOrbitPaused: boolean;
  resetTrigger: number;
  cameraRigRef?: RefObject<CameraRigHandle>;
  onLoadedBodiesCount?: (count: number) => void;
  onWebglContextDetected?: (version: 'WebGL2' | 'WebGL') => void;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onHoverBodyChange?: (id: CelestialBodyId | null) => void;
  onSelectTech: (tech: TechnologyNode) => void;
  onClearSelection: () => void;
  onFlightNearestBodyChange: (bodyId: CelestialBodyId | null) => void;
  onFlightBoundaryWarningChange: (atBoundary: boolean) => void;
  onFlightExploreNearest: (bodyId: CelestialBodyId) => void;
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
  hasActivatedFlight: boolean;
  resetFlightTrigger: number;
  showConstellations: boolean;
  selectedTechId: string | null;
  isOverview: boolean;
  isAnimating: boolean;
  resetTrigger: number;
  cameraRigRef?: RefObject<CameraRigHandle>;
  onLoadedBodiesCount?: (count: number) => void;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onHoverBodyChange?: (id: CelestialBodyId | null) => void;
  onSelectTech: (tech: TechnologyNode) => void;
  onFlightNearestBodyChange: (bodyId: CelestialBodyId | null) => void;
  onFlightBoundaryWarningChange: (atBoundary: boolean) => void;
  onFlightExploreNearest: (bodyId: CelestialBodyId) => void;
  onExitFlight: () => void;
}

function SolarSystemStage({
  locale,
  perf,
  selectedBody,
  activeContextBody,
  hoveredBody,
  isDetailDrawerOpen,
  isFlightMode,
  hasActivatedFlight,
  resetFlightTrigger,
  showConstellations,
  selectedTechId,
  isOverview,
  isAnimating,
  resetTrigger,
  cameraRigRef,
  onLoadedBodiesCount,
  onCameraMovedChange,
  onCameraStateChange,
  onSelectBody,
  onHoverBodyChange,
  onSelectTech,
  onFlightNearestBodyChange,
  onFlightBoundaryWarningChange,
  onFlightExploreNearest,
  onExitFlight,
}: SolarSystemStageProps) {
  const models = useSolarSystemModels();

  useEffect(() => {
    const count = Object.keys(models).length;
    onLoadedBodiesCount?.(count);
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
  const moonScratchOffset = useMemo(() => new THREE.Vector3(), []);
  const sharedHitboxGeometry = useMemo(() => new THREE.SphereGeometry(1, 20, 20), []);

  useEffect(() => {
    return () => {
      sharedHitboxGeometry.dispose();
    };
  }, [sharedHitboxGeometry]);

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

  // Single unified orbital animation loop (zero per-frame allocations, delta clamped)
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const damp = 1 - Math.exp(-8 * delta);
    const mobileMoonScale = perf.isMobile ? 0.84 : 1;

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

      const targetRim = isBodySelected ? 1.25 : handles.hovered ? 1.05 : 0.52;
      if (Math.abs(handles.atmosphereUniforms.uIntensity.value - targetRim) > 0.005) {
        handles.atmosphereUniforms.uIntensity.value = THREE.MathUtils.lerp(
          handles.atmosphereUniforms.uIntensity.value,
          targetRim,
          damp,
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

  const showSunPill =
    selectedBody === 'sun' ||
    (selectedBody === null && activeContextBody === 'sun' && !hoveredBody);

  return (
    <>
      <Sun
        asset={models.sun}
        radius={sunBody.radius}
        isAnimating={isAnimating}
        isMobile={perf.isMobile}
        isSelected={selectedBody === 'sun'}
        showPill={showSunPill}
        pillLabel={locale === 'pt' ? 'SOL — EDMAR ARAÚJO' : 'SUN — EDMAR ARAÚJO'}
        onSelectSun={() => onSelectBody('sun')}
        onHoverChange={(hovered) => onHoverBodyChange?.(hovered ? 'sun' : null)}
      />

      {orbitingBodiesData.map((body) => (
        <PlanetMesh
          key={body.id}
          planet={body}
          asset={models[body.id]}
          locale={locale}
          isSelected={selectedBody === body.id}
          isMobile={perf.isMobile}
          orbitScale={perf.orbitScale}
          sharedHitboxGeometry={sharedHitboxGeometry}
          handlesMapRef={handlesMapRef}
          onSelect={onSelectBody}
          onHoverChange={onHoverBodyChange}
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
        hoveredBody={hoveredBody}
        isDetailDrawerOpen={isDetailDrawerOpen}
        isFlightMode={isFlightMode}
        bodyPositionsRef={bodyPositionsRef}
        isMobile={perf.isMobile}
        prefersReducedMotion={perf.prefersReducedMotion}
        resetTrigger={resetTrigger}
        onCameraMovedChange={onCameraMovedChange}
        onCameraStateChange={onCameraStateChange}
      />

      {hasActivatedFlight && (
        <Suspense fallback={null}>
          <RocketFlightActor
            active={isFlightMode}
            isMobile={perf.isMobile}
            prefersReducedMotion={perf.prefersReducedMotion}
            bodyPositionsRef={bodyPositionsRef}
            resetFlightTrigger={resetFlightTrigger}
            onNearestBodyChange={onFlightNearestBodyChange}
            onBoundaryWarningChange={onFlightBoundaryWarningChange}
            onExploreNearest={onFlightExploreNearest}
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
  hasActivatedFlight,
  resetFlightTrigger,
  showConstellations,
  selectedTechId,
  isOverview,
  isOrbitPaused,
  resetTrigger,
  cameraRigRef,
  onLoadedBodiesCount,
  onWebglContextDetected,
  onCameraMovedChange,
  onCameraStateChange,
  onSelectBody,
  onHoverBodyChange,
  onSelectTech,
  onClearSelection,
  onFlightNearestBodyChange,
  onFlightBoundaryWarningChange,
  onFlightExploreNearest,
  onExitFlight,
  fallback,
}: SolarSystemCanvasProps) {
  useEffect(() => {
    return () => {
      disposeCachedTextures();
      disposeSolarModelsCache();
    };
  }, []);

  const isAnimating = perf.isPageVisible && !perf.prefersReducedMotion && !isOrbitPaused;

  if (!perf.webglSupported) {
    return <>{fallback}</>;
  }

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <div
        className="absolute inset-0 z-0 isolate h-full w-full"
        aria-label="Interactive 3D Solar System"
      >
        <Canvas
          dpr={perf.dpr}
          frameloop={perf.isPageVisible ? 'always' : 'demand'}
          camera={{
            position: [0, perf.isMobile ? 14.5 : 11.8, perf.isMobile ? 42 : 36],
            fov: perf.isMobile ? 54 : 46,
            near: 0.1,
            far: 260,
          }}
          gl={{
            antialias: !perf.isMobile && !perf.isLowPower,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            onWebglContextDetected?.(gl.capabilities.isWebGL2 ? 'WebGL2' : 'WebGL');
          }}
          onPointerMissed={() => {
            if (!isFlightMode && selectedBody) {
              onClearSelection();
            }
          }}
        >
          <color attach="background" args={['#030712']} />
          <fog attach="fog" args={['#050a18', 78, 175]} />

          <ambientLight intensity={0.24} color="#cbd5e1" />
          <directionalLight position={[-22, 16, -14]} intensity={0.95} color="#38bdf8" />
          <directionalLight position={[22, -12, -16]} intensity={0.62} color="#a855f7" />

          <Suspense fallback={null}>
            <CosmicEnvironment
              starCount={perf.starCount}
              dustCount={perf.dustCount}
              asteroidCount={perf.asteroidCount}
              isAnimating={isAnimating}
              prefersReducedMotion={perf.prefersReducedMotion}
            />

            <SolarSystemStage
              locale={locale}
              perf={perf}
              selectedBody={selectedBody}
              activeContextBody={activeContextBody}
              hoveredBody={hoveredBody}
              isDetailDrawerOpen={isDetailDrawerOpen}
              isFlightMode={isFlightMode}
              hasActivatedFlight={hasActivatedFlight}
              resetFlightTrigger={resetFlightTrigger}
              showConstellations={showConstellations}
              selectedTechId={selectedTechId}
              isOverview={isOverview}
              isAnimating={isAnimating}
              resetTrigger={resetTrigger}
              cameraRigRef={cameraRigRef}
              onLoadedBodiesCount={onLoadedBodiesCount}
              onCameraMovedChange={onCameraMovedChange}
              onCameraStateChange={onCameraStateChange}
              onSelectBody={onSelectBody}
              onHoverBodyChange={onHoverBodyChange}
              onSelectTech={onSelectTech}
              onFlightNearestBodyChange={onFlightNearestBodyChange}
              onFlightBoundaryWarningChange={onFlightBoundaryWarningChange}
              onFlightExploreNearest={onFlightExploreNearest}
              onExitFlight={onExitFlight}
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
