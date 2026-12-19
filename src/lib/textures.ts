import * as THREE from 'three';
import type { TechnologyNode } from '../types/portfolio';

export type ProceduralTextureVariant = 'terrestrial' | 'volcanic' | 'nebula' | 'cryo';

export interface PlanetTextureBundle {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

const bundleCache = new Map<string, PlanetTextureBundle>();
const ringTextureCache = new Map<string, THREE.CanvasTexture>();
const techLogoTextureCache = new Map<string, THREE.CanvasTexture>();
let cloudTextureCache: THREE.CanvasTexture | null = null;
let cosmicSkyTextureCache: THREE.CanvasTexture | null = null;
let sunCoronaTextureCache: THREE.CanvasTexture | null = null;
let softParticleTexture: THREE.CanvasTexture | null = null;
let starFlareTexture: THREE.CanvasTexture | null = null;

function seededNoise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = seededNoise(ix, iy, seed);
  const b = seededNoise(ix + 1, iy, seed);
  const c = seededNoise(ix, iy + 1, seed);
  const d = seededNoise(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += amplitude * smoothNoise(x * frequency, y * frequency, seed + i * 17);
    frequency *= 2.08;
    amplitude *= 0.5;
  }
  return value;
}

const SEED_MAP: Record<ProceduralTextureVariant, number> = {
  terrestrial: 11,
  volcanic: 29,
  nebula: 53,
  cryo: 79,
};

interface Crater {
  u: number;
  v: number;
  r: number;
  depth: number;
}

function buildCraters(seed: number, count: number): Crater[] {
  return Array.from({ length: count }, (_, i) => ({
    u: seededNoise(i + 1, 7, seed),
    v: 0.16 + seededNoise(i + 1, 13, seed) * 0.68,
    r: 0.016 + seededNoise(i + 1, 19, seed) * 0.036,
    depth: 0.14 + seededNoise(i + 1, 23, seed) * 0.18,
  }));
}

function evaluateCraterDelta(u: number, v: number, craters: Crater[]): number {
  let delta = 0;
  for (let i = 0; i < craters.length; i += 1) {
    const c = craters[i]!;
    let du = Math.abs(u - c.u);
    if (du > 0.5) du = 1 - du;
    const dv = v - c.v;
    const distSq = du * du + dv * dv;
    const maxR = c.r * 1.45;
    if (distSq < maxR * maxR) {
      const t = Math.sqrt(distSq) / c.r;
      if (t < 0.82) {
        const k = t / 0.82;
        delta -= (1 - k * k) * c.depth;
      } else {
        const rimT = (t - 0.82) / 0.63;
        delta += Math.sin(rimT * Math.PI) * c.depth * 0.48;
      }
    }
  }
  return delta;
}

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Generates realistic astronomical PBR textures with zero per-pixel object allocations.
 */
