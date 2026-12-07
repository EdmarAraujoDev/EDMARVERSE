import * as THREE from 'three';
import type { PlanetConfig } from '../types/portfolio';

export interface PlanetTextureBundle {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

const bundleCache = new Map<string, PlanetTextureBundle>();
const ringTextureCache = new Map<string, THREE.CanvasTexture>();
let softParticleTexture: THREE.CanvasTexture | null = null;
let starFlareTexture: THREE.CanvasTexture | null = null;
let coreNebulaTextureCache: THREE.CanvasTexture | null = null;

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

function fbm(x: number, y: number, seed: number, octaves = 5): number {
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

const SEED_MAP: Record<PlanetConfig['textureVariant'], number> = {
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
    v: 0.14 + seededNoise(i + 1, 13, seed) * 0.72,
    r: 0.018 + seededNoise(i + 1, 19, seed) * 0.042,
    depth: 0.14 + seededNoise(i + 1, 23, seed) * 0.18,
  }));
}

function evaluateCraterDelta(u: number, v: number, craters: Crater[]): number {
  let delta = 0;
  for (const c of craters) {
    let du = Math.abs(u - c.u);
    if (du > 0.5) du = 1 - du;
    const dv = v - c.v;
    const dist = Math.sqrt(du * du + dv * dv);
    if (dist < c.r * 1.45) {
      const t = dist / c.r;
      if (t < 0.82) {
        delta -= (1 - (t / 0.82) * (t / 0.82)) * c.depth;
      } else {
        const rimT = (t - 0.82) / 0.63;
        delta += Math.sin(rimT * Math.PI) * c.depth * 0.48;
      }
    }
  }
  return delta;
}

/**
 * Generates and caches a complete PBR texture bundle (albedo, tangent normal,
 * roughness, and night-side emissive veins) for a planet variant.
 */
