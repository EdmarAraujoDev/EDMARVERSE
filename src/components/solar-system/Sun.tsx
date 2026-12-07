import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '../../lib/textures';
import type { Locale } from '../../types/portfolio';
import { uiStrings } from '../../data/i18n';

interface SunProps {
  locale: Locale;
  isAnimating: boolean;
  isOverview: boolean;
  isMobile: boolean;
  onSelectSun: () => void;
}

const sunVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const sunFragmentShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.08;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv * vec2(7.0, 4.0);
    float n1 = fbm(uv + vec2(uTime * 0.14, -uTime * 0.09));
    float n2 = fbm(uv * 1.9 - vec2(uTime * 0.21, uTime * 0.13) + n1 * 1.4);
    float plasma = clamp(n1 * 0.55 + n2 * 0.65, 0.0, 1.0);

    vec3 deepOrange = vec3(0.76, 0.19, 0.03);
    vec3 solarOrange = vec3(0.98, 0.45, 0.09);
    vec3 solarGold = vec3(1.0, 0.78, 0.22);
    vec3 hotCore = vec3(1.0, 0.96, 0.82);

    vec3 color = mix(deepOrange, solarOrange, smoothstep(0.15, 0.5, plasma));
    color = mix(color, solarGold, smoothstep(0.45, 0.78, plasma));
    color = mix(color, hotCore, smoothstep(0.76, 0.98, plasma));

    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0), 2.4);
    color += vec3(1.0, 0.52, 0.12) * fresnel * 0.95;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function Sun({ locale, isAnimating, isOverview, isMobile, onSelectSun }: SunProps) {
  const sunMeshRef = useRef<THREE.Mesh>(null);
  const flareRingRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    [],
  );

  const emberData = useMemo(() => {
    const count = isMobile ? 45 : 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(2 * ((i * 0.6180339) % 1) - 1);
      const theta = i * 2.39996;
      const r = 2.85 + ((i * 17) % 10) * 0.11;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, [isMobile]);

  useEffect(() => {
    return () => {
      emberData.dispose();
    };
  }, [emberData]);

  useFrame((_, delta) => {
    if (!isAnimating) return;
    uniforms.uTime.value += delta;
    if (sunMeshRef.current) {
      sunMeshRef.current.rotation.y += delta * 0.09;
    }
    if (flareRingRef.current) {
      flareRingRef.current.rotation.z += delta * 0.12;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.07;
    }
  });

  const sunScale = isMobile ? 0.85 : 1;

  return (
    <group scale={sunScale}>
      {/* Dynamic Solar Illumination */}
      <pointLight color="#ffb347" intensity={3.8} distance={72} decay={1.25} />
      <pointLight color="#ff7a18" intensity={1.6} distance={36} decay={1.5} />

      {/* Core Plasma Sphere */}
      <mesh
        ref={sunMeshRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSun();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[2.55, 48, 48]} />
        <shaderMaterial
          vertexShader={sunVertexShader}
          fragmentShader={sunFragmentShader}
          uniforms={uniforms}
        />
      </mesh>

      {/* Luminous Corona Sprites */}
      <sprite scale={[8.4, 8.4, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#fb923c"
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[12.5, 12.5, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#f97316"
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Subtle Solar Flare Halo */}
      <mesh ref={flareRingRef} rotation={[Math.PI / 2.25, 0.15, 0]}>
        <ringGeometry args={[2.75, 3.35, 64]} />
        <meshBasicMaterial
          color="#fbbf24"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Orbiting Solar Embers */}
      <points ref={particlesRef} geometry={emberData}>
        <pointsMaterial
          map={glowTexture}
          color="#fde68a"
          size={0.22}
          transparent
          opacity={0.75}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Central Sun Identity Badge */}
      {isOverview && (
        <Html
          center
          position={[0, 0, 0]}
          distanceFactor={isMobile ? 22 : 19}
          zIndexRange={[5, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="select-none text-center whitespace-nowrap px-4 py-2 rounded-2xl bg-slate-950/35 backdrop-blur-[2px] border border-amber-300/20 shadow-[0_0_30px_rgba(249,115,22,0.35)]">
            <div className="font-display text-xl sm:text-2xl font-bold tracking-[0.22em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              EDMAR ARAÚJO
            </div>
            <div className="mt-0.5 text-[10px] sm:text-[11px] font-medium tracking-[0.2em] text-amber-200/95 uppercase drop-shadow">
              BUILDING. LEARNING. EVOLVING.
            </div>
            <div className="mt-0.5 text-[9px] tracking-[0.12em] text-sky-200/80 hidden sm:block">
              {uiStrings[locale].sunRole}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
