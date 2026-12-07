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

const skyVertexShader = `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const skyFragmentShader = `
  uniform float uTime;
  varying vec3 vWorldDir;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), u.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), u.x),
        u.y
      ),
      mix(
        mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), u.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), u.x),
        u.y
      ),
      u.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float drift = uTime * 0.012;
    float swirl = fbm(dir * 2.6 + vec3(drift, -drift * 0.5, drift * 0.7));
    float ribbon = fbm(dir * 4.4 + vec3(swirl * 1.4, -swirl * 0.9, drift));

    vec3 deepAbyss = vec3(0.008, 0.018, 0.055);
    vec3 royalCobalt = vec3(0.035, 0.115, 0.34);
    vec3 electricBlue = vec3(0.075, 0.24, 0.58);
    vec3 cosmicMagenta = vec3(0.32, 0.06, 0.34);

    vec3 col = mix(deepAbyss, royalCobalt, smoothstep(0.25, 0.72, swirl));
    col = mix(col, electricBlue, smoothstep(0.55, 0.88, ribbon) * 0.55);
    float magMask = smoothstep(0.52, 0.85, fbm(dir * 3.1 + vec3(2.4, swirl, -drift)));
    col = mix(col, cosmicMagenta, magMask * 0.32);

    gl_FragColor = vec4(col, 1.0);
  }
`;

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
    float alpha = 0.25 + rim * 0.68;
    gl_FragColor = vec4(col, alpha);
  }
`;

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
  const skyUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const upperGiantUniforms = useMemo(
    () => ({
      uRimColor: { value: new THREE.Color('#38bdf8') },
      uCoreColor: { value: new THREE.Color('#020718') },
    }),
    [],
  );
  const lowerGiantUniforms = useMemo(
    () => ({
      uRimColor: { value: new THREE.Color('#60a5fa') },
      uCoreColor: { value: new THREE.Color('#020614') },
    }),
    [],
  );

  // Multi-plane background starfield
  const starGeometry = useMemo(() => {
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#e0f2fe'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#ddd6fe'),
      new THREE.Color('#fde68a'),
    ];

    for (let i = 0; i < starCount; i += 1) {
      const r = 34 + seededRandom(i * 3 + 1) * 78;
      const theta = seededRandom(i * 3 + 2) * Math.PI * 2;
      const phi = Math.acos(2 * seededRandom(i * 3 + 3) - 1);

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

  const asteroidGeo = useMemo(() => new THREE.DodecahedronGeometry(0.16, 0), []);
  const asteroidMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#475569',
        roughness: 0.72,
        metalness: 0.42,
      }),
    [],
  );

  const asteroidSeeds = useMemo(() => {
    return Array.from({ length: asteroidCount }, (_, i) => ({
      angle: (i / asteroidCount) * Math.PI * 2 + seededRandom(i + 100) * 0.4,
      radius: 19.5 + seededRandom(i + 200) * 5.2,
      yOffset: (seededRandom(i + 300) - 0.5) * 3.2,
      scale: 0.5 + seededRandom(i + 400) * 1.1,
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
      skyUniforms.uTime.value += delta;
      if (starsRef.current) {
        starsRef.current.rotation.y += delta * 0.006;
      }
      if (dustRef.current) {
        dustRef.current.rotation.y -= delta * 0.012;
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
      {/* Procedural Deep Cobalt & Galactic Nebula Sky-Dome */}
      <mesh>
        <sphereGeometry args={[125, 40, 32]} />
        <shaderMaterial
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Distant Colossal Cosmic Horizons (upper & lower monumental spheres) */}
      <mesh position={[0, 36, -54]}>
        <sphereGeometry args={[28, 48, 48]} />
        <shaderMaterial
          vertexShader={giantRimVertexShader}
          fragmentShader={giantRimFragmentShader}
          uniforms={upperGiantUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -40, -52]}>
        <sphereGeometry args={[32, 48, 48]} />
        <shaderMaterial
          vertexShader={giantRimVertexShader}
          fragmentShader={giantRimFragmentShader}
          uniforms={lowerGiantUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Crisp Pinpoint Starfield */}
      <points ref={starsRef} geometry={starGeometry}>
        <pointsMaterial
          map={glowTexture}
          size={0.34}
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
          opacity={0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Instanced Asteroid Belt */}
      <instancedMesh ref={asteroidsRef} args={[asteroidGeo, asteroidMat, asteroidSeeds.length]} />
    </group>
  );
}
