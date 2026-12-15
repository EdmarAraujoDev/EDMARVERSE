import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { planetsData } from '../../data/planets';
import type { UniversePerformanceProfile } from '../../hooks/useUniversePerformance';
import { disposeCachedTextures } from '../../lib/textures';
import type { Locale, PlanetId, TechnologyNode } from '../../types/portfolio';
import { TechConstellations } from '../constellations/TechConstellations';
import { PlanetMesh } from '../planets/PlanetMesh';
import { CameraRig } from './CameraRig';
import { CosmicEnvironment } from './CosmicEnvironment';
import { Sun } from './Sun';

interface SolarSystemCanvasProps {
  locale: Locale;
  perf: UniversePerformanceProfile;
  selectedPlanet: PlanetId | null;
  selectedTechId: string | null;
  isOverview: boolean;
  isOrbitPaused: boolean;
  resetTrigger: number;
  onCameraMovedChange?: (moved: boolean) => void;
  onSelectSun: () => void;
  onSelectPlanet: (id: PlanetId) => void;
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

export function SolarSystemCanvas({
  locale,
  perf,
  selectedPlanet,
  selectedTechId,
  isOverview,
  isOrbitPaused,
  resetTrigger,
  onCameraMovedChange,
  onSelectSun,
  onSelectPlanet,
  onSelectTech,
  onClearSelection,
  fallback,
}: SolarSystemCanvasProps) {
  const planetPositionsRef = useRef<Record<PlanetId, THREE.Vector3>>({
    about: new THREE.Vector3(-5, 0, 4),
    experience: new THREE.Vector3(-8, 0, -4),
    objectives: new THREE.Vector3(8, 0, 5),
    courses: new THREE.Vector3(10, 0, -6),
  });

  const sphereSegs = perf.isMobile || perf.isLowPower ? 24 : 36;

  // Shared sphere geometry reused across all planets, clouds, atmospheres, and moons
  const sharedSphereGeometry = useMemo(
    () => new THREE.SphereGeometry(1, sphereSegs, sphereSegs),
    [sphereSegs],
  );

  useEffect(() => {
    return () => {
      sharedSphereGeometry.dispose();
      disposeCachedTextures();
    };
  }, [sharedSphereGeometry]);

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
            position: [0, perf.isMobile ? 12.2 : 9.4, perf.isMobile ? 34.5 : 33.5],
            fov: perf.isMobile ? 52 : 45,
            near: 0.1,
            far: 240,
          }}
          gl={{
            antialias: !perf.isMobile && !perf.isLowPower,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          onPointerMissed={() => {
            if (selectedPlanet) {
              onClearSelection();
            }
          }}
        >
          <color attach="background" args={['#020617']} />
          <fog attach="fog" args={['#03091f', 62, 155]} />

          {/* Cinematic 3-point space lighting for deep shadows & crisp specular rims */}
          <ambientLight intensity={0.14} color="#3b82f6" />
          <directionalLight position={[-18, 14, -12]} intensity={1.15} color="#38bdf8" />
          <directionalLight position={[18, -10, -14]} intensity={0.7} color="#a855f7" />

          <Suspense fallback={null}>
            <CosmicEnvironment
              starCount={perf.starCount}
              dustCount={perf.dustCount}
              asteroidCount={perf.asteroidCount}
              isAnimating={isAnimating}
              prefersReducedMotion={perf.prefersReducedMotion}
            />

            <Sun isAnimating={isAnimating} isMobile={perf.isMobile} onSelectSun={onSelectSun} />

            {planetsData.map((planet) => (
              <PlanetMesh
                key={planet.id}
                planet={planet}
                locale={locale}
                isSelected={selectedPlanet === planet.id}
                isOverview={isOverview}
                isAnimating={isAnimating}
                isMobile={perf.isMobile}
                textureScale={perf.textureScale}
                orbitScale={perf.orbitScale}
                sharedSphereGeometry={sharedSphereGeometry}
                planetPositionsRef={planetPositionsRef}
                onSelect={onSelectPlanet}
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
              selectedPlanet={selectedPlanet}
              focusedTechAnchor={null}
              planetPositionsRef={planetPositionsRef}
              isMobile={perf.isMobile}
              prefersReducedMotion={perf.prefersReducedMotion}
              resetTrigger={resetTrigger}
              onCameraMovedChange={onCameraMovedChange}
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
