import { memo, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface VoyagerProbeProps {
  isAnimating: boolean;
  isMobile: boolean;
  isWireframeMode?: boolean;
  voyagerPosRef: MutableRefObject<THREE.Vector3>;
}

export const VOYAGER_ORBIT_RADIUS = 23.5;

export const VoyagerProbe = memo(function VoyagerProbe({
  isAnimating,
  isMobile,
  isWireframeMode = false,
  voyagerPosRef,
}: VoyagerProbeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const angleRef = useRef(0.95);

  const assets = useMemo(() => {
    const busGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.14, 8);
    const dishGeo = new THREE.ConeGeometry(0.28, 0.12, 12, 1, true);
    const boomGeo = new THREE.BoxGeometry(0.92, 0.024, 0.024);
    const verticalBoomGeo = new THREE.BoxGeometry(0.024, 0.56, 0.024);
    const beaconGeo = new THREE.SphereGeometry(0.045, 8, 8);

    const busMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      metalness: 0.72,
      roughness: 0.28,
    });
    const dishMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.45,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    const boomMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.6,
      roughness: 0.4,
    });
    const beaconMat = new THREE.MeshBasicMaterial({
      color: '#22d3ee',
    });

    return {
      busGeo,
      dishGeo,
      boomGeo,
      verticalBoomGeo,
      beaconGeo,
      busMat,
      dishMat,
      boomMat,
      beaconMat,
    };
  }, []);

  useEffect(() => {
    assets.busMat.wireframe = isWireframeMode;
    assets.dishMat.wireframe = isWireframeMode;
    assets.boomMat.wireframe = isWireframeMode;
    assets.beaconMat.wireframe = isWireframeMode;
  }, [assets, isWireframeMode]);

  useEffect(() => {
    return () => {
      assets.busGeo.dispose();
      assets.dishGeo.dispose();
      assets.boomGeo.dispose();
      assets.verticalBoomGeo.dispose();
      assets.beaconGeo.dispose();
      assets.busMat.dispose();
      assets.dishMat.dispose();
      assets.boomMat.dispose();
      assets.beaconMat.dispose();
    };
  }, [assets]);

  useFrame((_, rawDelta) => {
    const r = VOYAGER_ORBIT_RADIUS * (isMobile ? 0.68 : 1);
    if (isAnimating) {
      const delta = Math.min(rawDelta, 0.05);
      angleRef.current += delta * 0.032;
    }

    const a = angleRef.current;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r * 0.88;
    const y = Math.sin(a * 1.5) * 2.1 + 1.25;

    voyagerPosRef.current.set(x, y, z);
    if (groupRef.current) {
      groupRef.current.position.set(x, y, z);
      groupRef.current.lookAt(0, 0, 0);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Main Octagonal Bus */}
      <mesh
        geometry={assets.busGeo}
        material={assets.busMat}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow={false}
        receiveShadow={false}
        raycast={() => null}
      />
      {/* Parabolic High-Gain Dish */}
      <mesh
        geometry={assets.dishGeo}
        material={assets.dishMat}
        position={[0, 0, 0.14]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow={false}
        receiveShadow={false}
        raycast={() => null}
      />
      {/* 2 Orthogonal Instrument Booms */}
      <mesh
        geometry={assets.boomGeo}
        material={assets.boomMat}
        rotation={[0, 0, 0.32]}
        castShadow={false}
        receiveShadow={false}
        raycast={() => null}
      />
      <mesh
        geometry={assets.verticalBoomGeo}
        material={assets.boomMat}
        position={[0, 0.28, 0]}
        castShadow={false}
        receiveShadow={false}
        raycast={() => null}
      />
      {/* Telemetry Beacon */}
      <mesh
        geometry={assets.beaconGeo}
        material={assets.beaconMat}
        position={[0, 0.56, 0]}
        castShadow={false}
        receiveShadow={false}
        raycast={() => null}
      />
    </group>
  );
});
