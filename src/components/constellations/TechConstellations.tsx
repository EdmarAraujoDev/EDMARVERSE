import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { constellationCategories, technologiesData } from '../../data/technologies';
import { uiStrings } from '../../data/i18n';
import { getSoftGlowTexture, getStarFlareTexture, getTechLogoTexture } from '../../lib/textures';
import type { Locale, TechnologyCategoryId, TechnologyNode } from '../../types/portfolio';
import { TechStarLogo } from './TechStarLogo';

interface TechConstellationsProps {
  locale: Locale;
  isAnimating: boolean;
  isMobile: boolean;
  isOverview: boolean;
  selectedTechId: string | null;
  onSelectTech: (tech: TechnologyNode) => void;
}

interface EdgeSegment {
  from: THREE.Vector3;
  to: THREE.Vector3;
  color: string;
  phase: number;
  speed: number;
}

const edgeParticleVertexShader = `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPointSize;
  varying vec3 vColor;

  void main() {
    float t = fract(aPhase + uTime * aSpeed);
    vec3 pos = mix(aFrom, aTo, t);
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uPointSize * (28.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const edgeParticleFragmentShader = `
  uniform sampler2D uMap;
  varying vec3 vColor;

  void main() {
    vec4 tex = texture2D(uMap, gl_PointCoord);
    gl_FragColor = vec4(vColor, tex.a * 0.92);
  }
