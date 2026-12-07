import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { planetsData } from '../../data/planets';
import type { UniversePerformanceProfile } from '../../hooks/useUniversePerformance';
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

  // Shared sphere geometry reused across all planets
  const sharedSphereGeometry = useMemo(() => new THREE.SphereGeometry(1, 48, 48), []);

  useEffect(() => {
    return () => {
      sharedSphereGeometry.dispose();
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
            position: [0, perf.isMobile ? 11.5 : 8.8, perf.isMobile ? 32 : 28.5],
            fov: perf.isMobile ? 52 : 45,
            near: 0.1,
            far: 240,
          }}
          gl={{
            antialias: !perf.isMobile,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onPointerMissed={() => {
            if (selectedPlanet) {
              onClearSelection();
            }
          }}
        >
          <color attach="background" args={['#02040a']} />
          <fog attach="fog" args={['#02040a', 55, 145]} />

          {/* Subtle ambient & cosmic fill lighting */}
          <ambientLight intensity={0.32} color="#93c5fd" />
          <directionalLight position={[-15, 12, -10]} intensity={0.45} color="#7c3aed" />

          <Suspense fallback={null}>
            <CosmicEnvironment
              starCount={perf.starCount}
              dustCount={perf.dustCount}
              asteroidCount={perf.asteroidCount}
              isAnimating={isAnimating}
            />

            <Sun
              locale={locale}
              isAnimating={isAnimating}
              isOverview={isOverview}
              isMobile={perf.isMobile}
              onSelectSun={onSelectSun}
            />

            {planetsData.map((planet) => (
              <PlanetMesh
                key={planet.id}
                planet={planet}
                locale={locale}
                isSelected={selectedPlanet === planet.id}
                isOverview={isOverview}
                isAnimating={isAnimating}
                isMobile={perf.isMobile}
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
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
