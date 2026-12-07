import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '../../lib/textures';

interface CosmicEnvironmentProps {
  starCount: number;
  dustCount: number;
  asteroidCount: number;
  isAnimating: boolean;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function CosmicEnvironment({
  starCount,
  dustCount,
  asteroidCount,
  isAnimating,
}: CosmicEnvironmentProps) {
  const starsRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const asteroidsRef = useRef<THREE.InstancedMesh>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);

  // Multi-plane background starfield
  const starGeometry = useMemo(() => {
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#c4b5fd'),
      new THREE.Color('#fed7aa'),
    ];

    for (let i = 0; i < starCount; i += 1) {
      const r = 34 + seededRandom(i * 3 + 1) * 85;
      const theta = seededRandom(i * 3 + 2) * Math.PI * 2;
      const phi = Math.acos(2 * seededRandom(i * 3 + 3) - 1);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.75;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length] ?? palette[0]!;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, [starCount]);

  // Mid-plane cosmic dust
  const dustGeometry = useMemo(() => {
    const positions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const angle = seededRandom(i * 5 + 11) * Math.PI * 2;
      const radius = 5 + seededRandom(i * 5 + 12) * 26;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (seededRandom(i * 5 + 13) - 0.5) * 14;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, [dustCount]);

  // Instanced asteroid belt geometry & transforms
  const asteroidGeo = useMemo(() => new THREE.DodecahedronGeometry(0.18, 0), []);
  const asteroidMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.88,
        metalness: 0.18,
      }),
    [],
  );

  const asteroidSeeds = useMemo(() => {
    return Array.from({ length: asteroidCount }, (_, i) => ({
      angle: (i / asteroidCount) * Math.PI * 2 + seededRandom(i + 100) * 0.4,
      radius: 19.5 + seededRandom(i + 200) * 5.2,
      yOffset: (seededRandom(i + 300) - 0.5) * 3.2,
      scale: 0.55 + seededRandom(i + 400) * 1.15,
      speed: 0.015 + seededRandom(i + 500) * 0.02,
      rotSpeed: 0.25 + seededRandom(i + 600) * 0.5,
    }));
  }, [asteroidCount]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      dustGeometry.dispose();
      asteroidGeo.dispose();
      asteroidMat.dispose();
    };
  }, [starGeometry, dustGeometry, asteroidGeo, asteroidMat]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (isAnimating) {
      if (starsRef.current) {
        starsRef.current.rotation.y += delta * 0.008;
      }
      if (dustRef.current) {
        dustRef.current.rotation.y -= delta * 0.014;
      }
    }

    if (asteroidsRef.current) {
      for (let i = 0; i < asteroidSeeds.length; i += 1) {
        const seed = asteroidSeeds[i];
        if (!seed) continue;
        const a = seed.angle + (isAnimating ? t * seed.speed : 0);
        dummy.position.set(
          Math.cos(a) * seed.radius,
          seed.yOffset + Math.sin(a * 2) * 0.35,
          Math.sin(a) * seed.radius * 0.85,
        );
        dummy.rotation.set(t * seed.rotSpeed * 0.3, t * seed.rotSpeed * 0.5, 0);
        dummy.scale.setScalar(seed.scale);
        dummy.updateMatrix();
        asteroidsRef.current.setMatrixAt(i, dummy.matrix);
      }
      asteroidsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Starfield */}
      <points ref={starsRef} geometry={starGeometry}>
        <pointsMaterial
          map={glowTexture}
          size={0.42}
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Space Dust */}
      <points ref={dustRef} geometry={dustGeometry}>
        <pointsMaterial
          map={glowTexture}
          color="#7dd3fc"
          size={0.18}
          transparent
          opacity={0.45}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Volumetric Nebula Clouds */}
      <sprite position={[-24, 9, -28]} scale={[36, 24, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#1d4ed8"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite position={[26, 11, -26]} scale={[34, 24, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#7c3aed"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite position={[14, -10, -24]} scale={[30, 20, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#db2777"
          transparent
          opacity={0.12}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite position={[-18, -9, -22]} scale={[28, 18, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#0284c7"
          transparent
          opacity={0.15}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Instanced Asteroid Belt */}
      <instancedMesh ref={asteroidsRef} args={[asteroidGeo, asteroidMat, asteroidSeeds.length]} />
    </group>
  );
}