export function getPlanetTextureBundle(
  variant: PlanetConfig['textureVariant'],
  primaryHex: string,
  secondaryHex: string,
): PlanetTextureBundle {
  const key = `pbr-v1-${variant}-${primaryHex}-${secondaryHex}`;
  const existing = bundleCache.get(key);
  if (existing) return existing;

  const width = 512;
  const height = 256;
  const seed = SEED_MAP[variant];
  const craters = buildCraters(seed + 41, variant === 'volcanic' ? 28 : 16);

  const heights = new Float32Array(width * height);
  const veins = new Float32Array(width * height);

  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const theta = u * Math.PI * 2;
      // True 3D spherical projection avoids UV pinching at north/south poles
      const sx = sinPhi * Math.cos(theta) * 2.5 + 3.2;
      const sy = cosPhi * 2.5 + 3.2;
      const sz = sinPhi * Math.sin(theta) * 2.5 + 3.2;

      const warp = fbm(sx * 1.1 + sy * 0.4, sz * 1.1 + sy * 0.6, seed + 5, 4);
      let n = fbm(sx * 1.45 + warp * 1.5, sz * 1.45 + sy * 0.85 + warp * 1.25, seed, 5);
      const ridge = 1 - Math.abs(fbm(sx * 2.5 + warp, sz * 2.5 + sy * 1.2, seed + 19, 3) * 2 - 1);

      if (variant === 'nebula' || variant === 'cryo') {
        const band = Math.sin(phi * 10 + n * 5.5) * 0.5 + 0.5;
        n = n * 0.62 + band * 0.38;
      }
      if (variant === 'volcanic') {
        n = n * 0.46 + Math.pow(ridge, 2.5) * 0.54;
      }

      const craterDelta = evaluateCraterDelta(u, v, craters) * sinPhi;
      const h = THREE.MathUtils.clamp(n + craterDelta * 0.7, 0, 1);
      const idx = y * width + x;
      heights[idx] = h;

      // Glowing tectonic/aurora/tech vein mask
      const veinMask = Math.pow(THREE.MathUtils.clamp(ridge, 0, 1), 6.5);
      veins[idx] = veinMask;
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

    const primary = new THREE.Color(primaryHex);
    const secondary = new THREE.Color(secondaryHex).lerp(new THREE.Color('#020617'), 0.48);
    const highlight = primary.clone().lerp(new THREE.Color('#f0f9ff'), 0.58);
    const emissiveTint = primary.clone().lerp(new THREE.Color('#ffffff'), 0.35);

    const strength = 3.2;

    for (let y = 0; y < height; y += 1) {
      const v = y / height;
      const latFactor = Math.sin(v * Math.PI);
      const yUp = Math.max(0, y - 1);
      const yDown = Math.min(height - 1, y + 1);

      for (let x = 0; x < width; x += 1) {
        const xLeft = (x - 1 + width) % width;
        const xRight = (x + 1) % width;
        const idx = y * width + x;
        const pIdx = idx * 4;

        const h = heights[idx] ?? 0.5;
        const contrast = THREE.MathUtils.smoothstep(h, 0.28, 0.76);
        const c = secondary.clone().lerp(primary, contrast);
        if (contrast > 0.64) {
          c.lerp(highlight, THREE.MathUtils.clamp((contrast - 0.64) * 2.1, 0, 0.88));
        }
        c.lerp(highlight, (1 - latFactor) * 0.16);

        aImg.data[pIdx] = Math.round(c.r * 255);
        aImg.data[pIdx + 1] = Math.round(c.g * 255);
        aImg.data[pIdx + 2] = Math.round(c.b * 255);
        aImg.data[pIdx + 3] = 255;

        // Tangent-space normal map from height gradients
        const hL = heights[y * width + xLeft] ?? h;
        const hR = heights[y * width + xRight] ?? h;
        const hU = heights[yUp * width + x] ?? h;
        const hD = heights[yDown * width + x] ?? h;
        const dx = (hL - hR) * strength;
        const dy = (hU - hD) * strength;
        const normal = new THREE.Vector3(dx, dy, 1).normalize();

        nImg.data[pIdx] = Math.round((normal.x * 0.5 + 0.5) * 255);
        nImg.data[pIdx + 1] = Math.round((normal.y * 0.5 + 0.5) * 255);
        nImg.data[pIdx + 2] = Math.round((normal.z * 0.5 + 0.5) * 255);
        nImg.data[pIdx + 3] = 255;

        // Roughness: glossy oceans/lowlands (0.28), matte craters/continents (0.82)
        const rough = Math.round(THREE.MathUtils.lerp(0.26, 0.84, contrast) * 255);
        rImg.data[pIdx] = rough;
        rImg.data[pIdx + 1] = rough;
        rImg.data[pIdx + 2] = rough;
        rImg.data[pIdx + 3] = 255;

        // Emissive veins on night-side
        const vein = veins[idx] ?? 0;
        const eStrength = variant === 'volcanic' ? vein * 1.25 : vein * 0.85;
        eImg.data[pIdx] = Math.round(
          THREE.MathUtils.clamp(emissiveTint.r * eStrength * 255, 0, 255),
        );
        eImg.data[pIdx + 1] = Math.round(
          THREE.MathUtils.clamp(emissiveTint.g * eStrength * 255, 0, 255),
        );
        eImg.data[pIdx + 2] = Math.round(
          THREE.MathUtils.clamp(emissiveTint.b * eStrength * 255, 0, 255),
        );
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

    // Horizontal & vertical diffraction spikes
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
 * Generates a cosmic nebula & solar-plasma texture for the inner central core.
 */
export function getCoreNebulaTexture(): THREE.CanvasTexture {
  if (coreNebulaTextureCache) return coreNebulaTextureCache;

  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#090d24');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#090d24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const blobs = [
      { x: 0.48, y: 0.5, r: 0.36, c1: 'rgba(249, 115, 22, 0.78)', c2: 'rgba(234, 88, 12, 0)' },
      { x: 0.56, y: 0.44, r: 0.3, c1: 'rgba(244, 114, 182, 0.62)', c2: 'rgba(168, 85, 247, 0)' },
      { x: 0.38, y: 0.54, r: 0.3, c1: 'rgba(56, 189, 248, 0.56)', c2: 'rgba(59, 130, 246, 0)' },
      { x: 0.5, y: 0.5, r: 0.18, c1: 'rgba(254, 243, 199, 0.92)', c2: 'rgba(255, 255, 255, 0)' },
    ];

    for (const b of blobs) {
      const rg = ctx.createRadialGradient(
        b.x * width,
        b.y * height,
        0,
        b.x * width,
        b.y * height,
        b.r * width,
      );
      rg.addColorStop(0, b.c1);
      rg.addColorStop(1, b.c2);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, width, height);
    }

    for (let i = 0; i < 160; i += 1) {
      const sx = seededNoise(i, 1, 91) * width;
      const sy = seededNoise(i, 2, 91) * height;
      const sr = 0.5 + seededNoise(i, 3, 91) * 1.4;
      const alpha = 0.45 + seededNoise(i, 4, 91) * 0.55;
      ctx.fillStyle = `rgba(254, 249, 195, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  coreNebulaTextureCache = new THREE.CanvasTexture(canvas);
  coreNebulaTextureCache.wrapS = THREE.RepeatWrapping;
  coreNebulaTextureCache.colorSpace = THREE.SRGBColorSpace;
  coreNebulaTextureCache.needsUpdate = true;
  return coreNebulaTextureCache;
}
