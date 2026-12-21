import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  achievementsData,
  LOCKED_ACHIEVEMENT_COLOR,
  LOCKED_ACHIEVEMENT_OPACITY,
  type AchievementGeometryKind,
} from '../../data/achievements';
import type { Locale } from '../../types/portfolio';

interface AchievementsHall3DProps {
  locale: Locale;
  unlockedIds: readonly string[];
  hoveredAchievementId: string | null;
  selectedAchievementId: string | null;
  isAnimating: boolean;
  isFlightMode: boolean;
  isDetailDrawerOpen: boolean;
  onRegisterHitboxes: (meshes: THREE.Mesh[]) => void;
}

function createTrophyGeometry(kind: AchievementGeometryKind): THREE.BufferGeometry {
  switch (kind) {
    case 'octahedron':
      return new THREE.OctahedronGeometry(0.54, 0);
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(0.52, 0);
    case 'torus':
      return new THREE.TorusGeometry(0.42, 0.14, 10, 20);
    case 'tetrahedron':
      return new THREE.TetrahedronGeometry(0.56, 0);
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(0.5, 0);
  }
}

export const AchievementsHall3D = memo(function AchievementsHall3D({
  locale,
  unlockedIds,
  hoveredAchievementId,
  selectedAchievementId,
  isAnimating,
  isFlightMode,
  isDetailDrawerOpen,
  onRegisterHitboxes,
}: AchievementsHall3DProps) {
  const meshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const hitboxRefs = useRef<Array<THREE.Mesh | null>>([]);

  // Pre-allocate geometries, materials, and shared proxy hitbox once (Zero-GC)
  const resources = useMemo(() => {
    const hitboxGeo = new THREE.SphereGeometry(0.95, 10, 10);
    const hitboxMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });

    const items = achievementsData.map((def) => {
      const geo = createTrophyGeometry(def.geometryKind);
      const mat = new THREE.MeshBasicMaterial({
        color: LOCKED_ACHIEVEMENT_COLOR,
        wireframe: true,
        transparent: true,
        opacity: LOCKED_ACHIEVEMENT_OPACITY,
      });
      return { def, geo, mat };
    });

    return { hitboxGeo, hitboxMat, items };
  }, []);

  useEffect(() => {
    return () => {
      resources.hitboxGeo.dispose();
      resources.hitboxMat.dispose();
      for (const item of resources.items) {
        item.geo.dispose();
        item.mat.dispose();
      }
    };
  }, [resources]);

  // Register invisible raycaster hitboxes on mount and clean up on unmount
  useEffect(() => {
    const registered = hitboxRefs.current.filter(
      (mesh): mesh is THREE.Mesh => mesh instanceof THREE.Mesh,
    );
    onRegisterHitboxes(registered);
    return () => onRegisterHitboxes([]);
  }, [onRegisterHitboxes]);

  const unlockedSet = useMemo(() => new Set(unlockedIds), [unlockedIds]);

  // Mutate materials in-place when achievements unlock (no geometry/material recreation)
  useEffect(() => {
    for (let i = 0; i < resources.items.length; i += 1) {
      const item = resources.items[i]!;
      const isUnlocked = unlockedSet.has(item.def.id);
      const targetColor = isUnlocked ? item.def.unlockedColor : LOCKED_ACHIEVEMENT_COLOR;
      const targetOpacity = isUnlocked ? 1 : LOCKED_ACHIEVEMENT_OPACITY;

      if (
        item.mat.wireframe !== !isUnlocked ||
        item.mat.opacity !== targetOpacity ||
        item.mat.color.getHexString() !== targetColor.slice(1)
      ) {
        item.mat.wireframe = !isUnlocked;
        item.mat.color.set(targetColor);
        item.mat.opacity = targetOpacity;
        item.mat.transparent = !isUnlocked;
        item.mat.needsUpdate = true;
      }
    }
  }, [resources, unlockedSet]);

  useFrame((_, rawDelta) => {
    if (!isAnimating) return;
    const delta = Math.min(rawDelta, 0.05);
    for (let i = 0; i < resources.items.length; i += 1) {
      const mesh = meshRefs.current[i];
      if (!mesh) continue;
      if (unlockedSet.has(resources.items[i]!.def.id)) {
        mesh.rotation.y += delta * 0.78;
      }
    }
  });

  return (
    <group name="achievementsGroup">
      {resources.items.map(({ def, geo, mat }, index) => {
        const isUnlocked = unlockedSet.has(def.id);
        const isHighlighted =
          !isFlightMode &&
          !isDetailDrawerOpen &&
          hoveredAchievementId === def.id &&
          selectedAchievementId !== def.id;

        return (
          <group key={def.id} position={[def.position[0], def.position[1], def.position[2]]}>
            <mesh
              ref={(el) => {
                meshRefs.current[index] = el;
              }}
              geometry={geo}
              material={mat}
              scale={isHighlighted ? 1.18 : 1}
              castShadow={false}
              receiveShadow={false}
              raycast={() => null}
            />

            <mesh
              ref={(el) => {
                hitboxRefs.current[index] = el;
              }}
              geometry={resources.hitboxGeo}
              material={resources.hitboxMat}
              userData={{ achievementId: def.id }}
              visible
              castShadow={false}
              receiveShadow={false}
            />

            {isHighlighted && (
              <Html
                position={[0, 1.05, 0]}
                center
                zIndexRange={[30, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <div
                  className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-lg select-none ${
                    isUnlocked
                      ? 'border-amber-400/60 bg-[#080d1a] text-amber-100'
                      : 'border-slate-500/50 bg-[#080d1a] text-slate-200'
                  }`}
                >
                  {isUnlocked
                    ? `🏆 ${def.title[locale]}`
                    : locale === 'pt'
                      ? '🔒 Conquista Bloqueada'
                      : '🔒 Locked Achievement'}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
});
