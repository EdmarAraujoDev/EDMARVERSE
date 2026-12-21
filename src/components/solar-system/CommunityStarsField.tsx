import { memo, useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  computeCommunityStarPositionInto,
  MAX_COMMUNITY_STARS,
  type CommunityStar,
} from '../../services/communityStars';

interface CommunityStarsFieldProps {
  stars: CommunityStar[];
  hoveredStarId: string | null;
  selectedStarId: string | null;
  isDetailDrawerOpen: boolean;
  onRegisterInstancedMesh: (mesh: THREE.InstancedMesh | null) => void;
}

function hashRotationSeed(input: string, salt: number): number {
  let hash = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return (hash >>> 0) / 4294967295;
}

export const CommunityStarsField = memo(function CommunityStarsField({
  stars,
  hoveredStarId,
  selectedStarId,
  isDetailDrawerOpen,
  onRegisterInstancedMesh,
}: CommunityStarsFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const { starGeo, starMat } = useMemo(() => {
    const geo = new THREE.OctahedronGeometry(0.45, 0);
    const mat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    return { starGeo: geo, starMat: mat };
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    onRegisterInstancedMesh(mesh);
    return () => {
      onRegisterInstancedMesh(null);
    };
  }, [onRegisterInstancedMesh]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      starMat.dispose();
    };
  }, [starGeo, starMat]);

  // Update instance matrices ONLY when stars list loads or a new star is added (never inside useFrame)
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const count = Math.min(stars.length, MAX_COMMUNITY_STARS);
    const dummy = new THREE.Object3D();
    const pos = new THREE.Vector3();

    for (let i = 0; i < count; i += 1) {
      const star = stars[i];
      if (!star) continue;
      computeCommunityStarPositionInto(star.id, pos);
      const tilt = hashRotationSeed(star.id, 131) * Math.PI;
      dummy.position.copy(pos);
      dummy.rotation.set(tilt * 0.5, tilt, tilt * 0.25);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [stars]);

  const activeStar = useMemo(() => {
    if (isDetailDrawerOpen || !hoveredStarId) return null;
    return stars.find((s) => s.id === hoveredStarId) ?? null;
  }, [hoveredStarId, isDetailDrawerOpen, stars]);

  const activeStarPos = useMemo(() => {
    if (!activeStar) return null;
    return computeCommunityStarPositionInto(activeStar.id, new THREE.Vector3());
  }, [activeStar]);

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[starGeo, starMat, MAX_COMMUNITY_STARS]}
        count={0}
        castShadow={false}
        receiveShadow={false}
        frustumCulled={false}
      />

      {activeStar && activeStarPos && selectedStarId !== activeStar.id && (
        <Html
          position={[activeStarPos.x, activeStarPos.y + 0.78, activeStarPos.z]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-yellow-300/60 bg-[#080d1a] px-3 py-1 text-[11px] font-semibold tracking-wide text-yellow-200 shadow-lg">
            ★ {activeStar.name}
          </div>
        </Html>
      )}
    </group>
  );
});
