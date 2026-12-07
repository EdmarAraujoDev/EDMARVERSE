import * as THREE from 'three';
import type { PlanetConfig } from '../types/portfolio';

const planetTextureCache = new Map<string, THREE.CanvasTexture>();
const planetBumpCache = new Map<string, THREE.CanvasTexture>();
let softParticleTexture: THREE.CanvasTexture | null = null;
let ringTextureCache: THREE.CanvasTexture | null = null;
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

/**
 * Generates and caches a high-contrast procedural equirectangular planet surface texture.
 */
export function getPlanetSurfaceTexture(
  variant: PlanetConfig['textureVariant'],
  primaryHex: string,
  secondaryHex: string,
): THREE.CanvasTexture {
  const key = `v2-${variant}-${primaryHex}-${secondaryHex}`;
  const existing = planetTextureCache.get(key);
  if (existing) return existing;

  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;
    const primary = new THREE.Color(primaryHex);
    const secondary = new THREE.Color(secondaryHex).lerp(new THREE.Color('#020617'), 0.45);
    const highlight = primary.clone().lerp(new THREE.Color('#e0f2fe'), 0.55);
    const seed = SEED_MAP[variant];

    for (let y = 0; y < height; y += 1) {
      const v = y / height;
      const latFactor = Math.sin(v * Math.PI);
      for (let x = 0; x < width; x += 1) {
        const u = x / width;
        const nx = Math.cos(u * Math.PI * 2) * 2.4 + 3.2;
        const nz = Math.sin(u * Math.PI * 2) * 2.4 + 3.2;
        const ny = v * 4.8;

        const warp = fbm(nx * 1.1, nz * 1.1 + ny * 0.5, seed + 5, 4);
        let n = fbm(nx * 1.45 + warp * 1.65, nz * 1.45 + ny * 0.95 + warp * 1.35, seed, 5);

        if (variant === 'nebula' || variant === 'cryo') {
          const band = Math.sin(v * 24 + n * 7.5) * 0.5 + 0.5;
          n = n * 0.58 + band * 0.42;
        }
        if (variant === 'volcanic') {
          const ridge = 1 - Math.abs(n * 2 - 1);
          n = n * 0.42 + Math.pow(ridge, 2.8) * 0.58;
        }

        // Boost contrast so surface formations (continents, craters, ridges, bands) pop clearly
        const contrast = THREE.MathUtils.smoothstep(n, 0.34, 0.72);
        const c = secondary.clone().lerp(primary, contrast);
        if (contrast > 0.65) {
          c.lerp(highlight, THREE.MathUtils.clamp((contrast - 0.65) * 2.2, 0, 0.9));
        }
        c.lerp(highlight, (1 - latFactor) * 0.16);

        const idx = (y * width + x) * 4;
        data[idx] = Math.round(c.r * 255);
        data[idx + 1] = Math.round(c.g * 255);
        data[idx + 2] = Math.round(c.b * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  planetTextureCache.set(key, texture);
  return texture;
}

/**
 * Generates and caches a grayscale bump/elevation map for planet surface micro-relief.
 */
export function getPlanetBumpTexture(variant: PlanetConfig['textureVariant']): THREE.CanvasTexture {
  const existing = planetBumpCache.get(variant);
  if (existing) return existing;

  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;
    const seed = SEED_MAP[variant] + 101;

    for (let y = 0; y < height; y += 1) {
      const v = y / height;
      for (let x = 0; x < width; x += 1) {
        const u = x / width;
        const nx = Math.cos(u * Math.PI * 2) * 3.0 + 4.0;
        const nz = Math.sin(u * Math.PI * 2) * 3.0 + 4.0;
        const ny = v * 6.0;
        const n = fbm(nx + ny * 0.3, nz + ny * 0.6, seed, 5);
        const val = Math.round(THREE.MathUtils.clamp(n * 255, 0, 255));
        const idx = (y * width + x) * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  planetBumpCache.set(variant, texture);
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
    gradient.addColorStop(0.18, 'rgba(255, 255, 255, 0.85)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.24)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  softParticleTexture = new THREE.CanvasTexture(canvas);
  softParticleTexture.needsUpdate = true;
  return softParticleTexture;
}

/**
 * Generates a radial concentric texture for planetary rings.
 */
export function getPlanetaryRingTexture(): THREE.CanvasTexture {
  if (ringTextureCache) return ringTextureCache;

  const width = 256;
  const height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    for (let x = 0; x < width; x += 1) {
      const t = x / width;
      const edgeFade = Math.sin(t * Math.PI);
      const bands = 0.55 + 0.45 * Math.sin(t * 42) * Math.cos(t * 17);
      const alpha = THREE.MathUtils.clamp(edgeFade * bands * 0.85, 0, 1);
      ctx.fillStyle = `rgba(216, 180, 254, ${alpha.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, height);
    }
  }

  ringTextureCache = new THREE.CanvasTexture(canvas);
  ringTextureCache.needsUpdate = true;
  return ringTextureCache;
}

/**
 * Generates a rich cosmic nebula & solar-plasma texture for the inner central core.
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
    grad.addColorStop(0, '#020617');
    grad.addColorStop(0.5, '#0c183c');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const blobs = [
      { x: 0.48, y: 0.5, r: 0.34, c1: 'rgba(244, 114, 182, 0.72)', c2: 'rgba(168, 85, 247, 0)' },
      { x: 0.56, y: 0.45, r: 0.28, c1: 'rgba(251, 146, 60, 0.55)', c2: 'rgba(249, 115, 22, 0)' },
      { x: 0.4, y: 0.54, r: 0.3, c1: 'rgba(56, 189, 248, 0.58)', c2: 'rgba(59, 130, 246, 0)' },
      { x: 0.5, y: 0.5, r: 0.16, c1: 'rgba(255, 255, 255, 0.85)', c2: 'rgba(255, 255, 255, 0)' },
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

    // Crisp internal star cluster specks
    for (let i = 0; i < 180; i += 1) {
      const sx = seededNoise(i, 1, 91) * width;
      const sy = seededNoise(i, 2, 91) * height;
      const sr = 0.5 + seededNoise(i, 3, 91) * 1.4;
      const alpha = 0.45 + seededNoise(i, 4, 91) * 0.55;
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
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
