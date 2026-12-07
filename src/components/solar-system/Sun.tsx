import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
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
    color += vec3(1.0, 0.62, 0.18) * fresnel * 0.95;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const godRaysVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const godRaysFragmentShader = `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Organic asymmetric radial light shafts
    float raysA = pow(0.5 + 0.5 * sin(angle * 6.0 + uTime * 0.22 + sin(angle * 2.0) * 1.3), 2.6);
    float raysB = pow(0.5 + 0.5 * cos(angle * 11.0 - uTime * 0.30 + cos(angle * 4.0) * 1.1), 4.2);
    float raysFine = pow(0.5 + 0.5 * sin(angle * 19.0 + uTime * 0.16), 5.5);

    float rayPattern = raysA * 0.48 + raysB * 0.36 + raysFine * 0.22;

    // Smooth radial attenuation (zero hard edges)
    float coreGlow = exp(-r * 4.6);
    float midGlow = exp(-r * 2.5) * (0.35 + rayPattern * 0.85);
    float outerEdgeMask = smoothstep(1.0, 0.22, r);

    // Delicate anamorphic horizontal solar flare
    float anamorphic = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.8) * 0.42;

    vec3 whiteCore = vec3(1.0, 0.96, 0.86);
    vec3 goldenRay = vec3(1.0, 0.68, 0.22);
    vec3 cosmicHint = vec3(0.45, 0.78, 1.0);

    vec3 color = mix(goldenRay, whiteCore, clamp(coreGlow * 1.4, 0.0, 1.0));
    color = mix(color, cosmicHint, smoothstep(0.28, 0.78, r) * 0.32);

    float intensity = (coreGlow * 0.78 + midGlow * 0.72 + anamorphic) * outerEdgeMask;
    gl_FragColor = vec4(color, clamp(intensity, 0.0, 0.92));
  }
`;

export function Sun({ locale, isAnimating, isOverview, isMobile, onSelectSun }: SunProps) {
  const coreRef = useRef<THREE.Mesh>(null);
  const flaresGroupRef = useRef<THREE.Group>(null);
  const raysPlaneRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const { camera } = useThree();

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);

  const plasmaUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const godRaysUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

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
    if (raysPlaneRef.current) {
      raysPlaneRef.current.quaternion.copy(camera.quaternion);
    }
    if (!isAnimating) return;

    plasmaUniforms.uTime.value += delta;
    godRaysUniforms.uTime.value += delta;

    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.085;
    }
    if (flaresGroupRef.current) {
      flaresGroupRef.current.rotation.y -= delta * 0.11;
      flaresGroupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.35) * 0.18;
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
      <pointLight color="#ffd089" intensity={8.2} distance={105} decay={1.05} />
      <pointLight color="#ff8c2a" intensity={3.8} distance={54} decay={1.25} />

      {/* Volumetric Radial God-Rays & Anamorphic Starburst Billboard */}
      <mesh ref={raysPlaneRef} renderOrder={-1}>
        <planeGeometry args={[28, 28]} />
        <shaderMaterial
          vertexShader={godRaysVertexShader}
          fragmentShader={godRaysFragmentShader}
          uniforms={godRaysUniforms}
          transparent
          depthWrite={false}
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
        <sphereGeometry args={[2.42, 64, 64]} />
        <shaderMaterial
          vertexShader={plasmaVertexShader}
          fragmentShader={plasmaFragmentShader}
          uniforms={plasmaUniforms}
        />
      </mesh>

      {/* 3D Solar Prominence & Plasma Eruption Loops */}
      <group ref={flaresGroupRef}>
        <mesh position={[2.22, 0.52, 0]} rotation={[0.4, 0.2, -0.6]}>
          <torusGeometry args={[0.62, 0.034, 12, 48, Math.PI * 1.15]} />
          <meshBasicMaterial
            color="#fb923c"
            transparent
            opacity={0.76}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[-2.12, -0.62, 0.55]} rotation={[-0.5, 0.7, 2.2]}>
          <torusGeometry args={[0.52, 0.03, 12, 48, Math.PI * 1.1]} />
          <meshBasicMaterial
            color="#fbbf24"
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0.4, 2.18, -0.6]} rotation={[0.9, -0.3, 0.8]}>
          <torusGeometry args={[0.46, 0.026, 12, 40, Math.PI * 1.05]} />
          <meshBasicMaterial
            color="#f97316"
            transparent
            opacity={0.68}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Multi-Layered Volumetric Bloom & Corona Halos */}
      <sprite scale={[7.2, 7.2, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#fef08a"
          transparent
          opacity={0.44}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[11.2, 11.2, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#f97316"
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[17.5, 17.5, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#6366f1"
          transparent
          opacity={0.16}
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
