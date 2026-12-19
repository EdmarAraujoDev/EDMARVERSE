import { memo, useEffect, useMemo, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { constellationCategories, technologiesData } from '../../data/technologies';
import { uiStrings } from '../../data/i18n';
import { getSoftGlowTexture, getStarFlareTexture, getTechLogoTexture } from '../../lib/textures';
import type { Locale, TechnologyCategoryId, TechnologyNode } from '../../types/portfolio';
import { TechStarLogo } from './TechStarLogo';

interface TechConstellationsProps {
  locale: Locale;
  isAnimating?: boolean;
  isMobile: boolean;
  isOverview: boolean;
  selectedTechId: string | null;
  onSelectTech: (tech: TechnologyNode) => void;
}

export const TechConstellations = memo(function TechConstellations({
  locale,
  isMobile,
  isOverview,
  selectedTechId,
  onSelectTech,
}: TechConstellationsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const flareTexture = useMemo(() => getStarFlareTexture(), []);
  const sharedStarGeo = useMemo(() => new THREE.SphereGeometry(0.14, 10, 10), []);

  const anchorScale = isMobile ? 0.68 : 1;
  const localSpread = isMobile ? 0.52 : 0.72;

  const { techPositionMap, categoryAnchors, baseLinesGeometry } = useMemo(() => {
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

    // Consolidate all constellation edges into ONE lineSegments BufferGeometry (1 draw call, zero particles)
    const segPositions: number[] = [];
    const segColors: number[] = [];
    const tmpColor = new THREE.Color();

    for (const cat of constellationCategories) {
      tmpColor.set(cat.color);
      for (const [fromId, toId] of cat.connections) {
        const from = posMap.get(fromId);
        const to = posMap.get(toId);
        if (!from || !to) continue;
        segPositions.push(from.pos.x, from.pos.y, from.pos.z, to.pos.x, to.pos.y, to.pos.z);
        segColors.push(tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }

    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(segPositions, 3));
    linesGeo.setAttribute('color', new THREE.Float32BufferAttribute(segColors, 3));

    return {
      techPositionMap: posMap,
      categoryAnchors: catAnchors,
      baseLinesGeometry: linesGeo,
    };
  }, [anchorScale, isMobile, localSpread]);

  const activeId = hoveredId ?? selectedTechId;
  const activeCategory = activeId
    ? (technologiesData.find((t) => t.id === activeId)?.category ?? null)
    : null;

  // Highlighted direct connections geometry built only when activeId changes
  const activeLinesGeometry = useMemo(() => {
    if (!activeId) return null;
    const pts: number[] = [];
    for (const cat of constellationCategories) {
      for (const [fromId, toId] of cat.connections) {
        if (fromId !== activeId && toId !== activeId) continue;
        const from = techPositionMap.get(fromId);
        const to = techPositionMap.get(toId);
        if (!from || !to) continue;
        pts.push(from.pos.x, from.pos.y, from.pos.z, to.pos.x, to.pos.y, to.pos.z);
      }
    }
    if (pts.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geo;
  }, [activeId, techPositionMap]);

  useEffect(() => {
    return () => {
      sharedStarGeo.dispose();
      baseLinesGeometry.dispose();
    };
  }, [sharedStarGeo, baseLinesGeometry]);

  useEffect(() => {
    return () => {
      activeLinesGeometry?.dispose();
    };
  }, [activeLinesGeometry]);

  const getLevelLabel = (level: TechnologyNode['level']) => {
    const strings = uiStrings[locale];
    if (level === 'used') return strings.levelUsed;
    if (level === 'fundamentals') return strings.levelFundamentals;
    return strings.levelLearning;
  };

  return (
    <group>
      {/* Distinct Nebula Glow Backdrop + Constellation Category Titles */}
      {categoryAnchors.map((cat) => (
        <group key={cat.id}>
          <sprite
            position={cat.pos}
            scale={[8.5 * anchorScale, 6.2 * anchorScale, 1]}
            raycast={() => null}
          >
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

      {/* Single-Draw-Call Base Constellation Connections */}
      <lineSegments geometry={baseLinesGeometry}>
        <lineBasicMaterial vertexColors transparent opacity={0.42} />
      </lineSegments>

      {/* Direct Highlighted Connections for Selected/Hovered Technology */}
      {activeLinesGeometry && (
        <lineSegments geometry={activeLinesGeometry}>
          <lineBasicMaterial color="#ffffff" transparent opacity={0.95} />
        </lineSegments>
      )}

      {/* Luminous Technology Stars + Native WebGL Logo Sprites */}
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
            <sprite scale={[haloScale * 1.15, haloScale * 1.15, 1]} raycast={() => null}>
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
            <sprite scale={[haloScale * 1.65, haloScale * 1.65, 1]} raycast={() => null}>
              <spriteMaterial
                map={glowTexture}
                color={tech.color}
                transparent
                opacity={isHovered || isSelected ? 0.72 : 0.36}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>

            {/* Native WebGL Star Logo Sprite */}
            {isOverview && !isMobile && !isHovered && !isSelected && (
              <sprite position={[0.42, 0.04, 0.05]} scale={[0.58, 0.58, 1]} raycast={() => null}>
                <spriteMaterial map={entry.logoTex} transparent depthWrite={false} />
              </sprite>
            )}

            {/* Hover Tooltip */}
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
