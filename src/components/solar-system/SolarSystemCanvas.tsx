import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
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
import { CameraRig } from './CameraRig';
import { CosmicEnvironment } from './CosmicEnvironment';
import { Sun } from './Sun';

interface SolarSystemCanvasProps {
  locale: Locale;
  perf: UniversePerformanceProfile;
  selectedBody: CelestialBodyId | null;
  hoveredBody: CelestialBodyId | null;
  selectedTechId: string | null;
  isOverview: boolean;
  isOrbitPaused: boolean;
  resetTrigger: number;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onHoverBodyChange?: (id: CelestialBodyId | null) => void;
  onSelectTech: (tech: TechnologyNode) => void;
  onClearSelection: () => void;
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
  hoveredBody: CelestialBodyId | null;
  selectedTechId: string | null;
  isOverview: boolean;
  isAnimating: boolean;
  resetTrigger: number;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
  onSelectBody: (id: CelestialBodyId) => void;
  onHoverBodyChange?: (id: CelestialBodyId | null) => void;
  onSelectTech: (tech: TechnologyNode) => void;
}

function SolarSystemStage({
  locale,
  perf,
  selectedBody,
  hoveredBody,
  selectedTechId,
  isOverview,
  isAnimating,
  resetTrigger,
  onCameraMovedChange,
  onCameraStateChange,
  onSelectBody,
  onHoverBodyChange,
  onSelectTech,
}: SolarSystemStageProps) {
  const models = useSolarSystemModels();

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

  // Shared lightweight sphere hitbox/atmosphere geometry reused across all 9 orbiting bodies
  const sharedHitboxGeometry = useMemo(() => new THREE.SphereGeometry(1, 20, 20), []);

  useEffect(() => {
    return () => {
      sharedHitboxGeometry.dispose();
    };
  }, [sharedHitboxGeometry]);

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

  // Single unified orbital animation loop (zero per-frame allocations, delta clamped)
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const damp = 1 - Math.exp(-8 * delta);
    const mobileMoonScale = perf.isMobile ? 0.84 : 1;

    // 1. Update all Sun-orbiting planets first
    for (const body of orbitingBodiesData) {
      if (body.parentBodyId) continue;
      const id = body.id as OrbitingBodyId;
      const handles = handlesMapRef.current[id];
      if (!handles) continue;

      const isBodySelected = selectedBody === id;
      const targetScale = handles.hovered || isBodySelected ? 1.13 : 1.0;
      if (handles.group && Math.abs(handles.group.scale.x - targetScale) > 0.001) {
        handles.group.scale.setScalar(
          THREE.MathUtils.lerp(handles.group.scale.x, targetScale, damp),
        );
      }

      const targetRim = isBodySelected ? 1.45 : handles.hovered ? 1.25 : 0.72;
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

    // 2. Update Moon around Earth's exact current world position in the same frame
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

  return (
    <>
      <Sun
        asset={models.sun}
        radius={sunBody.radius}
        isAnimating={isAnimating}
        isMobile={perf.isMobile}
        isSelected={selectedBody === 'sun'}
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
          isOverview={isOverview}
          isMobile={perf.isMobile}
          orbitScale={perf.orbitScale}
          sharedHitboxGeometry={sharedHitboxGeometry}
          handlesMapRef={handlesMapRef}
          onSelect={onSelectBody}
          onHoverChange={onHoverBodyChange}
        />
      ))}

      <TechConstellations
        locale={locale}
        isAnimating={isAnimating}
        isMobile={perf.isMobile}
        isOverview={isOverview}
        selectedTechId={selectedTechId}
        onSelectTech={onSelectTech}
      />

      <CameraRig
        selectedBody={selectedBody}
        selectedBodyRadius={selectedBodyRadius}
        hoveredBody={hoveredBody}
        focusedTechAnchor={null}
        bodyPositionsRef={bodyPositionsRef}
        isMobile={perf.isMobile}
        prefersReducedMotion={perf.prefersReducedMotion}
        resetTrigger={resetTrigger}
        onCameraMovedChange={onCameraMovedChange}
        onCameraStateChange={onCameraStateChange}
      />
    </>
  );
}

export function SolarSystemCanvas({
  locale,
  perf,
  selectedBody,
  hoveredBody,
  selectedTechId,
  isOverview,
  isOrbitPaused,
  resetTrigger,
  onCameraMovedChange,
  onCameraStateChange,
  onSelectBody,
  onHoverBodyChange,
  onSelectTech,
  onClearSelection,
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
            position: [0, perf.isMobile ? 15.2 : 12.6, perf.isMobile ? 46 : 42],
            fov: perf.isMobile ? 54 : 46,
            near: 0.1,
            far: 260,
          }}
          gl={{
            antialias: !perf.isMobile && !perf.isLowPower,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.15,
          }}
          onPointerMissed={() => {
            if (selectedBody) {
              onClearSelection();
            }
          }}
        >
          <color attach="background" args={['#020617']} />
          <fog attach="fog" args={['#03091f', 74, 175]} />

          {/* Preserved 3-point space lighting */}
          <ambientLight intensity={0.2} color="#3b82f6" />
          <directionalLight position={[-22, 16, -14]} intensity={1.15} color="#38bdf8" />
          <directionalLight position={[22, -12, -16]} intensity={0.72} color="#a855f7" />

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
              hoveredBody={hoveredBody}
              selectedTechId={selectedTechId}
              isOverview={isOverview}
              isAnimating={isAnimating}
              resetTrigger={resetTrigger}
              onCameraMovedChange={onCameraMovedChange}
              onCameraStateChange={onCameraStateChange}
              onSelectBody={onSelectBody}
              onHoverBodyChange={onHoverBodyChange}
              onSelectTech={onSelectTech}
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
