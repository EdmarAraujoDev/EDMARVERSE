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
  const hitboxMeshRef = useRef<THREE.InstancedMesh>(null);

  const { starGeo, starMat, hitboxGeo, hitboxMat } = useMemo(() => {
    const geo = new THREE.OctahedronGeometry(0.2, 0);
    const mat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    // Forgiving invisible raycast proxy so delicate 0.2-radius stars remain effortless to hover/click
    const hGeo = new THREE.SphereGeometry(0.55, 8, 8);
    const hMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    return { starGeo: geo, starMat: mat, hitboxGeo: hGeo, hitboxMat: hMat };
  }, []);

  useEffect(() => {
    const hitboxMesh = hitboxMeshRef.current;
    onRegisterInstancedMesh(hitboxMesh);
    return () => {
      onRegisterInstancedMesh(null);
    };
  }, [onRegisterInstancedMesh]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      starMat.dispose();
      hitboxGeo.dispose();
      hitboxMat.dispose();
    };
  }, [starGeo, starMat, hitboxGeo, hitboxMat]);

  const visibleStarCount = Math.min(stars.length, MAX_COMMUNITY_STARS);

  // Update instance matrices ONLY when stars list loads or a new star is added (never inside useFrame)
  useEffect(() => {
    const mesh = meshRef.current;
    const hitboxMesh = hitboxMeshRef.current;
    if (!mesh || !hitboxMesh) return;

    const dummy = new THREE.Object3D();
    const pos = new THREE.Vector3();

    for (let i = 0; i < visibleStarCount; i += 1) {
      const star = stars[i];
      if (!star) continue;
      computeCommunityStarPositionInto(star.id, pos);
      const tilt = hashRotationSeed(star.id, 131) * Math.PI;
      dummy.position.copy(pos);
      dummy.rotation.set(tilt * 0.5, tilt, tilt * 0.25);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      hitboxMesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.count = visibleStarCount;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();

    hitboxMesh.count = visibleStarCount;
    hitboxMesh.instanceMatrix.needsUpdate = true;
    hitboxMesh.computeBoundingSphere();
  }, [stars, visibleStarCount]);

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
        count={visibleStarCount}
        castShadow={false}
        receiveShadow={false}
        frustumCulled={false}
        raycast={() => null}
      />

      <instancedMesh
        ref={hitboxMeshRef}
        args={[hitboxGeo, hitboxMat, MAX_COMMUNITY_STARS]}
        count={visibleStarCount}
        castShadow={false}
        receiveShadow={false}
        frustumCulled={false}
      />

      {activeStar && activeStarPos && selectedStarId !== activeStar.id && (
        <Html
          position={[activeStarPos.x, activeStarPos.y + 0.44, activeStarPos.z]}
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
