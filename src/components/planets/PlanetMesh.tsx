import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale, PlanetConfig, PlanetId } from '../../types/portfolio';
import { computeEllipticalOrbitPosition } from '../../lib/orbitMath';
import {
  getPlanetaryRingTexture,
  getPlanetBumpTexture,
  getPlanetSurfaceTexture,
} from '../../lib/textures';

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
    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 2.8) * smoothstep(0.0, 0.25, ndotv);
    gl_FragColor = vec4(uColor, rim * uIntensity);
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

  const bumpTexture = useMemo(
    () => getPlanetBumpTexture(planet.textureVariant),
    [planet.textureVariant],
  );

  const ringTexture = useMemo(
    () => (planet.hasRings ? getPlanetaryRingTexture() : null),
    [planet.hasRings],
  );

  // Match sculpted 3D orbital torus geometry with elliptical eccentricity & inclination
  const orbitEllipseScaleZ = useMemo(
    () => Math.sqrt(Math.max(0.1, 1 - planet.eccentricity * planet.eccentricity)),
    [planet.eccentricity],
  );

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(planet.atmosphereColor) },
      uIntensity: { value: 1.05 },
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
      isSelected ? 1.55 : hovered ? 1.35 : 1.02,
      0.1,
    );
  });

  const radius = planet.radius * (isMobile ? 0.85 : 1);
  const scaledOrbitRadius = planet.orbitRadius * orbitScale;

  return (
    <group>
      {/* 3D Sculpted Metallic & Luminous Orbital Band */}
      <mesh
        rotation={[Math.PI / 2 - planet.orbitInclination, 0, 0]}
        scale={[1, orbitEllipseScaleZ, 0.35]}
      >
        <torusGeometry
          args={[scaledOrbitRadius, isSelected ? 0.048 : hovered ? 0.04 : 0.028, 12, 160]}
        />
        <meshStandardMaterial
          color={isSelected || hovered ? planet.atmosphereColor : '#38bdf8'}
          emissive={isSelected || hovered ? planet.atmosphereColor : '#1d4ed8'}
          emissiveIntensity={isSelected ? 0.85 : hovered ? 0.6 : 0.28}
          metalness={0.86}
          roughness={0.2}
          transparent
          opacity={isSelected ? 0.92 : hovered ? 0.82 : 0.62}
        />
      </mesh>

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
          <meshPhysicalMaterial
            map={surfaceTexture}
            bumpMap={bumpTexture}
            bumpScale={0.14}
            roughness={0.46}
            metalness={0.2}
            clearcoat={0.45}
            clearcoatRoughness={0.22}
            emissive={planet.primaryColor}
            emissiveIntensity={isSelected ? 0.14 : hovered ? 0.12 : 0.05}
          />
        </mesh>

        {/* Soft Feathered Atmospheric Fresnel Rim (FrontSide limb glow) */}
        <mesh geometry={sharedSphereGeometry} scale={radius * 1.025}>
          <shaderMaterial
            vertexShader={atmosphereVertexShader}
            fragmentShader={atmosphereFragmentShader}
            uniforms={atmosphereUniforms}
            transparent
            depthWrite={false}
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

        {/* Holographic Planet Callout Label (Overview only, hidden during close-up drawer) */}
        {isOverview && (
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
