import { memo, useEffect, useMemo, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { NormalizedBodyAsset } from '../../lib/solarModels';
import { getSoftGlowTexture } from '../../lib/textures';
import type {
  CelestialBodyConfig,
  CelestialBodyId,
  Locale,
  OrbitingBodyId,
} from '../../types/portfolio';

export interface OrbitingBodyHandles {
  group: THREE.Group | null;
  spin: THREE.Group | null;
  moonOrbitRing: THREE.Group | null;
  atmosphereUniforms: { uColor: { value: THREE.Color }; uIntensity: { value: number } };
  hovered: boolean;
}

interface PlanetMeshProps {
  planet: CelestialBodyConfig;
  asset?: NormalizedBodyAsset;
  locale: Locale;
  isSelected: boolean;
  isOverview: boolean;
  isMobile: boolean;
  orbitScale: number;
  sharedHitboxGeometry: THREE.SphereGeometry;
  handlesMapRef: React.MutableRefObject<Partial<Record<OrbitingBodyId, OrbitingBodyHandles>>>;
  onSelect: (id: CelestialBodyId) => void;
  onHoverChange?: (id: CelestialBodyId | null) => void;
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
    float rim = pow(1.0 - ndotv, 2.7) * smoothstep(0.0, 0.28, ndotv);
    gl_FragColor = vec4(uColor, rim * uIntensity);
  }
`;

export const PlanetMesh = memo(function PlanetMesh({
  planet,
  asset,
  locale,
  isSelected,
  isOverview,
  isMobile,
  orbitScale,
  sharedHitboxGeometry,
  handlesMapRef,
  onSelect,
  onHoverChange,
}: PlanetMeshProps) {
  const [hovered, setHovered] = useState(false);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);

  const orbitEllipseScaleZ = useMemo(
    () => Math.sqrt(Math.max(0.1, 1 - planet.eccentricity * planet.eccentricity)),
    [planet.eccentricity],
  );

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(planet.atmosphereColor) },
      uIntensity: { value: 0.72 },
    }),
    [planet.atmosphereColor],
  );

  const bodyId = planet.id as OrbitingBodyId;
  const isMoon = planet.kind === 'moon';
  const radius = planet.radius * (isMobile ? 0.84 : 1);
  const effectiveOrbitScale = isMoon ? (isMobile ? 0.84 : 1) : orbitScale;
  const scaledOrbitRadius = planet.orbitRadius * effectiveOrbitScale;

  // Register handle once so the single orbital useFrame loop updates transforms without allocations
  const handleEntry = useMemo<OrbitingBodyHandles>(
    () => ({
      group: null,
      spin: null,
      moonOrbitRing: null,
      atmosphereUniforms,
      hovered: false,
    }),
    [atmosphereUniforms],
  );

  useEffect(() => {
    handleEntry.hovered = hovered;
  }, [handleEntry, hovered]);

  useEffect(() => {
    const handlesMap = handlesMapRef.current;
    handlesMap[bodyId] = handleEntry;
    return () => {
      delete handlesMap[bodyId];
      document.body.style.cursor = 'auto';
    };
  }, [bodyId, handleEntry, handlesMapRef]);

  const setBodyHovered = (next: boolean) => {
    setHovered(next);
    onHoverChange?.(next ? planet.id : null);
    document.body.style.cursor = next ? 'pointer' : 'auto';
  };

  if (!planet.visible) return null;

  return (
    <group>
      {/* 3D Elliptical Orbit Ring (follows Earth dynamically for Moon) */}
      <group
        ref={(el) => {
          if (isMoon) handleEntry.moonOrbitRing = el;
        }}
      >
        <group
          rotation={[Math.PI / 2 - planet.orbitInclination, 0, 0]}
          scale={[1, orbitEllipseScaleZ, 1]}
        >
          <mesh scale={[1, 1, 0.35]} raycast={() => null}>
            <torusGeometry
              args={[
                scaledOrbitRadius,
                isMoon ? (isSelected ? 0.022 : 0.011) : isSelected ? 0.044 : hovered ? 0.036 : 0.02,
                8,
                isMoon ? 64 : 112,
              ]}
            />
            <meshStandardMaterial
              color={isSelected || hovered ? planet.atmosphereColor : '#38bdf8'}
              emissive={isSelected || hovered ? planet.atmosphereColor : '#1d4ed8'}
              emissiveIntensity={isSelected ? 0.92 : hovered ? 0.65 : isMoon ? 0.24 : 0.3}
              metalness={0.82}
              roughness={0.22}
              transparent
              opacity={isSelected ? 0.92 : hovered ? 0.82 : isMoon ? 0.45 : 0.56}
            />
          </mesh>
        </group>
      </group>

      {/* Orbiting Celestial Body Assembly */}
      <group
        ref={(el) => {
          handleEntry.group = el;
        }}
      >
        {/* Spinning Authentic GLTF Model */}
        <group
          ref={(el) => {
            handleEntry.spin = el;
          }}
          scale={radius}
        >
          {asset && (
            <mesh geometry={asset.geometry} material={asset.material} raycast={() => null} />
          )}

          {asset?.extraGeometry && asset.extraMaterial && (
            <mesh
              geometry={asset.extraGeometry}
              material={asset.extraMaterial}
              raycast={() => null}
            />
          )}
        </group>

        {/* Lightweight Sphere Hitbox for Raycasting (isolates pointer events from dense geometry) */}
        <mesh
          geometry={sharedHitboxGeometry}
          scale={radius * (planet.hasRings ? 1.65 : 1.32)}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(planet.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setBodyHovered(true);
          }}
          onPointerOut={() => {
            setBodyHovered(false);
          }}
        >
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Subtle Atmospheric Fresnel Rim */}
        <mesh geometry={sharedHitboxGeometry} scale={radius * 1.032} raycast={() => null}>
          <shaderMaterial
            vertexShader={atmosphereVertexShader}
            fragmentShader={atmosphereFragmentShader}
            uniforms={atmosphereUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Soft Atmospheric Aura Halo */}
        <sprite scale={[radius * 2.8, radius * 2.8, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTexture}
            color={planet.atmosphereColor}
            transparent
            opacity={isSelected || hovered ? 0.32 : 0.14}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* Concise Floating Identification Pill (stops pointer propagation to Canvas) */}
        {isOverview && (!isMoon || hovered) && (
          <Html
            center
            position={[0, -radius * 1.55, 0]}
            distanceFactor={isMobile ? 22 : 20}
            zIndexRange={[8, 0]}
          >
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(planet.id);
              }}
              onMouseEnter={() => setBodyHovered(true)}
              onMouseLeave={() => setBodyHovered(false)}
              className={`group text-center transition-transform duration-200 rounded-full px-2.5 py-0.5 border shadow-lg whitespace-nowrap ${
                hovered
                  ? 'bg-slate-950/95 border-sky-300/70 shadow-glow scale-105 rounded-xl px-3 py-1.5'
                  : 'bg-slate-950/88 border-white/20 hover:border-sky-400/50'
              }`}
              aria-label={`${planet.name[locale]} — ${planet.sectionTitle[locale]}`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: planet.primaryColor,
                    boxShadow: `0 0 8px ${planet.atmosphereColor}`,
                  }}
                />
                <span className="font-display text-[11px] font-semibold text-white tracking-wide">
                  {planet.shortName[locale]}
                </span>
                <span className="text-[10px] text-sky-300/90 hidden sm:inline">
                  · {planet.sectionTitle[locale]}
                </span>
              </div>
              {hovered && !isMobile && (
                <div className="mt-0.5 text-[10px] text-slate-200">{planet.subtitle[locale]}</div>
              )}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
});
