import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { NormalizedBodyAsset } from '../../lib/solarModels';
import { getSoftGlowTexture, getSunCoronaTexture } from '../../lib/textures';

interface SunProps {
  asset?: NormalizedBodyAsset;
  radius: number;
  isAnimating: boolean;
  isMobile: boolean;
  isSelected: boolean;
  showPill: boolean;
  pillLabel: string;
  onSelectSun: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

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

    float sA = 0.5 + 0.5 * sin(angle * 6.0 + uTime * 0.22 + sin(angle * 2.0) * 1.3);
    float sB = 0.5 + 0.5 * cos(angle * 11.0 - uTime * 0.30);
    float rayPattern = (sA * sA) * 0.52 + (sB * sB * sB) * 0.44;

    float coreGlow = exp(-r * 4.8);
    float midGlow = exp(-r * 2.8) * (0.28 + rayPattern * 0.65);
    float outerEdgeMask = smoothstep(1.0, 0.24, r);

    vec3 whiteCore = vec3(1.0, 0.96, 0.86);
    vec3 goldenRay = vec3(1.0, 0.64, 0.18);

    vec3 color = mix(goldenRay, whiteCore, clamp(coreGlow * 1.3, 0.0, 1.0));
    float intensity = (coreGlow * 0.62 + midGlow * 0.52) * outerEdgeMask;
    gl_FragColor = vec4(color, clamp(intensity, 0.0, 0.78));
  }
`;

export const Sun = memo(function Sun({
  asset,
  radius,
  isAnimating,
  isMobile,
  isSelected,
  showPill,
  pillLabel,
  onSelectSun,
  onHoverChange,
}: SunProps) {
  const coreRef = useRef<THREE.Mesh>(null);
  const raysPlaneRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const [hovered, setHovered] = useState(false);
  const { camera } = useThree();

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const coronaTexture = useMemo(() => getSunCoronaTexture(), []);
  const hitboxGeometry = useMemo(() => new THREE.SphereGeometry(1.08, 14, 14), []);
  const godRaysUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const emberData = useMemo(() => {
    const count = isMobile ? 32 : 64;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(2 * ((i * 0.6180339) % 1) - 1);
      const theta = i * 2.39996;
      const r = 1.12 + ((i * 19) % 14) * 0.05;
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
      hitboxGeometry.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [emberData, hitboxGeometry]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (raysPlaneRef.current) {
      raysPlaneRef.current.quaternion.copy(camera.quaternion);
    }
    if (!isAnimating) return;

    godRaysUniforms.uTime.value += delta;

    if (coreRef.current) coreRef.current.rotation.y += delta * 0.06;
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.065;
    }
  });

  const sunScale = (isMobile ? 0.86 : 1) * radius * (isSelected || hovered ? 1.03 : 1);

  return (
    <group scale={sunScale}>
      <pointLight color="#ffd89b" intensity={15.0} distance={150} decay={0.82} />

      {/* Subtle Radial Corona Rays Billboard */}
      <mesh ref={raysPlaneRef} renderOrder={-1}>
        <planeGeometry args={[6.8, 6.8]} />
        <shaderMaterial
          vertexShader={godRaysVertexShader}
          fragmentShader={godRaysFragmentShader}
          uniforms={godRaysUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Authentic Normalized GLTF Solar Mesh */}
      {asset && (
        <mesh
          ref={coreRef}
          geometry={asset.geometry}
          material={asset.material}
          raycast={() => null}
        />
      )}

      {/* Lightweight Hitbox Sphere for Crisp Raycasting */}
      <mesh
        geometry={hitboxGeometry}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSun();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHoverChange?.(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          onHoverChange?.(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Soft Multi-Band Corona Halo */}
      <sprite scale={[5.4, 5.4, 1]} raycast={() => null}>
        <spriteMaterial
          map={coronaTexture}
          transparent
          opacity={isSelected || hovered ? 0.88 : 0.72}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Subtle Solar Particles */}
      <points ref={particlesRef} geometry={emberData}>
        <pointsMaterial
          map={glowTexture}
          color="#fde68a"
          size={0.11}
          transparent
          opacity={0.72}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Floating Pill Badge when Active or Hovered */}
      {(showPill || hovered) && (
        <Html position={[1.28, 0, 0]} center zIndexRange={[10, 0]}>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onSelectSun();
            }}
            className="whitespace-nowrap rounded-full px-3.5 py-1 text-[11px] font-semibold tracking-wider text-slate-100 hud-glass-subtle hover:border-amber-300/60 transition-colors"
          >
            {pillLabel}
          </button>
        </Html>
      )}
    </group>
  );
});
