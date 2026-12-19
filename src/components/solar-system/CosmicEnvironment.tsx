import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getCosmicSkyTexture, getSoftGlowTexture } from '../../lib/textures';

interface CosmicEnvironmentProps {
  starCount: number;
  dustCount: number;
  asteroidCount: number;
  isAnimating: boolean;
  prefersReducedMotion?: boolean;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const giantRimVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const giantRimFragmentShader = `
  uniform vec3 uRimColor;
  uniform vec3 uCoreColor;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 3.2);
    vec3 col = mix(uCoreColor, uRimColor, rim);
    float alpha = 0.22 + rim * 0.64;
    gl_FragColor = vec4(col, alpha);
  }
`;

const METEOR_COUNT = 5;

const meteorTrailVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const meteorTrailFragmentShader = `
  uniform vec3 uColor;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float along = clamp(vUv.y, 0.0, 1.0);
    float curve = along * along;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), curve * 0.65), curve * uAlpha);
  }
`;

function buildStarLayerGeometry(count: number, minR: number, maxR: number, seedOffset: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#e0f2fe'),
    new THREE.Color('#7dd3fc'),
    new THREE.Color('#ddd6fe'),
    new THREE.Color('#fde68a'),
    new THREE.Color('#f9a8d4'),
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
  prefersReducedMotion = false,
}: CosmicEnvironmentProps) {
  const skyMeshRef = useRef<THREE.Mesh>(null);
  const farStarsRef = useRef<THREE.Points>(null);
  const midStarsRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const asteroidsRef = useRef<THREE.InstancedMesh>(null);
  const meteorGroupRefs = useRef<Array<THREE.Group | null>>([]);

  const skyTexture = useMemo(() => getCosmicSkyTexture(), []);
  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const upperGiantUniforms = useMemo(
    () => ({
      uRimColor: { value: new THREE.Color('#38bdf8') },
      uCoreColor: { value: new THREE.Color('#020718') },
    }),
    [],
  );
  const lowerGiantUniforms = useMemo(
    () => ({
      uRimColor: { value: new THREE.Color('#a855f7') },
      uCoreColor: { value: new THREE.Color('#020614') },
    }),
    [],
  );

  const farStarGeo = useMemo(
    () => buildStarLayerGeometry(Math.round(starCount * 0.65), 55, 112, 11),
    [starCount],
  );
  const midStarGeo = useMemo(
    () => buildStarLayerGeometry(Math.round(starCount * 0.35), 28, 54, 97),
    [starCount],
  );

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

  const asteroidGeo = useMemo(() => new THREE.DodecahedronGeometry(0.16, 0), []);
  const meteorHeadGeo = useMemo(() => new THREE.SphereGeometry(0.14, 10, 10), []);
  const meteorTailGeo = useMemo(() => new THREE.CylinderGeometry(0.11, 0.004, 6.4, 8, 1, true), []);
  const asteroidMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.72,
        metalness: 0.42,
      }),
    [],
  );

  const asteroidSeeds = useMemo(() => {
    return Array.from({ length: asteroidCount }, (_, i) => ({
      angle: (i / asteroidCount) * Math.PI * 2 + seededRandom(i + 100) * 0.4,
      radius: 17.5 + seededRandom(i + 200) * 5.2,
      yOffset: (seededRandom(i + 300) - 0.5) * 3.4,
      scale: 0.45 + seededRandom(i + 400) * 1.05,
      rotX: seededRandom(i + 500) * Math.PI,
      rotY: seededRandom(i + 600) * Math.PI,
    }));
  }, [asteroidCount]);

  const meteorConfigs = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const colors = ['#7dd3fc', '#e0f2fe', '#c084fc', '#fde68a', '#38bdf8'];
    return Array.from({ length: METEOR_COUNT }, (_, i) => {
      const fromRight = i % 2 === 0;
      const start = new THREE.Vector3(
        fromRight ? 34 + i * 3 : -34 - i * 3,
        12 + ((i * 5) % 9) - 2,
        -22 - (i % 3) * 6,
      );
      const dir = new THREE.Vector3(fromRight ? -1 : 1, -0.38 - (i % 3) * 0.1, 0.08).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
      const color = colors[i % colors.length] ?? '#7dd3fc';
      return {
        start,
        dir,
        quat,
        speed: 18 + (i % 3) * 5.5,
        cycle: 6.5 + i * 2.1,
        offset: i * 1.7,
        travelDist: 78,
        color,
        trailUniforms: {
          uColor: { value: new THREE.Color(color) },
          uAlpha: { value: 0.85 },
        },
      };
    });
  }, []);

  // Build asteroid InstancedMesh transforms once on mount (rotated smoothly on GPU via group rotation)
  useEffect(() => {
    if (!asteroidsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < asteroidSeeds.length; i += 1) {
      const seed = asteroidSeeds[i];
      if (!seed) continue;
      dummy.position.set(
        Math.cos(seed.angle) * seed.radius,
        seed.yOffset,
        Math.sin(seed.angle) * seed.radius * 0.85,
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
      midStarGeo.dispose();
      dustGeometry.dispose();
      asteroidGeo.dispose();
      asteroidMat.dispose();
      meteorHeadGeo.dispose();
      meteorTailGeo.dispose();
    };
  }, [
    farStarGeo,
    midStarGeo,
    dustGeometry,
    asteroidGeo,
    asteroidMat,
    meteorHeadGeo,
    meteorTailGeo,
  ]);

  useFrame((state, rawDelta) => {
    if (!isAnimating) return;
    const delta = Math.min(rawDelta, 0.05);

    const t = state.clock.elapsedTime;
    if (skyMeshRef.current) skyMeshRef.current.rotation.y += delta * 0.003;
    if (farStarsRef.current) farStarsRef.current.rotation.y += delta * 0.005;
    if (midStarsRef.current) midStarsRef.current.rotation.y += delta * 0.01;
    if (dustRef.current) dustRef.current.rotation.y -= delta * 0.014;
    if (asteroidsRef.current) asteroidsRef.current.rotation.y += delta * 0.018;

    for (let i = 0; i < meteorConfigs.length; i += 1) {
      const m = meteorConfigs[i];
      const grp = meteorGroupRefs.current[i];
      if (!m || !grp) continue;
      if (prefersReducedMotion) {
        grp.visible = false;
        continue;
      }
      const cycleTime = (t + m.offset) % m.cycle;
      const activeDuration = m.travelDist / m.speed;
      if (cycleTime <= activeDuration) {
        grp.visible = true;
        const dist = cycleTime * m.speed;
        grp.position.copy(m.start).addScaledVector(m.dir, dist);
        const fade =
          Math.min(1, cycleTime / 0.35) * Math.min(1, (activeDuration - cycleTime) / 0.45);
        m.trailUniforms.uAlpha.value = fade * 0.88;
      } else {
        grp.visible = false;
      }
    }
  });

  return (
    <group>
      {/* Baked Deep Cobalt & Galactic Nebula Sky-Dome (1 texture lookup per pixel) */}
      <mesh ref={skyMeshRef}>
        <sphereGeometry args={[125, 24, 16]} />
        <meshBasicMaterial map={skyTexture} side={THREE.BackSide} depthWrite={false} />
      </mesh>

      {/* Distant Colossal Cosmic Horizons */}
      <mesh position={[0, 36, -54]}>
        <sphereGeometry args={[28, 28, 20]} />
        <shaderMaterial
          vertexShader={giantRimVertexShader}
          fragmentShader={giantRimFragmentShader}
          uniforms={upperGiantUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -40, -52]}>
        <sphereGeometry args={[32, 28, 20]} />
        <shaderMaterial
          vertexShader={giantRimVertexShader}
          fragmentShader={giantRimFragmentShader}
          uniforms={lowerGiantUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Volumetric Colored Nebula Clouds */}
      <sprite position={[-22, 10, -32]} scale={[38, 26, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#2563eb"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite position={[24, 9, -30]} scale={[36, 24, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#9333ea"
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Multi-Layer Starfields */}
      <points ref={farStarsRef} geometry={farStarGeo}>
        <pointsMaterial
          map={glowTexture}
          size={0.28}
          vertexColors
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <points ref={midStarsRef} geometry={midStarGeo}>
        <pointsMaterial
          map={glowTexture}
          size={0.44}
          vertexColors
          transparent
          opacity={0.96}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Space Dust */}
      <points ref={dustRef} geometry={dustGeometry}>
        <pointsMaterial
          map={glowTexture}
          color="#93c5fd"
          size={0.16}
          transparent
          opacity={0.45}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* GPU-Rotated Instanced Asteroid Belt */}
      <instancedMesh ref={asteroidsRef} args={[asteroidGeo, asteroidMat, asteroidSeeds.length]} />

      {/* Deep-Space Shooting Meteors Behind Solar System */}
      <group>
        {meteorConfigs.map((m, idx) => (
          <group
            key={idx}
            ref={(el) => {
              meteorGroupRefs.current[idx] = el;
            }}
            quaternion={m.quat}
            visible={false}
          >
            <mesh geometry={meteorHeadGeo}>
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <sprite scale={[1.35, 1.35, 1]}>
              <spriteMaterial
                map={glowTexture}
                color={m.color}
                transparent
                opacity={0.92}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
            <mesh geometry={meteorTailGeo} position={[0, -3.2, 0]}>
              <shaderMaterial
                vertexShader={meteorTrailVertexShader}
                fragmentShader={meteorTrailFragmentShader}
                uniforms={m.trailUniforms}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
});
