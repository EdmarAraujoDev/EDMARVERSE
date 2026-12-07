import { useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { constellationCategories, technologiesData } from '../../data/technologies';
import { uiStrings } from '../../data/i18n';
import { getSoftGlowTexture, getStarFlareTexture } from '../../lib/textures';
import type { Locale, TechnologyCategoryId, TechnologyNode } from '../../types/portfolio';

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

export function TechConstellations({
  locale,
  isAnimating,
  isMobile,
  isOverview,
  selectedTechId,
  onSelectTech,
}: TechConstellationsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const starGroupRef = useRef<THREE.Group>(null);
  const edgeParticlesRef = useRef<THREE.Points>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const flareTexture = useMemo(() => getStarFlareTexture(), []);
  const sharedStarGeo = useMemo(() => new THREE.SphereGeometry(0.14, 16, 16), []);

  useEffect(() => {
    return () => {
      sharedStarGeo.dispose();
    };
  }, [sharedStarGeo]);

  const anchorScale = isMobile ? 0.64 : 1;

  const { techPositionMap, edges, categoryAnchors } = useMemo(() => {
    const posMap = new Map<
      string,
      { pos: THREE.Vector3; tech: TechnologyNode; catColor: string }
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
        cat.anchor[1] * (isMobile ? 0.78 : 1),
        cat.anchor[2] * anchorScale,
      );
      const headerPos = new THREE.Vector3(
        cat.anchor[0] * anchorScale,
        (cat.anchor[1] + (cat.id === 'ai' || cat.id === 'languages' ? 3.2 : 2.6)) *
          (isMobile ? 0.78 : 1),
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
        (cat.anchor[0] + tech.offset[0]) * anchorScale,
        (cat.anchor[1] + tech.offset[1]) * (isMobile ? 0.78 : 1),
        (cat.anchor[2] + tech.offset[2]) * anchorScale,
      );
      posMap.set(tech.id, { pos, tech, catColor: cat.color });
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
  }, [anchorScale, isMobile]);

  const edgeParticlesGeo = useMemo(() => {
    const positions = new Float32Array(edges.length * 3);
    const colors = new Float32Array(edges.length * 3);
    edges.forEach((edge, i) => {
      const c = new THREE.Color(edge.color).lerp(new THREE.Color('#ffffff'), 0.45);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [edges]);

  useEffect(() => {
    return () => {
      edgeParticlesGeo.dispose();
    };
  }, [edgeParticlesGeo]);

  const tempVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (isAnimating && starGroupRef.current) {
      starGroupRef.current.position.y = Math.sin(t * 0.42) * 0.16;
    }

    if (edgeParticlesRef.current) {
      const posAttr = edgeParticlesGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < edges.length; i += 1) {
        const edge = edges[i];
        if (!edge) continue;
        const progress = isAnimating ? (edge.phase + t * edge.speed) % 1 : edge.phase;
        tempVec.lerpVectors(edge.from, edge.to, progress);
        posAttr.setXYZ(i, tempVec.x, tempVec.y, tempVec.z);
      }
      posAttr.needsUpdate = true;
    }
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
    <group ref={starGroupRef}>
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
                className="select-none whitespace-nowrap rounded-full border px-2.5 py-0.5 font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] bg-slate-950/75 backdrop-blur-sm transition-transform hover:scale-105"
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

      {/* Energy Pulses Flowing Across Connections */}
      <points ref={edgeParticlesRef} geometry={edgeParticlesGeo}>
        <pointsMaterial
          map={glowTexture}
          size={isMobile ? 0.14 : 0.19}
          vertexColors
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Luminous Technology Stars + Clean Astronomical Star Names */}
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

            {/* Clean Astronomical Star Name Label in Overview */}
            {isOverview && !isMobile && !isHovered && !isSelected && (
              <Html
                position={[0.24, 0.04, 0]}
                zIndexRange={[4, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <span className="select-none whitespace-nowrap text-[10px] font-medium tracking-wide text-slate-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)]">
                  {tech.name}
                </span>
              </Html>
            )}

            {/* Hover Tooltip: Star Brightness Boost + Detailed Technology Card */}
            {isHovered && !isSelected && (
              <Html position={[0, 0.55, 0]} center zIndexRange={[12, 0]}>
                <div className="w-56 rounded-xl p-3 hud-glass text-left pointer-events-none">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-white">
                      {tech.name}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold border border-white/15 bg-slate-900/90"
                      style={{ color: tech.color }}
                    >
                      {tech.iconKey}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] font-medium uppercase tracking-wider text-sky-300">
                    {getLevelLabel(tech.level)}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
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
}
