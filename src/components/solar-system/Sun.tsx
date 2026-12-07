import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSoftGlowTexture } from '../../lib/textures';
import { uiStrings } from '../../data/i18n';
import type { Locale } from '../../types/portfolio';

interface SunProps {
  locale: Locale;
  isAnimating: boolean;
  isOverview: boolean;
  isMobile: boolean;
  onSelectSun: () => void;
}

const plasmaVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const plasmaFragmentShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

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
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.08;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv * vec2(8.0, 4.5);
    float n1 = fbm(uv + vec2(uTime * 0.14, -uTime * 0.08));
    float n2 = fbm(uv * 2.1 - vec2(uTime * 0.22, uTime * 0.12) + n1 * 1.45);
    float burst = pow(clamp(n1 * 0.45 + n2 * 0.72, 0.0, 1.0), 1.35);

    vec3 deepEmber = vec3(0.58, 0.12, 0.02);
    vec3 solarOrange = vec3(0.98, 0.44, 0.07);
    vec3 solarGold = vec3(1.0, 0.80, 0.24);
    vec3 whiteHot = vec3(1.0, 0.97, 0.86);

    vec3 color = mix(deepEmber, solarOrange, smoothstep(0.14, 0.48, burst));
    color = mix(color, solarGold, smoothstep(0.45, 0.76, burst));
    color = mix(color, whiteHot, smoothstep(0.76, 0.96, burst));

    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.5);
    // Subtle fiery corona + crisp cosmic rim highlight
    color += vec3(1.0, 0.58, 0.16) * fresnel * 0.85;
    color += vec3(0.35, 0.78, 1.0) * pow(fresnel, 3.2) * 0.35;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const beamVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const beamFragmentShader = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    float ndotv = abs(dot(normalize(vNormal), normalize(vViewPos)));
    float centerGlow = pow(ndotv, 2.0);
    float streak = 0.74 + 0.26 * sin(vUv.x * 36.0 + uTime * 1.4) * cos(vUv.y * 10.0 - uTime * 2.0);
    float verticalFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.12, vUv.y);

    vec3 color = mix(uColor, vec3(1.0, 0.96, 0.88), pow(ndotv, 3.2));
    float alpha = centerGlow * streak * verticalFade * uOpacity;
    gl_FragColor = vec4(color, alpha);
  }