export function getPlanetTextureBundle(
  variant: ProceduralTextureVariant,
  primaryHex: string,
  secondaryHex: string,
  scale: 'low' | 'standard' = 'standard',
): PlanetTextureBundle {
  const key = `real-pbr-v4-${scale}-${variant}-${primaryHex}-${secondaryHex}`;
  const existing = bundleCache.get(key);
  if (existing) return existing;

  const width = scale === 'low' ? 256 : 384;
  const height = scale === 'low' ? 128 : 192;
  const seed = SEED_MAP[variant];
  const craters = buildCraters(seed + 41, variant === 'volcanic' ? 26 : 8);

  const heights = new Float32Array(width * height);
  const masks = new Float32Array(width * height);
  const nightGlow = new Float32Array(width * height);

  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const theta = u * Math.PI * 2;
      const sx = sinPhi * Math.cos(theta) * 2.6 + 3.4;
      const sy = cosPhi * 2.6 + 3.4;
      const sz = sinPhi * Math.sin(theta) * 2.6 + 3.4;

      const warp = fbm(sx * 1.15 + sy * 0.45, sz * 1.15 + sy * 0.55, seed + 5, 3);
      const n = fbm(sx * 1.55 + warp * 1.45, sz * 1.55 + sy * 0.9 + warp * 1.2, seed, 4);
      const fine = fbm(sx * 3.8, sz * 3.8 + sy * 2.4, seed + 31, 2);
      const idx = y * width + x;

      if (variant === 'terrestrial') {
        const land = THREE.MathUtils.smoothstep(n, 0.46, 0.54);
        heights[idx] = land * (0.25 + fine * 0.75);
        masks[idx] = land;
        const cityNoise = seededNoise(x * 0.7, y * 0.7, 107);
        nightGlow[idx] = land > 0.45 && land < 0.85 && cityNoise > 0.965 ? 0.85 : 0;
      } else if (variant === 'volcanic') {
        const craterDelta = evaluateCraterDelta(u, v, craters) * sinPhi;
        heights[idx] = THREE.MathUtils.clamp(n * 0.78 + fine * 0.22 + craterDelta * 0.75, 0, 1);
        masks[idx] = n;
        const ridge = 1 - Math.abs(fbm(sx * 2.4 + warp, sz * 2.4 + sy, seed + 19, 2) * 2 - 1);
        nightGlow[idx] = Math.pow(ridge, 9.0) * 0.42;
      } else if (variant === 'nebula') {
        const jetLat = v + (warp - 0.5) * 0.08 + (fine - 0.5) * 0.025;
        const bands =
          0.5 +
          0.28 * Math.sin(jetLat * Math.PI * 15) +
          0.14 * Math.cos(jetLat * Math.PI * 29) +
          0.08 * Math.sin(jetLat * Math.PI * 44);
        let du = Math.abs(u - 0.38);
        if (du > 0.5) du = 1 - du;
        const dv = (v - 0.6) * 2.2;
        const stormDist = Math.sqrt(du * du * 95 + dv * dv * 95);
        const storm = stormDist < 1 ? Math.pow(1 - stormDist, 1.5) : 0;
        heights[idx] = THREE.MathUtils.clamp(bands * 0.65 + fine * 0.2 + storm * 0.3, 0, 1);
        masks[idx] = storm;
        nightGlow[idx] = storm * 0.18;
      } else {
        const jetLat = v + (warp - 0.5) * 0.055;
        const bands = 0.5 + 0.35 * Math.sin(jetLat * Math.PI * 11) + 0.15 * fine;
        const cirrus = Math.pow(
          THREE.MathUtils.clamp(fbm(sx * 1.1, sz * 3.8 + sy * 6.0, 88, 2), 0, 1),
          4.2,
        );
        heights[idx] = THREE.MathUtils.clamp(bands * 0.7 + cirrus * 0.4, 0, 1);
        masks[idx] = cirrus;
        nightGlow[idx] = cirrus * 0.22;
      }
    }
  }

  const albedoCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const emissiveCanvas = document.createElement('canvas');
  albedoCanvas.width = normalCanvas.width = roughCanvas.width = emissiveCanvas.width = width;
  albedoCanvas.height = normalCanvas.height = roughCanvas.height = emissiveCanvas.height = height;

  const aCtx = albedoCanvas.getContext('2d');
  const nCtx = normalCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const eCtx = emissiveCanvas.getContext('2d');

  if (aCtx && nCtx && rCtx && eCtx) {
    const aImg = aCtx.createImageData(width, height);
    const nImg = nCtx.createImageData(width, height);
    const rImg = rCtx.createImageData(width, height);
    const eImg = eCtx.createImageData(width, height);

    const deepOcean = hexToRgb('#07234a');
    const shallowOcean = hexToRgb('#0e528a');
    const lushLand = hexToRgb('#2d6a4f');
    const aridLand = hexToRgb('#9c7a4c');
    const snowCap = hexToRgb('#e2eef8');

    const marsDark = hexToRgb('#3d1a12');
    const marsRust = hexToRgb('#b44823');
    const marsDust = hexToRgb('#e08b55');

    const gasDeep = hexToRgb('#23164a');
    const gasMid = hexToRgb('#6b48a8');
    const gasCream = hexToRgb('#c8b6e8');
    const gasStorm = hexToRgb('#c95f94');

    const iceDeep = hexToRgb('#0a2463');
    const iceMid = hexToRgb('#1e64b8');
    const iceCirrus = hexToRgb('#bde8f7');

    const cityGold = hexToRgb('#fde68a');
    const strength = variant === 'terrestrial' || variant === 'volcanic' ? 3.6 : 1.4;

    for (let y = 0; y < height; y += 1) {
      const v = y / height;
      const polarFactor = Math.abs(v - 0.5) * 2;
      const yUp = Math.max(0, y - 1);
      const yDown = Math.min(height - 1, y + 1);

      for (let x = 0; x < width; x += 1) {
        const xLeft = (x - 1 + width) % width;
        const xRight = (x + 1) % width;
        const idx = y * width + x;
        const pIdx = idx * 4;

        const h = heights[idx] ?? 0.5;
        const m = masks[idx] ?? 0;
        let r = 0;
        let g = 0;
        let b = 0;
        let roughVal = 0.6;

        if (variant === 'terrestrial') {
          if (m < 0.35) {
            const t = m / 0.35;
            [r, g, b] = mixRgb(deepOcean, shallowOcean, t);
            roughVal = 0.24;
          } else {
            const landT = (m - 0.35) / 0.65;
            [r, g, b] = mixRgb(lushLand, aridLand, THREE.MathUtils.clamp(h * 1.2, 0, 1));
            if (h > 0.68) {
              const s = Math.min(1, (h - 0.68) * 2.2);
              [r, g, b] = mixRgb([r, g, b], snowCap, s);
            }
            roughVal = 0.72 + landT * 0.16;
          }
          if (polarFactor > 0.82) {
            const iceBlend = THREE.MathUtils.smoothstep(polarFactor, 0.82, 0.94);
            [r, g, b] = mixRgb([r, g, b], snowCap, iceBlend);
            roughVal = roughVal + (0.42 - roughVal) * iceBlend;
          }
        } else if (variant === 'volcanic') {
          [r, g, b] = mixRgb(marsDark, marsRust, THREE.MathUtils.smoothstep(h, 0.2, 0.62));
          if (h > 0.6) {
            [r, g, b] = mixRgb([r, g, b], marsDust, THREE.MathUtils.clamp((h - 0.6) * 2.2, 0, 0.9));
          }
          if (polarFactor > 0.88) {
            [r, g, b] = mixRgb([r, g, b], snowCap, Math.min(1, (polarFactor - 0.88) * 6.5));
          }
          roughVal = 0.88 - 0.24 * h;
        } else if (variant === 'nebula') {
          [r, g, b] = mixRgb(gasDeep, gasMid, THREE.MathUtils.smoothstep(h, 0.22, 0.65));
          if (h > 0.62) {
            [r, g, b] = mixRgb([r, g, b], gasCream, Math.min(1, (h - 0.62) * 1.9));
          }
          if (m > 0.05) {
            [r, g, b] = mixRgb([r, g, b], gasStorm, THREE.MathUtils.clamp(m * 1.2, 0, 0.9));
          }
          roughVal = 0.56;
        } else {
          [r, g, b] = mixRgb(iceDeep, iceMid, THREE.MathUtils.smoothstep(h, 0.2, 0.72));
          if (m > 0.15) {
            [r, g, b] = mixRgb([r, g, b], iceCirrus, THREE.MathUtils.clamp(m * 1.4, 0, 0.85));
          }
          roughVal = 0.48;
        }

        aImg.data[pIdx] = Math.round(r * 255);
        aImg.data[pIdx + 1] = Math.round(g * 255);
        aImg.data[pIdx + 2] = Math.round(b * 255);
        aImg.data[pIdx + 3] = 255;

        const hL = heights[y * width + xLeft] ?? h;
        const hR = heights[y * width + xRight] ?? h;
        const hU = heights[yUp * width + x] ?? h;
        const hD = heights[yDown * width + x] ?? h;
        const dx = (hL - hR) * strength;
        const dy = (hU - hD) * strength;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);

        nImg.data[pIdx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
        nImg.data[pIdx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        nImg.data[pIdx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
        nImg.data[pIdx + 3] = 255;

        const roughByte = Math.round(THREE.MathUtils.clamp(roughVal, 0.15, 0.95) * 255);
        rImg.data[pIdx] = roughByte;
        rImg.data[pIdx + 1] = roughByte;
        rImg.data[pIdx + 2] = roughByte;
        rImg.data[pIdx + 3] = 255;

        const glow = nightGlow[idx] ?? 0;
        const gr = variant === 'terrestrial' ? cityGold[0] : r;
        const gg = variant === 'terrestrial' ? cityGold[1] : g;
        const gb = variant === 'terrestrial' ? cityGold[2] : b;
        eImg.data[pIdx] = Math.round(THREE.MathUtils.clamp(gr * glow * 255, 0, 255));
        eImg.data[pIdx + 1] = Math.round(THREE.MathUtils.clamp(gg * glow * 255, 0, 255));
        eImg.data[pIdx + 2] = Math.round(THREE.MathUtils.clamp(gb * glow * 255, 0, 255));
        eImg.data[pIdx + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    eCtx.putImageData(eImg, 0, 0);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const bundle = { map, normalMap, roughnessMap, emissiveMap };
  bundleCache.set(key, bundle);
  return bundle;
}

/**
 * Generates a baked cosmic nebula sky-dome texture (eliminates per-frame full-screen FBM shader cost).
 */
export function getCosmicSkyTexture(): THREE.CanvasTexture {
  if (cosmicSkyTextureCache) return cosmicSkyTextureCache;

  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const img = ctx.createImageData(width, height);
    const deepAbyss: RGB = [0.006, 0.014, 0.045];
    const royalCobalt: RGB = [0.032, 0.11, 0.34];
    const electricCyan: RGB = [0.06, 0.28, 0.62];
    const cosmicViolet: RGB = [0.24, 0.07, 0.42];
    const nebulaMagenta: RGB = [0.42, 0.07, 0.36];

    for (let y = 0; y < height; y += 1) {
      const phi = (y / height) * Math.PI;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      for (let x = 0; x < width; x += 1) {
        const theta = (x / width) * Math.PI * 2;
        const sx = sinPhi * Math.cos(theta) * 2.4 + 3.0;
        const sy = cosPhi * 2.4 + 3.0;
        const sz = sinPhi * Math.sin(theta) * 2.4 + 3.0;

        const swirl = fbm(sx, sz + sy * 0.7, 17, 3);
        const ribbon = fbm(sx * 1.6 + swirl * 1.3, sz * 1.6 + sy, 43, 3);
        const dust = fbm(sx * 1.2 + 2.1, sz * 1.2 + swirl, 73, 3);

        let rgb = mixRgb(deepAbyss, royalCobalt, THREE.MathUtils.smoothstep(swirl, 0.24, 0.72));
        rgb = mixRgb(rgb, electricCyan, THREE.MathUtils.smoothstep(ribbon, 0.54, 0.88) * 0.52);
        rgb = mixRgb(rgb, cosmicViolet, THREE.MathUtils.smoothstep(dust, 0.46, 0.82) * 0.38);
        rgb = mixRgb(
          rgb,
          nebulaMagenta,
          THREE.MathUtils.smoothstep(dust * ribbon * 1.45, 0.64, 0.92) * 0.45,
        );

        const idx = (y * width + x) * 4;
        img.data[idx] = Math.round(rgb[0] * 255);
        img.data[idx + 1] = Math.round(rgb[1] * 255);
        img.data[idx + 2] = Math.round(rgb[2] * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  cosmicSkyTextureCache = new THREE.CanvasTexture(canvas);
  cosmicSkyTextureCache.wrapS = THREE.RepeatWrapping;
  cosmicSkyTextureCache.wrapT = THREE.ClampToEdgeWrapping;
  cosmicSkyTextureCache.colorSpace = THREE.SRGBColorSpace;
  cosmicSkyTextureCache.needsUpdate = true;
  return cosmicSkyTextureCache;
}

/**
 * Generates a single consolidated multi-band solar corona halo texture (replaces 3 stacked sprites).
 */
export function getSunCoronaTexture(): THREE.CanvasTexture {
  if (sunCoronaTextureCache) return sunCoronaTextureCache;

  const size = 256;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const rg = ctx.createRadialGradient(half, half, 0, half, half, half);
    rg.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
    rg.addColorStop(0.28, 'rgba(249, 115, 22, 0.55)');
    rg.addColorStop(0.58, 'rgba(139, 92, 246, 0.22)');
    rg.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);
  }

  sunCoronaTextureCache = new THREE.CanvasTexture(canvas);
  sunCoronaTextureCache.colorSpace = THREE.SRGBColorSpace;
  sunCoronaTextureCache.needsUpdate = true;
  return sunCoronaTextureCache;
}

/**
 * Generates a rotating translucent cloud layer texture for Earth-like terrestrial planets.
 */
export function getEarthCloudTexture(scale: 'low' | 'standard' = 'standard'): THREE.CanvasTexture {
  if (cloudTextureCache) return cloudTextureCache;

  const width = scale === 'low' ? 256 : 384;
  const height = scale === 'low' ? 128 : 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const img = ctx.createImageData(width, height);
    for (let y = 0; y < height; y += 1) {
      const phi = (y / height) * Math.PI;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      for (let x = 0; x < width; x += 1) {
        const theta = (x / width) * Math.PI * 2;
        const sx = sinPhi * Math.cos(theta) * 3.0 + 5.2;
        const sy = cosPhi * 3.0 + 5.2;
        const sz = sinPhi * Math.sin(theta) * 3.0 + 5.2;

        const swirl = fbm(sx, sz + sy * 0.8, 131, 3);
        const clouds = fbm(sx * 1.8 + swirl * 1.4, sz * 1.8 + sy + swirl, 149, 3);
        const alpha = THREE.MathUtils.smoothstep(clouds, 0.48, 0.78);

        const idx = (y * width + x) * 4;
        img.data[idx] = 245;
        img.data[idx + 1] = 250;
        img.data[idx + 2] = 255;
        img.data[idx + 3] = Math.round(alpha * 225);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  cloudTextureCache = new THREE.CanvasTexture(canvas);
  cloudTextureCache.wrapS = THREE.RepeatWrapping;
  cloudTextureCache.wrapT = THREE.ClampToEdgeWrapping;
  cloudTextureCache.colorSpace = THREE.SRGBColorSpace;
  cloudTextureCache.needsUpdate = true;
  return cloudTextureCache;
}

/**
 * Generates and caches a crisp 64x64 WebGL sprite texture for a technology star logo
 * so the 42 constellation stars render natively in WebGL with zero DOM portal overhead.
 */
export function getTechLogoTexture(tech: TechnologyNode): THREE.CanvasTexture {
  const existing = techLogoTextureCache.get(tech.id);
  if (existing) return existing;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Dark rounded cosmic badge background
    const r = 14;
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(size - r, 2);
    ctx.quadraticCurveTo(size - 2, 2, size - 2, r);
    ctx.lineTo(size - 2, size - r);
    ctx.quadraticCurveTo(size - 2, size - 2, size - r, size - 2);
    ctx.lineTo(r, size - 2);
    ctx.quadraticCurveTo(2, size - 2, 2, size - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();

    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = tech.color;
    ctx.stroke();

    // Draw crisp icon motif or monogram
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (tech.id === 'javascript') {
      ctx.fillStyle = '#f7df1e';
      ctx.fillRect(10, 10, 44, 44);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('JS', 35, 36);
    } else if (tech.id === 'typescript') {
      ctx.fillStyle = '#3178c6';
      ctx.fillRect(10, 10, 44, 44);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 25px monospace';
      ctx.fillText('TS', 33, 36);
    } else if (tech.id === 'react') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.translate(32, 32);
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(32, 32, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (tech.id === 'python') {
      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('PY', 32, 33);
    } else {
      ctx.fillStyle = tech.color;
      const fontSize = tech.iconKey.length >= 4 ? 17 : tech.iconKey.length === 3 ? 20 : 24;
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.fillText(tech.iconKey, 32, 33);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  techLogoTextureCache.set(tech.id, texture);
  return texture;
}

/**
 * Generates a soft radial glow texture for stars, dust particles, and corona sprites.
 */
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (softParticleTexture) return softParticleTexture;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.16, 'rgba(255, 255, 255, 0.88)');
    gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.28)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  softParticleTexture = new THREE.CanvasTexture(canvas);
  softParticleTexture.needsUpdate = true;
  return softParticleTexture;
}

/**
 * Generates a 4-point diffraction star-flare sprite texture for constellation stars.
 */
export function getStarFlareTexture(): THREE.CanvasTexture {
  if (starFlareTexture) return starFlareTexture;

  const size = 128;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const rg = ctx.createRadialGradient(half, half, 0, half, half, half);
    rg.addColorStop(0, 'rgba(255, 255, 255, 1)');
    rg.addColorStop(0.18, 'rgba(255, 255, 255, 0.72)');
    rg.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
    rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);
    for (let r = 0; r < 2; r += 1) {
      const spike = ctx.createLinearGradient(-half, 0, half, 0);
      spike.addColorStop(0, 'rgba(255,255,255,0)');
      spike.addColorStop(0.42, 'rgba(255,255,255,0.35)');
      spike.addColorStop(0.5, 'rgba(255,255,255,0.95)');
      spike.addColorStop(0.58, 'rgba(255,255,255,0.35)');
      spike.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spike;
      ctx.fillRect(-half, -1.5, size, 3);
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  }

  starFlareTexture = new THREE.CanvasTexture(canvas);
  starFlareTexture.needsUpdate = true;
  return starFlareTexture;
}

/**
 * Generates a concentric Cassini-style ring texture tinted to the given color.
 */
export function getPlanetaryRingTexture(colorHex = '#d8b4fe'): THREE.CanvasTexture {
  const existing = ringTextureCache.get(colorHex);
  if (existing) return existing;

  const width = 256;
  const height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const col = new THREE.Color(colorHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);

  if (ctx) {
    for (let x = 0; x < width; x += 1) {
      const t = x / width;
      const edgeFade = Math.sin(t * Math.PI);
      const cassiniGap = t > 0.56 && t < 0.63 ? 0.14 : 1.0;
      const bands = 0.48 + 0.52 * Math.sin(t * 48) * Math.cos(t * 19);
      const alpha = THREE.MathUtils.clamp(edgeFade * bands * cassiniGap * 0.88, 0, 1);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, height);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  ringTextureCache.set(colorHex, texture);
  return texture;
}

/**
 * Releases cached procedural GPU textures cleanly when the 3D universe unmounts.
 */
export function disposeCachedTextures(): void {
  for (const bundle of bundleCache.values()) {
    bundle.map.dispose();
    bundle.normalMap.dispose();
    bundle.roughnessMap.dispose();
    bundle.emissiveMap.dispose();
  }
  bundleCache.clear();

  for (const ring of ringTextureCache.values()) {
    ring.dispose();
  }
  ringTextureCache.clear();

  for (const logo of techLogoTextureCache.values()) {
    logo.dispose();
  }
  techLogoTextureCache.clear();

  cloudTextureCache?.dispose();
  cloudTextureCache = null;

  cosmicSkyTextureCache?.dispose();
  cosmicSkyTextureCache = null;

  sunCoronaTextureCache?.dispose();
  sunCoronaTextureCache = null;

  softParticleTexture?.dispose();
  softParticleTexture = null;

  starFlareTexture?.dispose();
  starFlareTexture = null;
}
