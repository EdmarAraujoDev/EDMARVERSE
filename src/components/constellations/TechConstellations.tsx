import { useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { constellationCategories, technologiesData } from '../../data/technologies';
import { uiStrings } from '../../data/i18n';
import { getSoftGlowTexture } from '../../lib/textures';
import type { Locale, TechnologyCategoryId, TechnologyNode } from '../../types/portfolio';

interface TechConstellationsProps {
  locale: Locale;
  isAnimating: boolean;
  isMobile: boolean;
  isOverview: boolean;
  selectedTechId: string | null;
  onSelectTech: (tech: TechnologyNode) => void;
}

const FEATURED_OVERVIEW_IDS = new Set([
  'javascript',
  'python',
  'typescript',
  'react',
  'nodejs',
  'docker',
  'github',
  'mysql',
  'ai-agents',
  'gemini',
]);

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
  const glowTexture = useMemo(() => getSoftGlowTexture(), []);
  const sharedStarGeo = useMemo(() => new THREE.SphereGeometry(0.18, 16, 16), []);

  useEffect(() => {
    return () => {
      sharedStarGeo.dispose();
    };
  }, [sharedStarGeo]);

  const anchorScale = isMobile ? 0.65 : 1;

  const techPositionMap = useMemo(() => {
    const map = new Map<string, { pos: THREE.Vector3; tech: TechnologyNode; catColor: string }>();
    const catMap = new Map<
      TechnologyCategoryId,
      { anchor: [number, number, number]; color: string }
    >();
    for (const cat of constellationCategories) {
      catMap.set(cat.id, { anchor: cat.anchor, color: cat.color });
    }

    for (const tech of technologiesData) {
      const cat = catMap.get(tech.category);
      if (!cat) continue;
      const pos = new THREE.Vector3(
        (cat.anchor[0] + tech.offset[0]) * anchorScale,
        (cat.anchor[1] + tech.offset[1]) * (isMobile ? 0.78 : 1),
        (cat.anchor[2] + tech.offset[2]) * anchorScale,
      );
      map.set(tech.id, { pos, tech, catColor: cat.color });
    }
    return map;
  }, [anchorScale, isMobile]);

  useFrame((state) => {
    if (!isAnimating || !starGroupRef.current) return;
    starGroupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.45) * 0.16;
  });

  const getLevelLabel = (level: TechnologyNode['level']) => {
    const strings = uiStrings[locale];
    if (level === 'used') return strings.levelUsed;
    if (level === 'fundamentals') return strings.levelFundamentals;
    return strings.levelLearning;
  };

  return (
    <group ref={starGroupRef}>
      {/* Constellation Connecting Lines */}
      {constellationCategories.map((category) => (
        <group key={category.id}>
          {category.connections.map(([fromId, toId]) => {
            const from = techPositionMap.get(fromId);
            const to = techPositionMap.get(toId);
            if (!from || !to) return null;
            const isHighlighted =
              hoveredId === fromId ||
              hoveredId === toId ||
              selectedTechId === fromId ||
              selectedTechId === toId;
            return (
              <Line
                key={`${fromId}-${toId}`}
                points={[from.pos, to.pos]}
                color={category.color}
                lineWidth={isHighlighted ? 1.8 : 0.9}
                transparent
                opacity={isHighlighted ? 0.85 : 0.34}
              />
            );
          })}
        </group>
      ))}

      {/* Technology Stars */}
      {technologiesData.map((tech) => {
        const entry = techPositionMap.get(tech.id);
        if (!entry) return null;
        const isHovered = hoveredId === tech.id;
        const isSelected = selectedTechId === tech.id;
        const showCompactLabel = isOverview && !isMobile && FEATURED_OVERVIEW_IDS.has(tech.id);

        return (
          <group key={tech.id} position={entry.pos}>
            <mesh
              geometry={sharedStarGeo}
              scale={isSelected || isHovered ? 1.55 : 1}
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

            {/* Star Glow Halo */}
            <sprite scale={isHovered || isSelected ? [1.75, 1.75, 1] : [1.05, 1.05, 1]}>
              <spriteMaterial
                map={glowTexture}
                color={tech.color}
                transparent
                opacity={isHovered || isSelected ? 0.95 : 0.62}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>

            {/* Compact Constellation Star Label in Overview */}
            {showCompactLabel && !isHovered && !isSelected && (
              <Html
                position={[0.32, 0.1, 0]}
                distanceFactor={20}
                zIndexRange={[4, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <div className="flex items-center gap-1.5 select-none whitespace-nowrap text-[11px] font-medium text-slate-200/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
                  <span
                    className="inline-flex items-center justify-center rounded px-1 py-0.5 text-[9px] font-mono font-bold border border-white/15 bg-slate-950/75"
                    style={{ color: tech.color }}
                  >
                    {tech.iconKey}
                  </span>
                  <span>{tech.name}</span>
                </div>
              </Html>
            )}

            {/* Hover / Selected Detailed Tooltip */}
            {(isHovered || isSelected) && (
              <Html position={[0, 0.55, 0]} center zIndexRange={[12, 0]}>
                <div className="w-60 rounded-xl p-3 hud-glass text-left pointer-events-none">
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
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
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
