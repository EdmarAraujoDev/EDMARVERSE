import * as THREE from 'three';
import type { PlanetConfig } from '../types/portfolio';

const planetTextureCache = new Map<string, THREE.CanvasTexture>();
let softParticleTexture: THREE.CanvasTexture | null = null;
let ringTextureCache: THREE.CanvasTexture | null = null;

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
    frequency *= 2.05;
    amplitude *= 0.5;
  }
  return value;
}

/**
 * Generates and caches a procedural equirectangular planet surface texture.
 * Reuses textures across renders to conserve GPU memory.
 */
export function getPlanetSurfaceTexture(
  variant: PlanetConfig['textureVariant'],
  primaryHex: string,
  secondaryHex: string,
): THREE.CanvasTexture {
  const key = `${variant}-${primaryHex}-${secondaryHex}`;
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
    const secondary = new THREE.Color(secondaryHex);
    const highlight = primary.clone().lerp(new THREE.Color('#ffffff'), 0.48);

    const seedMap: Record<PlanetConfig['textureVariant'], number> = {
      terrestrial: 11,
      volcanic: 29,
      nebula: 53,
      cryo: 79,
    };
    const seed = seedMap[variant];

    for (let y = 0; y < height; y += 1) {
      const v = y / height;
      const latFactor = Math.sin(v * Math.PI);
      for (let x = 0; x < width; x += 1) {
        const u = x / width;
        // Wrap horizontally using seamless polar mapping approximation
        const nx = Math.cos(u * Math.PI * 2) * 2.2 + 3.0;
        const nz = Math.sin(u * Math.PI * 2) * 2.2 + 3.0;
        const ny = v * 4.4;

        let n = fbm(nx + ny * 0.35, nz + ny * 0.65, seed, 5);
        if (variant === 'nebula' || variant === 'cryo') {
          const band = Math.sin(v * 18 + n * 5.2) * 0.5 + 0.5;
          n = n * 0.68 + band * 0.32;
        }
        if (variant === 'volcanic') {
          const ridge = 1 - Math.abs(n * 2 - 1);
          n = n * 0.55 + Math.pow(ridge, 2.2) * 0.45;
        }

        const c = secondary.clone().lerp(primary, THREE.MathUtils.clamp(n * 1.25, 0, 1));
        if (n > 0.66) {
          c.lerp(highlight, THREE.MathUtils.clamp((n - 0.66) * 2.4, 0, 0.85));
        }

        // Subtle polar ice/glow shading
        const polarBoost = (1 - latFactor) * 0.16;
        c.lerp(highlight, polarBoost);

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
 * Generates a soft radial glow texture for stars, dust particles, and solar corona sprites.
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
    gradient.addColorStop(0.22, 'rgba(255, 255, 255, 0.82)');
    gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.22)');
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