`;

export function Sun({ locale, isAnimating, isOverview, isMobile, onSelectSun }: SunProps) {
  const coreRef = useRef<THREE.Mesh>(null);
  const flaresGroupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);

  const plasmaUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const beamUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.38 },
      uColor: { value: new THREE.Color('#38bdf8') },
    }),
    [],
  );
  const goldRayUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.24 },
      uColor: { value: new THREE.Color('#fbbf24') },
    }),
    [],
  );

  // Orbiting solar eruption sparks & flares
  const emberData = useMemo(() => {
    const count = isMobile ? 65 : 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(2 * ((i * 0.6180339) % 1) - 1);
      const theta = i * 2.39996;
      const r = 2.65 + ((i * 19) % 14) * 0.14;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.85;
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

  useFrame((state, delta) => {
    if (!isAnimating) return;
    plasmaUniforms.uTime.value += delta;
    beamUniforms.uTime.value += delta;
    goldRayUniforms.uTime.value += delta;

    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.085;
    }
    if (flaresGroupRef.current) {
      flaresGroupRef.current.rotation.y -= delta * 0.11;
      flaresGroupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.35) * 0.18;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.09;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.075;
      particlesRef.current.rotation.x += delta * 0.025;
    }
  });

  const sunScale = isMobile ? 0.84 : 1;

  return (
    <group scale={sunScale}>
      {/* Intense Solar Radiance & Dynamic Planetary Illumination */}
      <pointLight color="#ffb454" intensity={6.8} distance={95} decay={1.08} />
      <pointLight color="#ff7a18" intensity={3.2} distance={48} decay={1.3} />
      <pointLight color="#7dd3fc" intensity={2.2} distance={75} decay={1.2} />

      {/* Subtle Vertical Cosmic Axis & Diagonal Solar Rays */}
      <mesh position={[0, 0, -0.15]}>
        <cylinderGeometry args={[0.72, 0.72, 66, 24, 1, true]} />
        <shaderMaterial
          vertexShader={beamVertexShader}
          fragmentShader={beamFragmentShader}
          uniforms={beamUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[0, 0, -0.15]} rotation={[0, 0, Math.PI / 3]}>
        <cylinderGeometry args={[1.1, 1.1, 34, 20, 1, true]} />
        <shaderMaterial
          vertexShader={beamVertexShader}
          fragmentShader={beamFragmentShader}
          uniforms={goldRayUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[0, 0, -0.15]} rotation={[0, 0, -Math.PI / 3]}>
        <cylinderGeometry args={[1.1, 1.1, 34, 20, 1, true]} />
        <shaderMaterial
          vertexShader={beamVertexShader}
          fragmentShader={beamFragmentShader}
          uniforms={goldRayUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Turbulent Animated Solar Plasma Sphere */}
      <mesh
        ref={coreRef}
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
        <sphereGeometry args={[2.45, 64, 64]} />
        <shaderMaterial
          vertexShader={plasmaVertexShader}
          fragmentShader={plasmaFragmentShader}
          uniforms={plasmaUniforms}
        />
      </mesh>

      {/* 3D Solar Prominence & Plasma Eruption Loops */}
      <group ref={flaresGroupRef}>
        <mesh position={[2.25, 0.55, 0]} rotation={[0.4, 0.2, -0.6]}>
          <torusGeometry args={[0.62, 0.036, 12, 48, Math.PI * 1.15]} />
          <meshBasicMaterial
            color="#fb923c"
            transparent
            opacity={0.78}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[-2.15, -0.65, 0.55]} rotation={[-0.5, 0.7, 2.2]}>
          <torusGeometry args={[0.54, 0.032, 12, 48, Math.PI * 1.1]} />
          <meshBasicMaterial
            color="#fbbf24"
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0.4, 2.22, -0.6]} rotation={[0.9, -0.3, 0.8]}>
          <torusGeometry args={[0.48, 0.028, 12, 40, Math.PI * 1.05]} />
          <meshBasicMaterial
            color="#f97316"
            transparent
            opacity={0.7}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Crisp Outer Containment Corona Ring */}
      <mesh ref={outerRingRef}>
        <torusGeometry args={[2.86, 0.022, 16, 128]} />
        <meshBasicMaterial
          color="#fde68a"
          transparent
          opacity={0.52}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Multi-Layered Volumetric Bloom & Corona Halos */}
      <sprite scale={[6.8, 6.8, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#fef08a"
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[10.4, 10.4, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#f97316"
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[15.5, 15.5, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#7c3aed"
          transparent
          opacity={0.18}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Bursting Solar Eruption Particles */}
      <points ref={particlesRef} geometry={emberData}>
        <pointsMaterial
          map={glowTexture}
          color="#fde68a"
          size={0.22}
          transparent
          opacity={0.86}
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
          <div className="select-none text-center whitespace-nowrap px-4 py-2 rounded-2xl bg-slate-950/60 backdrop-blur-sm border border-amber-300/35 shadow-[0_0_34px_rgba(249,115,22,0.45)]">
            <div className="font-display text-xl sm:text-2xl font-bold tracking-[0.22em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              EDMAR ARAÚJO
            </div>
            <div className="mt-0.5 text-[10px] sm:text-[11px] font-medium tracking-[0.2em] text-amber-200 uppercase drop-shadow">
              BUILDING. LEARNING. EVOLVING.
            </div>
            <div className="mt-0.5 text-[9px] tracking-[0.12em] text-sky-200/90 hidden sm:block">
              {uiStrings[locale].sunRole}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
