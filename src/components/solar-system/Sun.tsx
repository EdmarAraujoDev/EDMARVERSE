import { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getCoreNebulaTexture, getSoftGlowTexture } from '../../lib/textures';
import { uiStrings } from '../../data/i18n';
import type { Locale } from '../../types/portfolio';

interface SunProps {
  locale: Locale;
  isAnimating: boolean;
  isOverview: boolean;
  isMobile: boolean;
  onSelectSun: () => void;
}

const coreShellVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const coreShellFragmentShader = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float ndotv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 3.6);
    float outerEdge = smoothstep(0.62, 0.98, 1.0 - ndotv);

    vec3 cyanRim = vec3(0.45, 0.88, 1.0);
    vec3 warmGold = vec3(1.0, 0.72, 0.3);
    float pulse = 0.88 + 0.12 * sin(uTime * 1.8 + vUv.y * 6.0);

    vec3 color = mix(cyanRim, vec3(0.95, 0.99, 1.0), outerEdge) * pulse;
    color += warmGold * pow(rim, 6.0) * 0.45;

    float alpha = clamp(rim * 1.15 + outerEdge * 0.55, 0.0, 0.95);
    gl_FragColor = vec4(color, alpha);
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
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    float ndotv = abs(dot(normalize(vNormal), normalize(vViewPos)));
    float centerGlow = pow(ndotv, 1.8);
    float streak = 0.72 + 0.28 * sin(vUv.x * 38.0 + uTime * 1.4) * cos(vUv.y * 12.0 - uTime * 2.2);
    float verticalFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.08, vUv.y);

    vec3 coreWhite = vec3(0.92, 0.98, 1.0);
    vec3 electricCyan = vec3(0.28, 0.74, 1.0);
    vec3 color = mix(electricCyan, coreWhite, pow(ndotv, 3.0));

    float alpha = centerGlow * streak * verticalFade * uOpacity;
    gl_FragColor = vec4(color, alpha);
  }
`;

export function Sun({ locale, isAnimating, isOverview, isMobile, onSelectSun }: SunProps) {
  const innerCoreRef = useRef<THREE.Mesh>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const coreNebulaTexture = useMemo(() => getCoreNebulaTexture(), []);

  const shellUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const beamUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.62 },
    }),
    [],
  );
  const innerBeamUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.9 },
    }),
    [],
  );

  const emberData = useMemo(() => {
    const count = isMobile ? 50 : 100;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(2 * ((i * 0.6180339) % 1) - 1);
      const theta = i * 2.39996;
      const r = 2.95 + ((i * 17) % 10) * 0.12;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.72;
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
    shellUniforms.uTime.value += delta;
    beamUniforms.uTime.value += delta;
    innerBeamUniforms.uTime.value += delta;

    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y += delta * 0.08;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.1;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.06;
    }
  });

  const sunScale = isMobile ? 0.84 : 1;

  return (
    <group scale={sunScale}>
      {/* Central Radiance Lights */}
      <pointLight color="#7dd3fc" intensity={4.8} distance={85} decay={1.15} />
      <pointLight color="#fbbf24" intensity={2.2} distance={40} decay={1.4} />

      {/* Vertical Relativistic Light Pillar (Core Axis Beam) */}
      <mesh position={[0, 0, -0.15]}>
        <cylinderGeometry args={[0.92, 0.92, 68, 28, 1, true]} />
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
      <mesh position={[0, 0, -0.15]}>
        <cylinderGeometry args={[0.28, 0.28, 68, 20, 1, true]} />
        <shaderMaterial
          vertexShader={beamVertexShader}
          fragmentShader={beamFragmentShader}
          uniforms={innerBeamUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Inner Galactic Nebula + Solar Core Sphere */}
      <mesh
        ref={innerCoreRef}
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
        <sphereGeometry args={[2.32, 48, 48]} />
        <meshBasicMaterial map={coreNebulaTexture} />
      </mesh>

      {/* Outer Luminous Fresnel Containment Shell */}
      <mesh>
        <sphereGeometry args={[2.62, 64, 64]} />
        <shaderMaterial
          vertexShader={coreShellVertexShader}
          fragmentShader={coreShellFragmentShader}
          uniforms={shellUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Crisp Outer Concentric Halo Ring */}
      <mesh ref={outerRingRef}>
        <torusGeometry args={[2.82, 0.022, 16, 128]} />
        <meshBasicMaterial
          color="#bae6fd"
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Volumetric Core Glow Sprites */}
      <sprite scale={[9.2, 9.2, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#38bdf8"
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite scale={[5.6, 5.6, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#f472b6"
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Orbiting Luminous Core Particles */}
      <points ref={particlesRef} geometry={emberData}>
        <pointsMaterial
          map={glowTexture}
          color="#e0f2fe"
          size={0.18}
          transparent
          opacity={0.82}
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
          <div className="select-none text-center whitespace-nowrap px-4 py-2 rounded-2xl bg-slate-950/65 backdrop-blur-sm border border-sky-300/35 shadow-[0_0_32px_rgba(56,189,248,0.4)]">
            <div className="font-display text-xl sm:text-2xl font-bold tracking-[0.22em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              EDMAR ARAÚJO
            </div>
            <div className="mt-0.5 text-[10px] sm:text-[11px] font-medium tracking-[0.2em] text-sky-200 uppercase drop-shadow">
              BUILDING. LEARNING. EVOLVING.
            </div>
            <div className="mt-0.5 text-[9px] tracking-[0.12em] text-amber-200/85 hidden sm:block">
              {uiStrings[locale].sunRole}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
