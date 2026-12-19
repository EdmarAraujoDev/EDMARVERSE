import { memo, useEffect, useMemo, useRef } from 'react';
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

    float coreGlow = exp(-r * 4.6);
    float midGlow = exp(-r * 2.6) * (0.35 + rayPattern * 0.85);
    float outerEdgeMask = smoothstep(1.0, 0.22, r);
    float anamorphic = exp(-abs(p.y) * 18.0) * exp(-abs(p.x) * 2.8) * 0.42;

    vec3 whiteCore = vec3(1.0, 0.96, 0.86);
    vec3 goldenRay = vec3(1.0, 0.68, 0.22);
    vec3 cosmicHint = vec3(0.45, 0.78, 1.0);

    vec3 color = mix(goldenRay, whiteCore, clamp(coreGlow * 1.4, 0.0, 1.0));
    color = mix(color, cosmicHint, smoothstep(0.28, 0.78, r) * 0.32);

    float intensity = (coreGlow * 0.75 + midGlow * 0.72 + anamorphic) * outerEdgeMask;
    gl_FragColor = vec4(color, clamp(intensity, 0.0, 0.92));
  }
`;

export const Sun = memo(function Sun({
  asset,
  radius,
  isAnimating,
  isMobile,
  isSelected,
  onSelectSun,
  onHoverChange,
}: SunProps) {
  const coreRef = useRef<THREE.Mesh>(null);
  const flaresGroupRef = useRef<THREE.Group>(null);
  const raysPlaneRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const { camera } = useThree();

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const coronaTexture = useMemo(() => getSunCoronaTexture(), []);
  const hitboxGeometry = useMemo(() => new THREE.SphereGeometry(1.08, 14, 14), []);
  const godRaysUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const emberData = useMemo(() => {
    const count = isMobile ? 42 : 88;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(2 * ((i * 0.6180339) % 1) - 1);
      const theta = i * 2.39996;
      const r = 1.12 + ((i * 19) % 14) * 0.055;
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

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (raysPlaneRef.current) {
      raysPlaneRef.current.quaternion.copy(camera.quaternion);
    }
    if (!isAnimating) return;

    godRaysUniforms.uTime.value += delta;

    if (coreRef.current) coreRef.current.rotation.y += delta * 0.065;
    if (flaresGroupRef.current) {
      flaresGroupRef.current.rotation.y -= delta * 0.1;
      flaresGroupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.35) * 0.18;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= delta * 0.07;
    }
  });

  const sunScale = (isMobile ? 0.86 : 1) * radius * (isSelected ? 1.04 : 1);

  return (
    <group scale={sunScale}>
      <pointLight color="#ffd89b" intensity={14.5} distance={140} decay={0.85} />

      {/* Volumetric Radial God-Rays Billboard */}
      <mesh ref={raysPlaneRef} renderOrder={-1}>
        <planeGeometry args={[8.5, 8.5]} />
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
          onHoverChange?.(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHoverChange?.(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* 3D Solar Prominence & Plasma Eruption Loops */}
      <group ref={flaresGroupRef}>
        <mesh position={[0.92, 0.22, 0]} rotation={[0.4, 0.2, -0.6]}>
          <torusGeometry args={[0.26, 0.015, 8, 28, Math.PI * 1.15]} />
          <meshBasicMaterial
            color="#fb923c"
            transparent
            opacity={0.76}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[-0.88, -0.26, 0.22]} rotation={[-0.5, 0.7, 2.2]}>
          <torusGeometry args={[0.22, 0.013, 8, 28, Math.PI * 1.1]} />
          <meshBasicMaterial
            color="#fbbf24"
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0.16, 0.9, -0.24]} rotation={[0.9, -0.3, 0.8]}>
          <torusGeometry args={[0.19, 0.012, 8, 24, Math.PI * 1.05]} />
          <meshBasicMaterial
            color="#f97316"
            transparent
            opacity={0.68}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Single Consolidated Multi-Band Corona Halo */}
      <sprite scale={[7.2, 7.2, 1]}>
        <spriteMaterial
          map={coronaTexture}
          transparent
          opacity={isSelected ? 0.95 : 0.82}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Bursting Solar Eruption Particles */}
      <points ref={particlesRef} geometry={emberData}>
        <pointsMaterial
          map={glowTexture}
          color="#fde68a"
          size={0.14}
          transparent
          opacity={0.84}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
});
