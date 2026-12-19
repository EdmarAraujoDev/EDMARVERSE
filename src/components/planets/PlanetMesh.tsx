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

const INNER_ORBIT_IDS = new Set<CelestialBodyId>(['mercury', 'venus', 'earth', 'mars']);

export const PlanetMesh = memo(function PlanetMesh({
  planet,
  asset,
  locale,
  isSelected,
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
      uIntensity: { value: 0.55 },
    }),
    [planet.atmosphereColor],
  );

  const bodyId = planet.id as OrbitingBodyId;
  const isMoon = planet.kind === 'moon';
  const isInnerOrbit = INNER_ORBIT_IDS.has(planet.id);
  const radius = planet.radius * (isMobile ? 0.84 : 1);
  const effectiveOrbitScale = isMoon ? (isMobile ? 0.84 : 1) : orbitScale;
  const scaledOrbitRadius = planet.orbitRadius * effectiveOrbitScale;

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

  const defaultOrbitColor = isMoon ? '#94a3b8' : isInnerOrbit ? '#d97706' : '#64748b';
  const activeOrbitColor = planet.atmosphereColor;

  return (
    <group>
      {/* Ultra-thin Translucent 3D Elliptical Orbit Line */}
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
                isSelected ? 0.022 : hovered ? 0.018 : isMoon ? 0.008 : 0.011,
                8,
                isMoon ? 64 : 112,
              ]}
            />
            <meshBasicMaterial
              color={isSelected || hovered ? activeOrbitColor : defaultOrbitColor}
              transparent
              opacity={isSelected ? 0.85 : hovered ? 0.72 : isMoon ? 0.34 : 0.28}
              depthWrite={false}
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

        {/* Lightweight Sphere Hitbox for Raycasting */}
        <mesh
          geometry={sharedHitboxGeometry}
          scale={radius * (planet.hasRings ? 1.65 : 1.35)}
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
        <mesh geometry={sharedHitboxGeometry} scale={radius * 1.03} raycast={() => null}>
          <shaderMaterial
            vertexShader={atmosphereVertexShader}
            fragmentShader={atmosphereFragmentShader}
            uniforms={atmosphereUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Subtle Aura Halo */}
        <sprite scale={[radius * 2.5, radius * 2.5, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTexture}
            color={planet.atmosphereColor}
            transparent
            opacity={isSelected || hovered ? 0.28 : 0.08}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* Clean Translucent Floating Pill ONLY on Hover or Selection */}
        {(hovered || isSelected) && (
          <Html
            center
            position={[0, -radius * 1.6, 0]}
            distanceFactor={isMobile ? 20 : 18}
            zIndexRange={[10, 0]}
          >
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(planet.id);
              }}
              className="whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold tracking-wider text-white hud-glass-subtle shadow-lg"
            >
              <span
                className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                style={{ backgroundColor: planet.primaryColor }}
              />
              <span>
                {planet.shortName[locale].toUpperCase()} —{' '}
                {planet.sectionTitle[locale].toUpperCase()}
              </span>
            </button>
          </Html>
        )}
      </group>
    </group>
  );
});
