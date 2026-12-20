import { memo, useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { NormalizedBodyAsset } from '../../lib/solarModels';
import { getSunCoronaTexture } from '../../lib/textures';
import type { CelestialBodyId } from '../../types/portfolio';

interface SunProps {
  asset?: NormalizedBodyAsset;
  radius: number;
  isAnimating: boolean;
  isMobile: boolean;
  isWireframeMode?: boolean;
  isSelected: boolean;
  isHovered: boolean;
  pillLabel: string;
  hitboxGeometry: THREE.BufferGeometry;
  hitboxMaterial: THREE.Material;
  onRegisterHitbox: (id: CelestialBodyId, mesh: THREE.Mesh | null) => void;
  onSelectSun: () => void;
}

export const Sun = memo(function Sun({
  asset,
  radius,
  isAnimating,
  isMobile,
  isWireframeMode = false,
  isSelected,
  isHovered,
  pillLabel,
  hitboxGeometry,
  hitboxMaterial,
  onRegisterHitbox,
  onSelectSun,
}: SunProps) {
  const coreRef = useRef<THREE.Mesh>(null);
  const hitboxRef = useRef<THREE.Mesh>(null);
  const coronaTexture = useMemo(() => getSunCoronaTexture(), []);

  useEffect(() => {
    if (!asset) return;
    const mats = Array.isArray(asset.material) ? asset.material : [asset.material];
    mats.forEach((m) => {
      if ('wireframe' in m) {
        (m as THREE.MeshStandardMaterial).wireframe = isWireframeMode;
      }
    });
  }, [asset, isWireframeMode]);

  useEffect(() => {
    const mesh = hitboxRef.current;
    if (mesh) {
      mesh.userData.bodyId = 'sun' satisfies CelestialBodyId;
      onRegisterHitbox('sun', mesh);
    }
    return () => {
      onRegisterHitbox('sun', null);
    };
  }, [onRegisterHitbox]);

  useFrame((_, rawDelta) => {
    if (!isAnimating || !coreRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    coreRef.current.rotation.y += delta * 0.06;
  });

  const sunScale = (isMobile ? 0.86 : 1) * radius * (isSelected || isHovered ? 1.03 : 1);

  return (
    <group scale={sunScale}>
      {/* Dynamic point light without shadow maps for high performance */}
      <pointLight color="#ffd89b" intensity={15.0} distance={150} decay={0.82} castShadow={false} />

      {/* Authentic Normalized GLTF Solar Mesh */}
      {asset && (
        <mesh
          ref={coreRef}
          geometry={asset.geometry}
          material={asset.material}
          castShadow={false}
          receiveShadow={false}
          frustumCulled
          raycast={() => null}
        />
      )}

      {/* Child Proxy Hitbox (visible=true so Raycaster always hits, invisible via material) */}
      <mesh
        ref={hitboxRef}
        visible
        scale={1.25}
        geometry={hitboxGeometry}
        material={hitboxMaterial}
      />

      {/* Lightweight Additive 128x128 Corona Billboard Sprite (replaces heavy shader/bloom) */}
      <sprite scale={[5.4, 5.4, 1]} raycast={() => null}>
        <spriteMaterial
          map={coronaTexture}
          transparent
          opacity={isSelected || isHovered ? 0.92 : 0.76}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Floating Pill Badge exclusively on hover */}
      {isHovered && (
        <Html position={[1.28, 0, 0]} center zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
          <button
            type="button"
            data-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelectSun();
            }}
            className="pointer-events-auto whitespace-nowrap rounded-full px-3.5 py-1 text-[11px] font-semibold tracking-wider text-slate-100 hud-glass-subtle hover:border-amber-300/60 transition-colors"
          >
            {pillLabel}
          </button>
        </Html>
      )}
    </group>
  );
});
