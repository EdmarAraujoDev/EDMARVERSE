import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale, PlanetConfig, PlanetId } from '../../types/portfolio';
import { computeEllipticalOrbitPositionInto } from '../../lib/orbitMath';
import {
  getEarthCloudTexture,
  getPlanetaryRingTexture,
  getPlanetTextureBundle,
  getSoftGlowTexture,
} from '../../lib/textures';

interface PlanetMeshProps {
  planet: PlanetConfig;
  locale: Locale;
  isSelected: boolean;
  isOverview: boolean;
  isAnimating: boolean;
  isMobile: boolean;
  textureScale: 'low' | 'standard';
  orbitScale: number;
  sharedSphereGeometry: THREE.SphereGeometry;
  planetPositionsRef: React.MutableRefObject<Record<PlanetId, THREE.Vector3>>;
  onSelect: (id: PlanetId) => void;
}

const atmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const atmosphereFragmentShader = `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 2.7) * smoothstep(0.0, 0.28, ndotv);
    gl_FragColor = vec4(uColor, rim * uIntensity);
  }
`;

export const PlanetMesh = memo(function PlanetMesh({
  planet,
  locale,
  isSelected,
  isOverview,
  isAnimating,
  isMobile,
  textureScale,
  orbitScale,
  sharedSphereGeometry,
  planetPositionsRef,
  onSelect,
}: PlanetMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const moonsGroupRef = useRef<THREE.Group>(null);
  const ringParticlesRef = useRef<THREE.Points>(null);
  const orbitParticlesRef = useRef<THREE.Points>(null);
  const angleRef = useRef<number>(planet.initialAngle);
  const [hovered, setHovered] = useState(false);

  // Scratch Vector3 reused across frames (zero GC allocations)
  const scratchOrbitPos = useMemo(() => new THREE.Vector3(), []);

  const pbr = useMemo(
    () =>
      getPlanetTextureBundle(
        planet.textureVariant,
        planet.primaryColor,
        planet.secondaryColor,
        textureScale,
      ),
    [planet.textureVariant, planet.primaryColor, planet.secondaryColor, textureScale],
  );

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const earthCloudTexture = useMemo(
    () => (planet.textureVariant === 'terrestrial' ? getEarthCloudTexture(textureScale) : null),
    [planet.textureVariant, textureScale],
  );

  const ringTexture = useMemo(
    () => (planet.hasRings ? getPlanetaryRingTexture(planet.ringColor ?? '#d8b4fe') : null),
    [planet.hasRings, planet.ringColor],
  );

  const normalScale = useMemo(() => new THREE.Vector2(1.2, 1.2), []);

  const orbitEllipseScaleZ = useMemo(
    () => Math.sqrt(Math.max(0.1, 1 - planet.eccentricity * planet.eccentricity)),
    [planet.eccentricity],
  );

  const atmosphereUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(planet.atmosphereColor) },
      uIntensity: { value: 1.05 },
    }),
    [planet.atmosphereColor],
  );

  const radius = planet.radius * (isMobile ? 0.85 : 1);
  const scaledOrbitRadius = planet.orbitRadius * orbitScale;

  const orbitParticleCount = isMobile ? 6 : 12;
  const orbitParticlesGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(orbitParticleCount * 3), 3),
    );
    return geo;
  }, [orbitParticleCount]);

  const localParticlesGeo = useMemo(() => {
    const count = planet.hasRings ? (isMobile ? 32 : 70) : isMobile ? 12 : 26;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + ((i * 7) % 11) * 0.1;
      const dist = planet.hasRings
        ? radius * (1.36 + ((i * 13) % 10) * 0.082)
        : radius * (1.42 + ((i * 17) % 10) * 0.065);
      positions[i * 3] = Math.cos(a) * dist;
      positions[i * 3 + 1] = (((i * 23) % 10) - 4.5) * (planet.hasRings ? 0.022 : 0.06);
      positions[i * 3 + 2] = Math.sin(a) * dist;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [planet.hasRings, isMobile, radius]);

  const moons = useMemo(() => {
    const count = planet.moonCount ?? 1;
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      distance: radius * (1.65 + idx * 0.52),
      size: radius * (0.14 - idx * 0.025),
      tilt: idx === 0 ? 0.25 : -0.32,
      phase: idx * 2.4,
    }));
  }, [planet.moonCount, radius]);

  // Initialize planet & orbit particle positions once on mount/scale change
  useEffect(() => {
    const target = planetPositionsRef.current[planet.id];
    computeEllipticalOrbitPositionInto(
      target,
      planet.orbitRadius,
      planet.eccentricity,
      angleRef.current,
      planet.orbitInclination,
      orbitScale,
    );
    if (groupRef.current) {
      groupRef.current.position.copy(target);
    }

    const posAttr = orbitParticlesGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < orbitParticleCount; i += 1) {
      const a = (i / orbitParticleCount) * Math.PI * 2;
      computeEllipticalOrbitPositionInto(
        scratchOrbitPos,
        planet.orbitRadius,
        planet.eccentricity,
        a,
        planet.orbitInclination,
        orbitScale,
      );
      posAttr.setXYZ(i, scratchOrbitPos.x, scratchOrbitPos.y, scratchOrbitPos.z);
    }
    posAttr.needsUpdate = true;
  }, [
    planet.id,
    planet.orbitRadius,
    planet.eccentricity,
    planet.orbitInclination,
    orbitScale,
    orbitParticleCount,
    orbitParticlesGeo,
    planetPositionsRef,
    scratchOrbitPos,
  ]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
      orbitParticlesGeo.dispose();
      localParticlesGeo.dispose();
    };
  }, [orbitParticlesGeo, localParticlesGeo]);

  useFrame((state, delta) => {
    const damp = 1 - Math.exp(-8 * delta);

    if (groupRef.current) {
      const targetScale = hovered || isSelected ? 1.13 : 1.0;
      if (Math.abs(groupRef.current.scale.x - targetScale) > 0.001) {
        const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, damp);
        groupRef.current.scale.setScalar(nextScale);
      }
    }

    const targetRim = isSelected ? 1.55 : hovered ? 1.38 : 1.04;
    if (Math.abs(atmosphereUniforms.uIntensity.value - targetRim) > 0.005) {
      atmosphereUniforms.uIntensity.value = THREE.MathUtils.lerp(
        atmosphereUniforms.uIntensity.value,
        targetRim,
        damp,
      );
    }

    if (!isAnimating) return;

    const t = state.clock.elapsedTime;
    if (!isSelected && !hovered) {
      angleRef.current += delta * planet.orbitSpeed;
      const target = planetPositionsRef.current[planet.id];
      computeEllipticalOrbitPositionInto(
        target,
        planet.orbitRadius,
        planet.eccentricity,
        angleRef.current,
        planet.orbitInclination,
        orbitScale,
      );
      if (groupRef.current) {
        groupRef.current.position.copy(target);
      }
    }

    if (meshRef.current) {
      meshRef.current.rotation.y += delta * planet.rotationSpeed;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * (planet.rotationSpeed * 1.28);
    }
    if (moonsGroupRef.current) {
      moonsGroupRef.current.rotation.y += delta * (planet.rotationSpeed * 2.2);
    }
    if (ringParticlesRef.current) {
      ringParticlesRef.current.rotation.y -= delta * 0.28;
    }

    if (orbitParticlesRef.current) {
      const posAttr = orbitParticlesGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < orbitParticleCount; i += 1) {
        const a = (i / orbitParticleCount) * Math.PI * 2 + t * (planet.orbitSpeed * 1.45);
        computeEllipticalOrbitPositionInto(
          scratchOrbitPos,
          planet.orbitRadius,
          planet.eccentricity,
          a,
          planet.orbitInclination,
          orbitScale,
        );
        posAttr.setXYZ(i, scratchOrbitPos.x, scratchOrbitPos.y, scratchOrbitPos.z);
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 3D Sculpted Metallic & Luminous Orbital Band */}
      <mesh
        rotation={[Math.PI / 2 - planet.orbitInclination, 0, 0]}
        scale={[1, orbitEllipseScaleZ, 0.35]}
      >
        <torusGeometry
          args={[scaledOrbitRadius, isSelected ? 0.048 : hovered ? 0.04 : 0.026, 10, 112]}
        />
        <meshStandardMaterial
          color={isSelected || hovered ? planet.atmosphereColor : '#38bdf8'}
          emissive={isSelected || hovered ? planet.atmosphereColor : '#1d4ed8'}
          emissiveIntensity={isSelected ? 0.95 : hovered ? 0.68 : 0.34}
          metalness={0.86}
          roughness={0.18}
          transparent
          opacity={isSelected ? 0.94 : hovered ? 0.85 : 0.64}
        />
      </mesh>

      {/* Luminous Orbit Stream Particles */}
      <points ref={orbitParticlesRef} geometry={orbitParticlesGeo}>
        <pointsMaterial
          map={glowTexture}
          color={planet.atmosphereColor}
          size={isMobile ? 0.16 : 0.22}
          transparent
          opacity={hovered || isSelected ? 0.95 : 0.68}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Orbiting Planet Assembly */}
      <group ref={groupRef}>
        <mesh
          ref={meshRef}
          geometry={sharedSphereGeometry}
          scale={radius}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(planet.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          <meshStandardMaterial
            map={pbr.map}
            normalMap={pbr.normalMap}
            normalScale={normalScale}
            roughnessMap={pbr.roughnessMap}
            roughness={0.92}
            metalness={0.08}
            emissive={planet.textureVariant === 'terrestrial' ? '#fde68a' : planet.primaryColor}
            emissiveMap={pbr.emissiveMap}
            emissiveIntensity={isSelected ? 0.42 : hovered ? 0.35 : 0.22}
          />
        </mesh>

        {/* Rotating Translucent Cloud Layer for Earth-like Terrestrial Planet */}
        {earthCloudTexture && (
          <mesh ref={cloudsRef} geometry={sharedSphereGeometry} scale={radius * 1.016}>
            <meshStandardMaterial
              map={earthCloudTexture}
              transparent
              opacity={0.78}
              roughness={0.9}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Soft Feathered Atmospheric Fresnel Rim */}
        <mesh geometry={sharedSphereGeometry} scale={radius * 1.028}>
          <shaderMaterial
            vertexShader={atmosphereVertexShader}
            fragmentShader={atmosphereFragmentShader}
            uniforms={atmosphereUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Subtle Atmospheric Aura Halo */}
        <sprite scale={[radius * 3.1, radius * 3.1, 1]}>
          <spriteMaterial
            map={glowTexture}
            color={planet.atmosphereColor}
            transparent
            opacity={isSelected || hovered ? 0.34 : 0.18}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>

        {/* 3D Planetary Rings + Particle Dust */}
        {planet.hasRings && ringTexture && (
          <group rotation={[0.38, 0.2, 0.24]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[radius * 1.38, radius * 2.18, 56]} />
              <meshBasicMaterial
                map={ringTexture}
                transparent
                opacity={0.82}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <points ref={ringParticlesRef} geometry={localParticlesGeo}>
              <pointsMaterial
                map={glowTexture}
                color={planet.ringColor ?? planet.atmosphereColor}
                size={0.075}
                transparent
                opacity={0.78}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </points>
          </group>
        )}

        {/* Micro-debris for non-ringed planets */}
        {!planet.hasRings && (
          <points ref={ringParticlesRef} geometry={localParticlesGeo}>
            <pointsMaterial
              map={glowTexture}
              color={planet.atmosphereColor}
              size={0.065}
              transparent
              opacity={0.6}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </points>
        )}

        {/* Orbiting Satellites / Moons */}
        <group ref={moonsGroupRef}>
          {moons.map((moon) => (
            <group key={moon.id} rotation={[moon.tilt, moon.phase, 0]}>
              <mesh
                geometry={sharedSphereGeometry}
                position={[moon.distance, 0, 0]}
                scale={moon.size}
              >
                <meshStandardMaterial
                  color="#cbd5e1"
                  roughness={0.74}
                  metalness={0.22}
                  emissive={planet.atmosphereColor}
                  emissiveIntensity={0.18}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Clean Concise Planet Label Centered Below Sphere (full name + subtitle on hover) */}
        {isOverview && (
          <Html
            center
            position={[0, -radius * 1.48, 0]}
            distanceFactor={isMobile ? 20 : 18}
            zIndexRange={[8, 0]}
          >
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(planet.id);
              }}
              onMouseEnter={() => setHovered(true)}
              onMouseLeave={() => setHovered(false)}
              className={`group text-center transition-all duration-200 rounded-full px-3 py-1 backdrop-blur-md border shadow-lg whitespace-nowrap ${
                hovered
                  ? 'bg-slate-950/95 border-sky-300/70 shadow-glow scale-105 rounded-xl px-3.5 py-2'
                  : 'bg-slate-950/88 border-white/20 hover:border-sky-400/50'
              }`}
              aria-label={`${planet.name[locale]} — ${planet.subtitle[locale]}`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: planet.primaryColor,
                    boxShadow: `0 0 8px ${planet.atmosphereColor}`,
                  }}
                />
                <span className="font-display text-xs font-semibold text-white tracking-wide">
                  {hovered ? planet.name[locale] : planet.shortName[locale]}
                </span>
              </div>
              {hovered && !isMobile && (
                <div className="mt-0.5 text-[11px] text-slate-200">{planet.subtitle[locale]}</div>
              )}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
});