`;

export const TechConstellations = memo(function TechConstellations({
  locale,
  isAnimating,
  isMobile,
  isOverview,
  selectedTechId,
  onSelectTech,
}: TechConstellationsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const edgeShaderRef = useRef<THREE.ShaderMaterial>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const flareTexture = useMemo(() => getStarFlareTexture(), []);
  const sharedStarGeo = useMemo(() => new THREE.SphereGeometry(0.14, 12, 12), []);

  useEffect(() => {
    return () => {
      sharedStarGeo.dispose();
    };
  }, [sharedStarGeo]);

  const anchorScale = isMobile ? 0.68 : 1;
  const localSpread = isMobile ? 0.52 : 0.72;

  const { techPositionMap, edges, categoryAnchors } = useMemo(() => {
    const posMap = new Map<
      string,
      { pos: THREE.Vector3; tech: TechnologyNode; catColor: string; logoTex: THREE.CanvasTexture }
    >();
    const catMap = new Map<
      TechnologyCategoryId,
      { anchor: [number, number, number]; color: string }
    >();
    const catAnchors: Array<{
      id: TechnologyCategoryId;
      name: { pt: string; en: string };
      pos: THREE.Vector3;
      headerPos: THREE.Vector3;
      color: string;
      firstTech: TechnologyNode | undefined;
    }> = [];

    for (const cat of constellationCategories) {
      catMap.set(cat.id, { anchor: cat.anchor, color: cat.color });
      const basePos = new THREE.Vector3(
        cat.anchor[0] * anchorScale,
        cat.anchor[1] * (isMobile ? 0.85 : 1),
        cat.anchor[2] * anchorScale,
      );
      const headerPos = new THREE.Vector3(
        cat.anchor[0] * anchorScale,
        (cat.anchor[1] + 2.25) * (isMobile ? 0.85 : 1),
        cat.anchor[2] * anchorScale,
      );
      catAnchors.push({
        id: cat.id,
        name: cat.name,
        pos: basePos,
        headerPos,
        color: cat.color,
        firstTech: technologiesData.find((t) => t.category === cat.id),
      });
    }

    for (const tech of technologiesData) {
      const cat = catMap.get(tech.category);
      if (!cat) continue;
      const pos = new THREE.Vector3(
        cat.anchor[0] * anchorScale + tech.offset[0] * localSpread,
        cat.anchor[1] * (isMobile ? 0.85 : 1) + tech.offset[1] * localSpread,
        cat.anchor[2] * anchorScale + tech.offset[2] * localSpread,
      );
      posMap.set(tech.id, {
        pos,
        tech,
        catColor: cat.color,
        logoTex: getTechLogoTexture(tech),
      });
    }

    const edgeList: EdgeSegment[] = [];
    let edgeIdx = 0;
    for (const cat of constellationCategories) {
      for (const [fromId, toId] of cat.connections) {
        const from = posMap.get(fromId);
        const to = posMap.get(toId);
        if (!from || !to) continue;
        edgeList.push({
          from: from.pos,
          to: to.pos,
          color: cat.color,
          phase: (edgeIdx * 0.37) % 1,
          speed: 0.22 + (edgeIdx % 5) * 0.04,
        });
        edgeIdx += 1;
      }
    }

    return { techPositionMap: posMap, edges: edgeList, categoryAnchors: catAnchors };
  }, [anchorScale, isMobile, localSpread]);

  // GPU-animated edge particle attributes (zero CPU loop or buffer uploads per frame)
  const edgeParticlesGeo = useMemo(() => {
    const n = edges.length;
    const positions = new Float32Array(n * 3);
    const fromArr = new Float32Array(n * 3);
    const toArr = new Float32Array(n * 3);
    const phaseArr = new Float32Array(n);
    const speedArr = new Float32Array(n);
    const colorArr = new Float32Array(n * 3);

    edges.forEach((edge, i) => {
      fromArr[i * 3] = edge.from.x;
      fromArr[i * 3 + 1] = edge.from.y;
      fromArr[i * 3 + 2] = edge.from.z;
      toArr[i * 3] = edge.to.x;
      toArr[i * 3 + 1] = edge.to.y;
      toArr[i * 3 + 2] = edge.to.z;
      phaseArr[i] = edge.phase;
      speedArr[i] = edge.speed;

      const c = new THREE.Color(edge.color).lerp(new THREE.Color('#ffffff'), 0.45);
      colorArr[i * 3] = c.r;
      colorArr[i * 3 + 1] = c.g;
      colorArr[i * 3 + 2] = c.b;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aFrom', new THREE.BufferAttribute(fromArr, 3));
    geo.setAttribute('aTo', new THREE.BufferAttribute(toArr, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phaseArr, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speedArr, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colorArr, 3));
    return geo;
  }, [edges]);

  const edgeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointSize: { value: isMobile ? 14 : 18 },
      uMap: { value: glowTexture },
    }),
    [glowTexture, isMobile],
  );

  useEffect(() => {
    return () => {
      edgeParticlesGeo.dispose();
    };
  }, [edgeParticlesGeo]);

  useFrame((_, delta) => {
    if (!isAnimating || !edgeShaderRef.current) return;
    edgeShaderRef.current.uniforms.uTime!.value += delta;
  });

  const getLevelLabel = (level: TechnologyNode['level']) => {
    const strings = uiStrings[locale];
    if (level === 'used') return strings.levelUsed;
    if (level === 'fundamentals') return strings.levelFundamentals;
    return strings.levelLearning;
  };

  const activeId = hoveredId ?? selectedTechId;
  const activeCategory = activeId
    ? (technologiesData.find((t) => t.id === activeId)?.category ?? null)
    : null;

  return (
    <group>
      {/* Distinct Nebula Glow Backdrop + Constellation Category Titles */}
      {categoryAnchors.map((cat) => (
        <group key={cat.id}>
          <sprite position={cat.pos} scale={[8.5 * anchorScale, 6.2 * anchorScale, 1]}>
            <spriteMaterial
              map={glowTexture}
              color={cat.color}
              transparent
              opacity={activeCategory === cat.id ? 0.22 : 0.08}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>

          {isOverview && (
            <Html position={cat.headerPos} center zIndexRange={[6, 0]}>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  if (cat.firstTech) onSelectTech(cat.firstTech);
                }}
                className="select-none whitespace-nowrap rounded-full border px-3 py-1 font-display text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] bg-slate-950/92 transition-transform hover:scale-105"
                style={{
                  borderColor: `${cat.color}66`,
                  color: cat.color,
                  boxShadow: `0 0 14px ${cat.color}33`,
                }}
              >
                {cat.name[locale]}
              </button>
            </Html>
          )}
        </group>
      ))}

      {/* Luminous Constellation Connecting Lines */}
      {constellationCategories.map((category) => (
        <group key={category.id}>
          {category.connections.map(([fromId, toId]) => {
            const from = techPositionMap.get(fromId);
            const to = techPositionMap.get(toId);
            if (!from || !to) return null;

            const isDirectEdge = activeId === fromId || activeId === toId;
            const isSameCategory = activeCategory === category.id;

            return (
              <Line
                key={`${fromId}-${toId}`}
                points={[from.pos, to.pos]}
                color={isDirectEdge ? '#ffffff' : category.color}
                lineWidth={isDirectEdge ? 2.2 : isSameCategory ? 1.4 : 0.9}
                transparent
                opacity={isDirectEdge ? 0.92 : isSameCategory ? 0.62 : 0.34}
              />
            );
          })}
        </group>
      ))}

      {/* GPU-Animated Energy Pulses Flowing Across Connections */}
      <points geometry={edgeParticlesGeo}>
        <shaderMaterial
          ref={edgeShaderRef}
          vertexShader={edgeParticleVertexShader}
          fragmentShader={edgeParticleFragmentShader}
          uniforms={edgeUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Luminous Technology Stars + Native WebGL Logo Sprites (zero idle HTML portals) */}
      {technologiesData.map((tech, idx) => {
        const entry = techPositionMap.get(tech.id);
        if (!entry) return null;

        const isHovered = hoveredId === tech.id;
        const isSelected = selectedTechId === tech.id;
        const baseScale = tech.starSize ?? 1;
        const pulseBoost = 1 + (idx % 4) * 0.05;
        const starScale = (isHovered || isSelected ? 1.75 : 1) * baseScale;
        const haloScale = (isHovered || isSelected ? 2.4 : 1.35) * baseScale * pulseBoost;

        return (
          <group key={tech.id} position={entry.pos}>
            <mesh
              geometry={sharedStarGeo}
              scale={starScale}
              onClick={(e) => {
                e.stopPropagation();
                onSelectTech(tech);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(tech.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredId((prev) => (prev === tech.id ? null : prev));
                document.body.style.cursor = 'auto';
              }}
            >
              <meshBasicMaterial color={isHovered || isSelected ? '#ffffff' : tech.color} />
            </mesh>

            {/* 4-Point Star Diffraction Flare */}
            <sprite scale={[haloScale * 1.15, haloScale * 1.15, 1]}>
              <spriteMaterial
                map={flareTexture}
                color={isHovered || isSelected ? '#ffffff' : tech.color}
                transparent
                opacity={isHovered || isSelected ? 1 : 0.72 * (tech.intensity ?? 1)}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>

            {/* Soft Radial Star Glow Halo */}
            <sprite scale={[haloScale * 1.65, haloScale * 1.65, 1]}>
              <spriteMaterial
                map={glowTexture}
                color={tech.color}
                transparent
                opacity={isHovered || isSelected ? 0.72 : 0.36}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>

            {/* Native WebGL Star Logo Sprite (zero DOM overhead; hover displays full HTML card) */}
            {isOverview && !isMobile && !isHovered && !isSelected && (
              <sprite position={[0.42, 0.04, 0.05]} scale={[0.58, 0.58, 1]}>
                <spriteMaterial map={entry.logoTex} transparent depthWrite={false} />
              </sprite>
            )}

            {/* Hover Tooltip: Star Brightness Boost + Detailed Technology Card */}
            {isHovered && !isSelected && (
              <Html position={[0, 0.55, 0]} center zIndexRange={[12, 0]}>
                <div className="w-56 rounded-xl p-3 bg-slate-950/95 border border-sky-400/35 shadow-2xl text-left pointer-events-none">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-white">
                      {tech.name}
                    </span>
                    <TechStarLogo tech={tech} size="md" />
                  </div>
                  <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                    {getLevelLabel(tech.level)}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {tech.description[locale]}
                  </p>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
});
