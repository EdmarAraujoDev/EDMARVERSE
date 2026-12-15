import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { constellationCategories, technologiesData } from '../../data/technologies';
import { uiStrings } from '../../data/i18n';
import { getSoftGlowTexture, getStarFlareTexture } from '../../lib/textures';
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

export const TechConstellations = memo(function TechConstellations({
  locale,
  isAnimating,
  isMobile,
  isOverview,
  selectedTechId,
  onSelectTech,
}: TechConstellationsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const edgeParticlesRef = useRef<THREE.Points>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const flareTexture = useMemo(() => getStarFlareTexture(), []);
  const sharedStarGeo = useMemo(() => new THREE.SphereGeometry(0.14, 16, 16), []);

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
  }, [anchorScale, isMobile, localSpread]);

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

  // Initialize edge particle positions once on mount/layout change
  useEffect(() => {
    const posAttr = edgeParticlesGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      if (!edge) continue;
      tempVec.lerpVectors(edge.from, edge.to, edge.phase);
      posAttr.setXYZ(i, tempVec.x, tempVec.y, tempVec.z);
    }
    posAttr.needsUpdate = true;
  }, [edges, edgeParticlesGeo, tempVec]);

  useFrame((state) => {
    if (!isAnimating || !edgeParticlesRef.current) return;
    const t = state.clock.elapsedTime;
    const posAttr = edgeParticlesGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      if (!edge) continue;
      const progress = (edge.phase + t * edge.speed) % 1;
      tempVec.lerpVectors(edge.from, edge.to, progress);
      posAttr.setXYZ(i, tempVec.x, tempVec.y, tempVec.z);
    }
    posAttr.needsUpdate = true;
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
                className="select-none whitespace-nowrap rounded-full border px-3 py-1 font-display text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] bg-slate-950/90 backdrop-blur-md transition-transform hover:scale-105"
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

            {/* Clean Star Logo Only in Overview (name appears on hover) */}
            {isOverview && !isMobile && !isHovered && !isSelected && (
              <Html
                position={[0.24, 0.04, 0]}
                zIndexRange={[4, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <div className="select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                  <TechStarLogo tech={tech} size="sm" />
                </div>
              </Html>
            )}

            {/* Hover Tooltip: Star Brightness Boost + Detailed Technology Card */}
            {isHovered && !isSelected && (
              <Html position={[0, 0.55, 0]} center zIndexRange={[12, 0]}>
                <div className="w-56 rounded-xl p-3 bg-slate-950/95 backdrop-blur-md border border-sky-400/35 shadow-2xl text-left pointer-events-none">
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
