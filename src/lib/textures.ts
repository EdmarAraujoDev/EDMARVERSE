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
let cloudTextureCache: THREE.CanvasTexture | null = null;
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
    v: 0.16 + seededNoise(i + 1, 13, seed) * 0.68,
    r: 0.016 + seededNoise(i + 1, 19, seed) * 0.036,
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
 * Generates realistic astronomical PBR textures per planet archetype:
 * - terrestrial: Earth-like oceans, continents, deserts, mountain ranges, polar ice caps, subtle city lights
 * - volcanic: Mars-like iron-oxide highlands, dark basaltic plains, canyons & impact craters
 * - nebula: Saturn/Jovian-like banded gas giant with turbulent storms and swirling vortex
 * - cryo: Neptune-like cobalt methane atmosphere with high-altitude white cirrus streaks
 */
export function getPlanetTextureBundle(
  variant: PlanetConfig['textureVariant'],
  primaryHex: string,
  secondaryHex: string,
  scale: 'low' | 'standard' = 'standard',
): PlanetTextureBundle {
  const key = `real-pbr-v3-${scale}-${variant}-${primaryHex}-${secondaryHex}`;
  const existing = bundleCache.get(key);
  if (existing) return existing;

  const width = scale === 'low' ? 256 : 384;
  const height = scale === 'low' ? 128 : 192;
  const seed = SEED_MAP[variant];
  const craters = buildCraters(seed + 41, variant === 'volcanic' ? 32 : 10);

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

      const warp = fbm(sx * 1.15 + sy * 0.45, sz * 1.15 + sy * 0.55, seed + 5, 4);
      const n = fbm(sx * 1.55 + warp * 1.45, sz * 1.55 + sy * 0.9 + warp * 1.2, seed, 5);
      const fine = fbm(sx * 3.8, sz * 3.8 + sy * 2.4, seed + 31, 3);
      const idx = y * width + x;

      if (variant === 'terrestrial') {
        // Continents vs oceans
        const land = THREE.MathUtils.smoothstep(n, 0.46, 0.54);
        const elevation = land * (0.25 + fine * 0.75);
        heights[idx] = elevation;
        masks[idx] = land;
        // Subtle coastal city-light specks on land
        const cityNoise = seededNoise(x * 0.7, y * 0.7, 107);
        nightGlow[idx] = land > 0.45 && land < 0.85 && cityNoise > 0.965 ? 0.85 : 0;
      } else if (variant === 'volcanic') {
        // Mars-like rocky craters & canyons
        const craterDelta = evaluateCraterDelta(u, v, craters) * sinPhi;
        const h = THREE.MathUtils.clamp(n * 0.78 + fine * 0.22 + craterDelta * 0.75, 0, 1);
        heights[idx] = h;
        masks[idx] = n;
        const ridge = 1 - Math.abs(fbm(sx * 2.4 + warp, sz * 2.4 + sy, seed + 19, 3) * 2 - 1);
        nightGlow[idx] = Math.pow(ridge, 9.0) * 0.42;
      } else if (variant === 'nebula') {
        // Banded Gas Giant with storm vortex
        const jetLat = v + (warp - 0.5) * 0.08 + (fine - 0.5) * 0.025;
        const bands =
          0.5 +
          0.28 * Math.sin(jetLat * Math.PI * 15) +
          0.14 * Math.cos(jetLat * Math.PI * 29) +
          0.08 * Math.sin(jetLat * Math.PI * 44);
        // Great Storm Oval near southern belt
        let du = Math.abs(u - 0.38);
        if (du > 0.5) du = 1 - du;
        const dv = (v - 0.6) * 2.2;
        const stormDist = Math.sqrt(du * du * 95 + dv * dv * 95);
        const storm = stormDist < 1 ? Math.pow(1 - stormDist, 1.5) : 0;

        heights[idx] = THREE.MathUtils.clamp(bands * 0.65 + fine * 0.2 + storm * 0.3, 0, 1);
        masks[idx] = storm;
        nightGlow[idx] = storm * 0.18;
      } else {
        // Cryo / Neptune-like ice giant with wispy methane cirrus streaks
        const jetLat = v + (warp - 0.5) * 0.055;
        const bands = 0.5 + 0.35 * Math.sin(jetLat * Math.PI * 11) + 0.15 * fine;
        const cirrus = Math.pow(
          THREE.MathUtils.clamp(fbm(sx * 1.1, sz * 3.8 + sy * 6.0, 88, 3), 0, 1),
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

    const deepOcean = new THREE.Color('#07234a');
    const shallowOcean = new THREE.Color('#0e528a');
    const lushLand = new THREE.Color('#2d6a4f');
    const aridLand = new THREE.Color('#9c7a4c');
    const snowCap = new THREE.Color('#e2eef8');

    const marsDark = new THREE.Color('#3d1a12');
    const marsRust = new THREE.Color('#b44823');
    const marsDust = new THREE.Color('#e08b55');

    const gasDeep = new THREE.Color('#23164a');
    const gasMid = new THREE.Color('#6b48a8');
    const gasCream = new THREE.Color('#c8b6e8');
    const gasStorm = new THREE.Color('#c95f94');

    const iceDeep = new THREE.Color('#0a2463');
    const iceMid = new THREE.Color('#1e64b8');
    const iceCirrus = new THREE.Color('#bde8f7');

    const strength = variant === 'terrestrial' || variant === 'volcanic' ? 3.8 : 1.4;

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
        let col = new THREE.Color();
        let roughVal = 0.6;

        if (variant === 'terrestrial') {
          if (m < 0.35) {
            col = deepOcean.clone().lerp(shallowOcean, m / 0.35);
            roughVal = 0.24;
          } else {
            const landT = (m - 0.35) / 0.65;
            col = lushLand.clone().lerp(aridLand, THREE.MathUtils.clamp(h * 1.2, 0, 1));
            if (h > 0.68) col.lerp(snowCap, (h - 0.68) * 2.2);
            roughVal = 0.72 + landT * 0.16;
          }
          // Polar ice caps
          if (polarFactor > 0.82) {
            const iceBlend = THREE.MathUtils.smoothstep(polarFactor, 0.82, 0.94);
            col.lerp(snowCap, iceBlend);
            roughVal = THREE.MathUtils.lerp(roughVal, 0.42, iceBlend);
          }
        } else if (variant === 'volcanic') {
          col = marsDark.clone().lerp(marsRust, THREE.MathUtils.smoothstep(h, 0.2, 0.62));
          if (h > 0.6) {
            col.lerp(marsDust, THREE.MathUtils.clamp((h - 0.6) * 2.2, 0, 0.9));
          }
          if (polarFactor > 0.88) {
            col.lerp(snowCap, (polarFactor - 0.88) * 6.5);
          }
          roughVal = THREE.MathUtils.lerp(0.88, 0.64, h);
        } else if (variant === 'nebula') {
          col = gasDeep.clone().lerp(gasMid, THREE.MathUtils.smoothstep(h, 0.22, 0.65));
          if (h > 0.62) col.lerp(gasCream, (h - 0.62) * 1.9);
          if (m > 0.05) col.lerp(gasStorm, THREE.MathUtils.clamp(m * 1.2, 0, 0.9));
          roughVal = 0.56;
        } else {
          col = iceDeep.clone().lerp(iceMid, THREE.MathUtils.smoothstep(h, 0.2, 0.72));
          if (m > 0.15) col.lerp(iceCirrus, THREE.MathUtils.clamp(m * 1.4, 0, 0.85));
          roughVal = 0.48;
        }

        aImg.data[pIdx] = Math.round(col.r * 255);
        aImg.data[pIdx + 1] = Math.round(col.g * 255);
        aImg.data[pIdx + 2] = Math.round(col.b * 255);
        aImg.data[pIdx + 3] = 255;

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

        const roughByte = Math.round(THREE.MathUtils.clamp(roughVal, 0.15, 0.95) * 255);
        rImg.data[pIdx] = roughByte;
        rImg.data[pIdx + 1] = roughByte;
        rImg.data[pIdx + 2] = roughByte;
        rImg.data[pIdx + 3] = 255;

        const glow = nightGlow[idx] ?? 0;
        const glowColor = variant === 'terrestrial' ? new THREE.Color('#fde68a') : col;
        eImg.data[pIdx] = Math.round(THREE.MathUtils.clamp(glowColor.r * glow * 255, 0, 255));
        eImg.data[pIdx + 1] = Math.round(THREE.MathUtils.clamp(glowColor.g * glow * 255, 0, 255));
        eImg.data[pIdx + 2] = Math.round(THREE.MathUtils.clamp(glowColor.b * glow * 255, 0, 255));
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

        const swirl = fbm(sx, sz + sy * 0.8, 131, 4);
        const clouds = fbm(sx * 1.8 + swirl * 1.4, sz * 1.8 + sy + swirl, 149, 4);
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

  cloudTextureCache?.dispose();
  cloudTextureCache = null;

  softParticleTexture?.dispose();
  softParticleTexture = null;

  starFlareTexture?.dispose();
  starFlareTexture = null;
}
