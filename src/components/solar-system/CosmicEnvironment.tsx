import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface CosmicEnvironmentProps {
  starCount: number;
  asteroidCount: number;
  isAnimating: boolean;
  isMobile?: boolean;
  isLightQuality?: boolean;
}

const COSMIC_BACKGROUND_URL = '/assets/cosmic-background.jpg';
const _nearSunBg = new THREE.Color('#040c1f');
const _deepSpaceBg = new THREE.Color('#010206');
const _mobileNearSunBg = new THREE.Color('#050c1f');
const _mobileDeepSpaceBg = new THREE.Color('#030712');
const BG_MIN_DIST = 7;
const BG_MAX_DIST = 46;

const TWINKLE_STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aSize;
  attribute vec3 color;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = color;
    vTwinkle = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * aSpeed + aPhase));
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio, 1.2, 2.8 * uPixelRatio);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const TWINKLE_STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;
    float radial = smoothstep(0.5, 0.06, dist);
    gl_FragColor = vec4(vColor, radial * vTwinkle);
  }
`;

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function buildTwinklingStarGeometry(count: number, minR: number, maxR: number, seedOffset: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);

  // Subtle pure white, ice blue, and crisp pale cyan palette
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#7dd3fc'),
  ];

  for (let i = 0; i < count; i += 1) {
    const r = minR + seededRandom(i * 5 + 1 + seedOffset) * (maxR - minR);
    const theta = seededRandom(i * 5 + 2 + seedOffset) * Math.PI * 2;
    const phi = Math.acos(2 * seededRandom(i * 5 + 3 + seedOffset) - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.84;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = palette[i % palette.length] ?? palette[0]!;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    phases[i] = seededRandom(i * 5 + 4 + seedOffset) * Math.PI * 2;
    speeds[i] = 0.85 + seededRandom(i * 5 + 5 + seedOffset) * 2.25;
    sizes[i] = 1.2 + seededRandom(i * 7 + 6 + seedOffset) * 1.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  return geometry;
}

export const CosmicEnvironment = memo(function CosmicEnvironment({
  starCount,
  asteroidCount,
  isAnimating,
  isMobile = false,
  isLightQuality = false,
}: CosmicEnvironmentProps) {
  const { gl, scene, camera } = useThree();
  const skyMeshRef = useRef<THREE.Mesh>(null);
  const skyMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const farStarsRef = useRef<THREE.Points>(null);
  const asteroidsRef = useRef<THREE.InstancedMesh>(null);
  const [skyTexture, setSkyTexture] = useState<THREE.Texture | null>(null);

  // Initialize scene.background once as a reusable THREE.Color instance
  useEffect(() => {
    scene.background = new THREE.Color(isMobile ? '#030712' : '#040c1f');
  }, [isMobile, scene]);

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
        texture.anisotropy = 2;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        loadedTex = texture;
        setSkyTexture(texture);
      },
      undefined,
      () => {
        // Fallback preserves deep #071633 skybox color silently
      },
    );

    return () => {
      active = false;
      loadedTex?.dispose();
    };
  }, []);

  // Lock static skybox transform matrix once mounted (zero per-frame matrix updates)
  useEffect(() => {
    if (skyMeshRef.current) {
      skyMeshRef.current.updateMatrix();
      skyMeshRef.current.matrixAutoUpdate = false;
    }
  }, []);

  const skyGeo = useMemo(
    () => new THREE.SphereGeometry(128, isMobile ? 16 : 24, isMobile ? 12 : 18),
    [isMobile],
  );
  const starGeo = useMemo(() => buildTwinklingStarGeometry(starCount, 46, 114, 11), [starCount]);

  const starUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    }),
    [],
  );

  const starShaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: starUniforms,
        vertexShader: TWINKLE_STAR_VERTEX_SHADER,
        fragmentShader: TWINKLE_STAR_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [starUniforms],
  );

  // Dynamically halve active twinkling stars when Light Quality mode is selected (zero allocation)
  useEffect(() => {
    const drawCount = isLightQuality ? Math.max(1, Math.floor(starCount / 2)) : starCount;
    starGeo.setDrawRange(0, drawCount);
  }, [isLightQuality, starCount, starGeo]);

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
      skyGeo.dispose();
      starGeo.dispose();
      starShaderMat.dispose();
      asteroidGeo.dispose();
      asteroidMat.dispose();
    };
  }, [skyGeo, starGeo, starShaderMat, asteroidGeo, asteroidMat]);

  useFrame((state, rawDelta) => {
    starUniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);

    // Zero-GC dynamic background & fog darkening based on distance from the Sun (origin)
    const distFromSun = camera.position.length();
    const spaceDepthT = THREE.MathUtils.clamp(
      (distFromSun - BG_MIN_DIST) / (BG_MAX_DIST - BG_MIN_DIST),
      0,
      1,
    );
    if (scene.background instanceof THREE.Color) {
      scene.background.lerpColors(
        isMobile ? _mobileNearSunBg : _nearSunBg,
        isMobile ? _mobileDeepSpaceBg : _deepSpaceBg,
        spaceDepthT,
      );
      if (scene.fog) {
        scene.fog.color.copy(scene.background);
      }
    }
    if (skyMatRef.current) {
      const baseOpacity = isMobile ? 0.34 : 0.36;
      const depthFade = isMobile ? 0.72 : 0.85;
      skyMatRef.current.opacity = skyTexture ? baseOpacity * (1 - spaceDepthT * depthFade) : 0;
    }

    if (!isAnimating) return;
    const delta = Math.min(rawDelta, 0.05);

    if (!isLightQuality) {
      starUniforms.uTime.value = state.clock.elapsedTime;
    }
    if (farStarsRef.current) farStarsRef.current.rotation.y += delta * 0.0025;
    if (asteroidsRef.current) asteroidsRef.current.rotation.y += delta * 0.015;
  });

  return (
    <group>
      {/* Darker Deep Spatial Blue Skybox Dome blended over dynamic background */}
      <mesh
        ref={skyMeshRef}
        geometry={skyGeo}
        rotation={[0.08, -0.45, 0]}
        frustumCulled={false}
      >
        <meshBasicMaterial
          ref={skyMatRef}
          map={skyTexture ?? undefined}
          color={isMobile ? '#244685' : '#2b4f94'}
          transparent
          opacity={skyTexture ? (isMobile ? 0.34 : 0.36) : 0}
          fog={false}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Single-Draw-Call GPU Twinkling Micro-Starfield (zero per-frame CPU array updates) */}
      <points ref={farStarsRef} geometry={starGeo} material={starShaderMat} frustumCulled={false} />

      {/* Single-Draw-Call Instanced Asteroid Belt (skipped safely when count is 0) */}
      {asteroidSeeds.length > 0 && (
        <instancedMesh ref={asteroidsRef} args={[asteroidGeo, asteroidMat, asteroidSeeds.length]} />
      )}
    </group>
  );
});
