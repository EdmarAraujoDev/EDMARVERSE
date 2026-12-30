import { memo, useEffect, useMemo, useRef } from 'react';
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
  moonOrbitRing: THREE.LineLoop | null;
  hovered: boolean;
}

interface PlanetMeshProps {
  planet: CelestialBodyConfig;
  asset?: NormalizedBodyAsset;
  locale: Locale;
  isSelected: boolean;
  isHovered: boolean;
  isMobile: boolean;
  isWireframeMode?: boolean;
  showOrbitRing?: boolean;
  hitboxGeometry: THREE.BufferGeometry;
  hitboxMaterial: THREE.Material;
  onRegisterHitbox: (id: CelestialBodyId, mesh: THREE.Mesh | null) => void;
  handlesMapRef: React.MutableRefObject<Partial<Record<OrbitingBodyId, OrbitingBodyHandles>>>;
  onSelect: (id: CelestialBodyId) => void;
}

export const PlanetMesh = memo(function PlanetMesh({
  planet,
  asset,
  locale,
  isSelected,
  isHovered,
  isMobile,
  isWireframeMode = false,
  showOrbitRing = true,
  hitboxGeometry,
  hitboxMaterial,
  onRegisterHitbox,
  handlesMapRef,
  onSelect,
}: PlanetMeshProps) {
  const hitboxRef = useRef<THREE.Mesh>(null);
  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const bodyId = planet.id as OrbitingBodyId;
  const isMoon = planet.kind === 'moon';
  const radius = planet.radius * (isMobile ? 0.84 : 1);
  const hitboxRadius = planet.hasRings
    ? Math.max(radius * 1.65, 0.75)
    : Math.max(radius * 1.4, 0.55);

  // Lightweight 1-draw-call Moon orbit LineLoop following Earth
  const moonOrbitGeometry = useMemo(() => {
    if (!isMoon) return null;
    const segments = isMobile ? 32 : 48;
    const positions = new Float32Array(segments * 3);
    const orbitScale = isMobile ? 0.84 : 1;
    const a = planet.orbitRadius * orbitScale;
    const b = a * Math.sqrt(Math.max(0.1, 1 - planet.eccentricity * planet.eccentricity));
    for (let i = 0; i < segments; i += 1) {
      const ang = (i / segments) * Math.PI * 2;
      const x = Math.cos(ang) * a;
      const zFlat = Math.sin(ang) * b;
      positions[i * 3] = x;
      positions[i * 3 + 1] = zFlat * Math.sin(planet.orbitInclination);
      positions[i * 3 + 2] = zFlat * Math.cos(planet.orbitInclination);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [isMobile, isMoon, planet.eccentricity, planet.orbitInclination, planet.orbitRadius]);

  useEffect(() => {
    return () => {
      moonOrbitGeometry?.dispose();
    };
  }, [moonOrbitGeometry]);

  const handleEntry = useMemo<OrbitingBodyHandles>(
    () => ({
      group: null,
      spin: null,
      moonOrbitRing: null,
      hovered: false,
    }),
    [],
  );

  useEffect(() => {
    if (!asset) return;
    const applyWireframe = (mat: THREE.Material | THREE.Material[]) => {
      const list = Array.isArray(mat) ? mat : [mat];
      list.forEach((m) => {
        if ('wireframe' in m) {
          (m as THREE.MeshStandardMaterial).wireframe = isWireframeMode;
        }
      });
    };
    applyWireframe(asset.material);
    if (asset.extraMaterial) applyWireframe(asset.extraMaterial);
  }, [asset, isWireframeMode]);

  useEffect(() => {
    handleEntry.hovered = isHovered;
  }, [handleEntry, isHovered]);

  useEffect(() => {
    const handlesMap = handlesMapRef.current;
    handlesMap[bodyId] = handleEntry;
    const hitMesh = hitboxRef.current;
    if (hitMesh && planet.visible) {
      hitMesh.userData.bodyId = planet.id;
      onRegisterHitbox(planet.id, hitMesh);
    }
    return () => {
      delete handlesMap[bodyId];
      onRegisterHitbox(planet.id, null);
    };
  }, [bodyId, handleEntry, handlesMapRef, onRegisterHitbox, planet.id, planet.visible]);

  if (!planet.visible) return null;

  return (
    <group>
      {/* Mini-orbit LineLoop exclusively for Moon around Earth */}
      {isMoon && moonOrbitGeometry && (
        <lineLoop
          ref={(el) => {
            handleEntry.moonOrbitRing = el;
          }}
          visible={showOrbitRing}
          geometry={moonOrbitGeometry}
          frustumCulled={false}
          raycast={() => null}
        >
          <lineBasicMaterial
            color={isSelected || isHovered ? planet.atmosphereColor : '#94a3b8'}
            transparent
            opacity={isSelected || isHovered ? 0.78 : 0.34}
          />
        </lineLoop>
      )}

      {/* Orbiting Celestial Body Assembly */}
      <group
        ref={(el) => {
          handleEntry.group = el;
        }}
      >
        {/* Authentic Normalized GLTF Model */}
        <group
          ref={(el) => {
            handleEntry.spin = el;
          }}
          scale={radius}
        >
          {asset && (
            <mesh
              geometry={asset.geometry}
              material={asset.material}
              castShadow={false}
              receiveShadow={false}
              frustumCulled
              raycast={() => null}
            />
          )}

          {asset?.extraGeometry && asset.extraMaterial && (
            <mesh
              geometry={asset.extraGeometry}
              material={asset.extraMaterial}
              castShadow={false}
              receiveShadow={false}
              frustumCulled
              raycast={() => null}
            />
          )}
        </group>

        {/* Child Proxy Hitbox (visible=true, moves automatically with orbiting group) */}
        <mesh
          ref={hitboxRef}
          visible
          scale={hitboxRadius}
          geometry={hitboxGeometry}
          material={hitboxMaterial}
        />

        {/* Lightweight Additive Aura Sprite (replaces heavy Fresnel shader sphere) */}
        <sprite scale={[radius * 2.55, radius * 2.55, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTexture}
            color={planet.atmosphereColor}
            transparent
            opacity={isSelected || isHovered ? 0.34 : 0.1}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* Floating Pill exclusively on Hover */}
        {isHovered && (
          <Html
            center
            position={[0, -radius * 1.6, 0]}
            distanceFactor={isMobile ? 20 : 18}
            zIndexRange={[8, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <button
              type="button"
              data-ui="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(planet.id);
              }}
              className="pointer-events-auto whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold tracking-wider text-white hud-glass-subtle shadow-lg"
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
