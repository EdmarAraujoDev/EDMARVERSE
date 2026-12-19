import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '../../lib/textures';

interface CosmicEnvironmentProps {
  starCount: number;
  dustCount: number;
  asteroidCount: number;
  isAnimating: boolean;
  prefersReducedMotion?: boolean;
}

const COSMIC_BACKGROUND_URL = '/assets/cosmic-background.jpg';

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function buildStarLayerGeometry(count: number, minR: number, maxR: number, seedOffset: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#e0f2fe'),
    new THREE.Color('#7dd3fc'),
    new THREE.Color('#ddd6fe'),
    new THREE.Color('#fde68a'),
  ];

  for (let i = 0; i < count; i += 1) {
    const r = minR + seededRandom(i * 3 + 1 + seedOffset) * (maxR - minR);
    const theta = seededRandom(i * 3 + 2 + seedOffset) * Math.PI * 2;
    const phi = Math.acos(2 * seededRandom(i * 3 + 3 + seedOffset) - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.78;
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
}

export const CosmicEnvironment = memo(function CosmicEnvironment({
  starCount,
  dustCount,
  asteroidCount,
  isAnimating,
}: CosmicEnvironmentProps) {
  const skyMeshRef = useRef<THREE.Mesh>(null);
  const farStarsRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const asteroidsRef = useRef<THREE.InstancedMesh>(null);
  const [skyTexture, setSkyTexture] = useState<THREE.Texture | null>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);

  // Load cosmic-background.jpg asynchronously with SRGBColorSpace and dispose cleanly on unmount
  useEffect(() => {
    let active = true;
    let loadedTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();

    loader.load(
      COSMIC_BACKGROUND_URL,
      (texture) => {
        if (!active) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        loadedTex = texture;
        setSkyTexture(texture);
      },
      undefined,
      () => {
        // Fallback preserves deep #030712 skybox color silently if offline
      },
    );

    return () => {
      active = false;
      loadedTex?.dispose();
    };
  }, []);

  const farStarGeo = useMemo(
    () => buildStarLayerGeometry(Math.round(starCount * 0.55), 55, 112, 11),
    [starCount],
  );

  const dustGeometry = useMemo(() => {
    const positions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const angle = seededRandom(i * 5 + 11) * Math.PI * 2;
      const radius = 6 + seededRandom(i * 5 + 12) * 26;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (seededRandom(i * 5 + 13) - 0.5) * 12;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, [dustCount]);

  const asteroidGeo = useMemo(() => new THREE.DodecahedronGeometry(0.11, 0), []);
  const asteroidMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.78,
        metalness: 0.35,
      }),
    [],
  );

  const asteroidSeeds = useMemo(() => {
    return Array.from({ length: asteroidCount }, (_, i) => ({
      angle: (i / asteroidCount) * Math.PI * 2 + seededRandom(i + 100) * 0.4,
      radius: 10.6 + seededRandom(i + 200) * 0.9,
      yOffset: (seededRandom(i + 300) - 0.5) * 0.65,
      scale: 0.35 + seededRandom(i + 400) * 0.65,
      rotX: seededRandom(i + 500) * Math.PI,
      rotY: seededRandom(i + 600) * Math.PI,
    }));
  }, [asteroidCount]);

  useEffect(() => {
    if (!asteroidsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < asteroidSeeds.length; i += 1) {
      const seed = asteroidSeeds[i];
      if (!seed) continue;
      dummy.position.set(
        Math.cos(seed.angle) * seed.radius,
        seed.yOffset,
        Math.sin(seed.angle) * seed.radius * 0.92,
      );
      dummy.rotation.set(seed.rotX, seed.rotY, 0);
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      asteroidsRef.current.setMatrixAt(i, dummy.matrix);
    }
    asteroidsRef.current.instanceMatrix.needsUpdate = true;
  }, [asteroidSeeds]);

  useEffect(() => {
    return () => {
      farStarGeo.dispose();
      dustGeometry.dispose();
      asteroidGeo.dispose();
      asteroidMat.dispose();
    };
  }, [farStarGeo, dustGeometry, asteroidGeo, asteroidMat]);

  useFrame((_, rawDelta) => {
    if (!isAnimating) return;
    const delta = Math.min(rawDelta, 0.05);

    if (skyMeshRef.current) skyMeshRef.current.rotation.y += delta * 0.0018;
    if (farStarsRef.current) farStarsRef.current.rotation.y += delta * 0.004;
    if (dustRef.current) dustRef.current.rotation.y -= delta * 0.009;
    if (asteroidsRef.current) asteroidsRef.current.rotation.y += delta * 0.015;
  });

  return (
    <group>
      {/* Authentic Cosmic Background Skybox (public/assets/cosmic-background.jpg) */}
      <mesh ref={skyMeshRef} rotation={[0.08, -0.45, 0]}>
        <sphereGeometry args={[128, 32, 24]} />
        <meshBasicMaterial
          map={skyTexture ?? undefined}
          color={skyTexture ? '#ffffff' : '#050918'}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle Layered Foreground Stars & Space Dust */}
      <points ref={farStarsRef} geometry={farStarGeo}>
        <pointsMaterial
          map={glowTexture}
          size={0.26}
          vertexColors
          transparent
          opacity={0.72}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points ref={dustRef} geometry={dustGeometry}>
        <pointsMaterial
          map={glowTexture}
          color="#93c5fd"
          size={0.14}
          transparent
          opacity={0.3}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Subtle Asteroid Belt between Mars & Jupiter */}
      <instancedMesh ref={asteroidsRef} args={[asteroidGeo, asteroidMat, asteroidSeeds.length]} />
    </group>
  );
});
