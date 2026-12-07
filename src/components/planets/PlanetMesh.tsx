import { useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale, PlanetConfig, PlanetId } from '../../types/portfolio';
import { computeEllipticalOrbitPosition, generateOrbitPoints } from '../../lib/orbitMath';
import { getPlanetaryRingTexture, getPlanetSurfaceTexture } from '../../lib/textures';

interface PlanetMeshProps {
  planet: PlanetConfig;
  locale: Locale;
  isSelected: boolean;
  isOverview: boolean;
  isAnimating: boolean;
  isMobile: boolean;
  orbitScale: number;
  sharedSphereGeometry: THREE.SphereGeometry;
  planetPositionsRef: React.MutableRefObject<Record<PlanetId, THREE.Vector3>>;
  onSelect: (id: PlanetId) => void;
}

const atmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const atmosphereFragmentShader = `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float rim = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
    float glow = pow(rim, 2.8) * uIntensity;
    gl_FragColor = vec4(uColor, glow);
  }
`;

export function PlanetMesh({
  planet,
  locale,
  isSelected,
  isOverview,
  isAnimating,
  isMobile,
  orbitScale,
  sharedSphereGeometry,
  planetPositionsRef,
  onSelect,
}: PlanetMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const angleRef = useRef<number>(planet.initialAngle);
  const [hovered, setHovered] = useState(false);

  const surfaceTexture = useMemo(
    () =>
      getPlanetSurfaceTexture(planet.textureVariant, planet.primaryColor, planet.secondaryColor),
    [planet.textureVariant, planet.primaryColor, planet.secondaryColor],
  );

  const ringTexture = useMemo(
    () => (planet.hasRings ? getPlanetaryRingTexture() : null),
    [planet.hasRings],
  );

  const orbitPoints = useMemo(
    () =>
      generateOrbitPoints(
        planet.orbitRadius,
        planet.eccentricity,
        planet.orbitInclination,
        128,
        orbitScale,
      ),
    [planet.orbitRadius, planet.eccentricity, planet.orbitInclination, orbitScale],
  );

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(planet.atmosphereColor) },
      uIntensity: { value: 0.78 },
    }),
    [planet.atmosphereColor],
  );

  useEffect(() => {
    const initialPos = computeEllipticalOrbitPosition(
      planet.orbitRadius,
      planet.eccentricity,
      angleRef.current,
      planet.orbitInclination,
      orbitScale,
    );
    planetPositionsRef.current[planet.id] = initialPos.clone();
    if (groupRef.current) {
      groupRef.current.position.copy(initialPos);
    }
  }, [
    planet.id,
    planet.orbitRadius,
    planet.eccentricity,
    planet.orbitInclination,
    orbitScale,
    planetPositionsRef,
  ]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, delta) => {
    if (isAnimating && !isSelected && !hovered) {
      angleRef.current += delta * planet.orbitSpeed;
    }

    const pos = computeEllipticalOrbitPosition(
      planet.orbitRadius,
      planet.eccentricity,
      angleRef.current,
      planet.orbitInclination,
      orbitScale,
    );
    planetPositionsRef.current[planet.id] = pos;

    if (groupRef.current) {
      groupRef.current.position.copy(pos);
      const targetScale = hovered || isSelected ? 1.14 : 1.0;
      const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.12);
      groupRef.current.scale.setScalar(nextScale);
    }

    if (meshRef.current && isAnimating) {
      meshRef.current.rotation.y += delta * planet.rotationSpeed;
    }

    atmosphereUniforms.uIntensity.value = THREE.MathUtils.lerp(
      atmosphereUniforms.uIntensity.value,
      isSelected ? 1.35 : hovered ? 1.15 : 0.78,
      0.1,
    );
  });

  const radius = planet.radius * (isMobile ? 0.85 : 1);

  return (
    <group>
      {/* Elliptical Orbit Path */}
      <Line
        points={orbitPoints}
        color={isSelected || hovered ? planet.atmosphereColor : '#38bdf8'}
        lineWidth={isSelected ? 1.6 : hovered ? 1.3 : 0.75}
        transparent
        opacity={isSelected ? 0.68 : hovered ? 0.48 : 0.2}
      />

      {/* Orbiting Planet Assembly */}
      <group ref={groupRef}>
        <mesh
          ref={meshRef}
          geometry={sharedSphereGeometry}
          scale={radius}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(planet.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <meshStandardMaterial
            map={surfaceTexture}
            roughness={0.58}
            metalness={0.14}
            emissive={planet.primaryColor}
            emissiveIntensity={isSelected ? 0.28 : hovered ? 0.22 : 0.12}
          />
        </mesh>

        {/* Atmospheric Fresnel Glow */}
        <mesh geometry={sharedSphereGeometry} scale={radius * 1.18}>
          <shaderMaterial
            vertexShader={atmosphereVertexShader}
            fragmentShader={atmosphereFragmentShader}
            uniforms={atmosphereUniforms}
            transparent
            depthWrite={false}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Planetary Rings (Objectives Planet) */}
        {planet.hasRings && ringTexture && (
          <mesh rotation={[Math.PI / 2.6, 0.35, 0.15]}>
            <ringGeometry args={[radius * 1.38, radius * 2.1, 64]} />
            <meshBasicMaterial
              map={ringTexture}
              transparent
              opacity={0.78}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Holographic Planet Callout Label */}
        {(isOverview || isSelected) && (
          <Html
            position={[radius * 1.15, radius * 0.4, 0]}
            distanceFactor={isMobile ? 20 : 17}
            zIndexRange={[8, 0]}
          >
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(planet.id);
              }}
              onMouseEnter={() => setHovered(true)}
              onMouseLeave={() => setHovered(false)}
              className={`group text-left transition-all duration-300 rounded-xl px-3 py-2 backdrop-blur-md border shadow-lg whitespace-nowrap ${
                isSelected
                  ? 'bg-slate-900/90 border-sky-400/70 shadow-glow scale-105'
                  : hovered
                    ? 'bg-slate-900/85 border-sky-300/50 shadow-glow'
                    : 'bg-slate-950/65 border-white/15 hover:border-sky-400/45'
              }`}
              aria-label={`${planet.name[locale]} — ${planet.subtitle[locale]}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: planet.primaryColor,
                    boxShadow: `0 0 10px ${planet.atmosphereColor}`,
                  }}
                />
                <span className="font-display text-xs sm:text-sm font-semibold text-white tracking-wide">
                  {planet.name[locale]}
                </span>
              </div>
              {!isMobile && (
                <div className="mt-0.5 pl-4 text-[11px] text-slate-300/85">
                  {planet.subtitle[locale]}
                </div>
              )}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}
