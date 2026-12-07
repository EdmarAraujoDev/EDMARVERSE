import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '../../lib/textures';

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
    float swirl = fbm(dir * 2.7 + vec3(drift, -drift * 0.5, drift * 0.7));
    float ribbon = fbm(dir * 4.6 + vec3(swirl * 1.5, -swirl * 0.9, drift));
    float violetDust = fbm(dir * 3.4 + vec3(2.4, swirl, -drift));

    vec3 deepAbyss = vec3(0.006, 0.014, 0.045);
    vec3 royalCobalt = vec3(0.032, 0.11, 0.34);
    vec3 electricCyan = vec3(0.06, 0.28, 0.62);
    vec3 cosmicViolet = vec3(0.24, 0.07, 0.42);
    vec3 nebulaMagenta = vec3(0.42, 0.07, 0.36);

    vec3 col = mix(deepAbyss, royalCobalt, smoothstep(0.24, 0.72, swirl));
    col = mix(col, electricCyan, smoothstep(0.54, 0.88, ribbon) * 0.52);
    col = mix(col, cosmicViolet, smoothstep(0.46, 0.82, violetDust) * 0.38);
    col = mix(col, nebulaMagenta, smoothstep(0.64, 0.92, violetDust * ribbon * 1.45) * 0.45);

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
    // Cylinder UV y=1 at nose (bright), y=0 at tail tip (faded)
    float along = pow(clamp(vUv.y, 0.0, 1.0), 2.2);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), along * 0.65), along * uAlpha);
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

export function CosmicEnvironment({
  starCount,
  dustCount,
  asteroidCount,
  isAnimating,
  prefersReducedMotion = false,
}: CosmicEnvironmentProps) {
  const parallaxGroupRef = useRef<THREE.Group>(null);
  const farStarsRef = useRef<THREE.Points>(null);
  const midStarsRef = useRef<THREE.Points>(null);
  const dustRef = useRef<THREE.Points>(null);
  const asteroidsRef = useRef<THREE.InstancedMesh>(null);
  const { pointer } = useThree();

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
      uRimColor: { value: new THREE.Color('#a855f7') },
      uCoreColor: { value: new THREE.Color('#020614') },
    }),
    [],
  );

  // Two multi-plane star layers for parallax & depth
  const farStarGeo = useMemo(
    () => buildStarLayerGeometry(Math.round(starCount * 0.65), 55, 112, 11),
    [starCount],
  );
  const midStarGeo = useMemo(
    () => buildStarLayerGeometry(Math.round(starCount * 0.35), 28, 54, 97),
    [starCount],
  );

  // Cosmic dust layer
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
  const meteorHeadGeo = useMemo(() => new THREE.SphereGeometry(0.14, 12, 12), []);
  const meteorTailGeo = useMemo(
    () => new THREE.CylinderGeometry(0.11, 0.004, 6.4, 10, 1, true),
    [],
  );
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
      speed: 0.014 + seededRandom(i + 500) * 0.018,
      rotSpeed: 0.25 + seededRandom(i + 600) * 0.5,
    }));
  }, [asteroidCount]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const meteorGroupRefs = useRef<Array<THREE.Group | null>>([]);

  const meteorConfigs = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return Array.from({ length: METEOR_COUNT }, (_, i) => {
      const fromRight = i % 2 === 0;
      const start = new THREE.Vector3(
        fromRight ? 34 + i * 3 : -34 - i * 3,
        12 + ((i * 5) % 9) - 2,
        -22 - (i % 3) * 6,
      );
      const dir = new THREE.Vector3(fromRight ? -1 : 1, -0.38 - (i % 3) * 0.1, 0.08).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
      const colors = ['#7dd3fc', '#e0f2fe', '#c084fc', '#fde68a', '#38bdf8'];
      return {
        start,
        dir,
        quat,
        speed: 18 + (i % 3) * 5.5,
        cycle: 6.5 + i * 2.1,
        offset: i * 1.7,
        travelDist: 78,
        color: colors[i % colors.length] ?? '#7dd3fc',
        trailUniforms: {
          uColor: { value: new THREE.Color(colors[i % colors.length] ?? '#7dd3fc') },
          uAlpha: { value: 0.85 },
        },
      };
    });
  }, []);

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

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-3.5 * delta);

    if (isAnimating) {
      skyUniforms.uTime.value += delta;
      if (farStarsRef.current) farStarsRef.current.rotation.y += delta * 0.005;
      if (midStarsRef.current) midStarsRef.current.rotation.y += delta * 0.01;
      if (dustRef.current) dustRef.current.rotation.y -= delta * 0.014;
    }

    if (parallaxGroupRef.current && !prefersReducedMotion) {
      parallaxGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        parallaxGroupRef.current.rotation.y,
        pointer.x * 0.045,
        damp,
      );
      parallaxGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        parallaxGroupRef.current.rotation.x,
        -pointer.y * 0.03,
        damp,
      );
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

    // Animate deep-space meteors streaking behind the solar system
    for (let i = 0; i < meteorConfigs.length; i += 1) {
      const m = meteorConfigs[i];
      const grp = meteorGroupRefs.current[i];
      if (!m || !grp) continue;
      if (!isAnimating || prefersReducedMotion) {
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

      <group ref={parallaxGroupRef}>
        {/* Distant Colossal Cosmic Horizons */}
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

        {/* Volumetric Colored Nebula Clouds */}
        <sprite position={[-22, 10, -32]} scale={[38, 26, 1]}>
          <spriteMaterial
            map={glowTexture}
            color="#2563eb"
            transparent
            opacity={0.16}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite position={[24, 9, -30]} scale={[36, 24, 1]}>
          <spriteMaterial
            map={glowTexture}
            color="#9333ea"
            transparent
            opacity={0.18}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <sprite position={[10, -11, -28]} scale={[32, 22, 1]}>
          <spriteMaterial
            map={glowTexture}
            color="#ec4899"
            transparent
            opacity={0.12}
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
      </group>

      {/* Instanced Asteroid Belt */}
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
}
