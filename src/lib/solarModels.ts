import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { CelestialBodyId } from '../types/portfolio';

export const SOLAR_SYSTEM_MODEL_URL = '/models/simple_solar_system_background/scene.gltf';

export interface NormalizedBodyAsset {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  extraGeometry?: THREE.BufferGeometry;
  extraMaterial?: THREE.Material;
}

type NormalizedAssetCache = Partial<Record<CelestialBodyId, NormalizedBodyAsset>>;

let cachedAssets: NormalizedAssetCache | null = null;
const scratchBox = new THREE.Box3();
const scratchSize = new THREE.Vector3();
const scratchCenter = new THREE.Vector3();

useGLTF.preload(SOLAR_SYSTEM_MODEL_URL);

const NODE_BY_ID: Record<CelestialBodyId, string> = {
  sun: 'Sun',
  mercury: 'Mercury',
  venus: 'Venus',
  earth: 'Earth',
  moon: 'Moon',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
};

function findFirstMesh(root: THREE.Object3D, nodeName: string): THREE.Mesh | null {
  const targetNode = root.getObjectByName(nodeName);
  if (!targetNode) return null;
  let found: THREE.Mesh | null = null;
  targetNode.traverse((child) => {
    if (!found && child instanceof THREE.Mesh) {
      found = child;
    }
  });
  return found;
}

function flipGeometryVerticallyAndWinding(geo: THREE.BufferGeometry): void {
  const posAttr = geo.getAttribute('position');
  if (posAttr) {
    for (let i = 0; i < posAttr.count; i += 1) {
      posAttr.setY(i, -posAttr.getY(i));
    }
    posAttr.needsUpdate = true;
  }

  const normAttr = geo.getAttribute('normal');
  if (normAttr) {
    for (let i = 0; i < normAttr.count; i += 1) {
      normAttr.setY(i, -normAttr.getY(i));
    }
    normAttr.needsUpdate = true;
  }

  const index = geo.getIndex();
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      index.setX(i + 1, c);
      index.setX(i + 2, b);
    }
    index.needsUpdate = true;
  }
}

function buildNormalizedGeometry(
  sourceGeometry: THREE.BufferGeometry,
  flipY = false,
  overrideHalfExtent?: number,
): { geometry: THREE.BufferGeometry; halfExtent: number } {
  const geo = sourceGeometry.clone();
  geo.computeBoundingBox();

  const box =
    geo.boundingBox ??
    scratchBox.setFromBufferAttribute(geo.getAttribute('position') as THREE.BufferAttribute);
  box.getCenter(scratchCenter);
  box.getSize(scratchSize);

  const halfExtent =
    overrideHalfExtent ?? Math.max(scratchSize.x, scratchSize.y, scratchSize.z) * 0.5;
  const invScale = halfExtent > 0 ? 1 / halfExtent : 1;

  geo.translate(-scratchCenter.x, -scratchCenter.y, -scratchCenter.z);
  geo.scale(invScale, invScale, invScale);

  if (flipY) {
    flipGeometryVerticallyAndWinding(geo);
  }

  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  return { geometry: geo, halfExtent };
}

function clonePreservedMaterial(
  source: THREE.Material | THREE.Material[],
  bodyId: CelestialBodyId,
  isRing = false,
): THREE.Material {
  const baseMat = Array.isArray(source) ? source[0] : source;
  if (!(baseMat instanceof THREE.MeshStandardMaterial)) {
    return baseMat ? baseMat.clone() : new THREE.MeshStandardMaterial();
  }

  const mat = baseMat.clone();
  if (mat.map) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.anisotropy = 4;
    mat.map.needsUpdate = true;
  }

  if (isRing) {
    // Ring_baseColor.png is RGB on black; map luminance/green channel controls clean ring alpha
    mat.alphaMap = mat.map;
    mat.transparent = true;
    mat.opacity = 0.94;
    mat.depthWrite = false;
    mat.side = THREE.DoubleSide;
    mat.roughness = 0.78;
    mat.metalness = 0.05;
    mat.emissive = new THREE.Color('#fde68a');
    mat.emissiveMap = mat.map;
    mat.emissiveIntensity = 0.28;
    return mat;
  }

  if (bodyId === 'sun') {
    mat.emissive = new THREE.Color('#fff2d6');
    mat.emissiveMap = mat.map;
    mat.emissiveIntensity = 1.35;
    mat.roughness = 0.35;
    mat.metalness = 0.0;
    return mat;
  }

  // Keep authentic baseColor textures while softening dark side slightly for space readability
  mat.side = THREE.FrontSide;
  mat.roughness = bodyId === 'earth' ? 0.68 : 0.84;
  mat.metalness = 0.06;
  mat.emissive = new THREE.Color('#ffffff');
  mat.emissiveMap = mat.map;
  mat.emissiveIntensity = 0.09;
  return mat;
}

function buildAllNormalizedAssets(scene: THREE.Group): NormalizedAssetCache {
  if (cachedAssets) return cachedAssets;

  const assets: NormalizedAssetCache = {};

  (Object.keys(NODE_BY_ID) as CelestialBodyId[]).forEach((bodyId) => {
    const nodeName = NODE_BY_ID[bodyId];
    const mesh = findFirstMesh(scene, nodeName);
    if (!mesh) {
      console.error(
        `[Digital Universe 2.0] Missing expected GLTF node "${nodeName}" for "${bodyId}".`,
      );
      return;
    }

    // Earth node in source glTF applies negative-Y scale so poles point North-up
    const needsYFlip = bodyId === 'earth';
    const { geometry, halfExtent } = buildNormalizedGeometry(mesh.geometry, needsYFlip);
    const material = clonePreservedMaterial(mesh.material, bodyId, false);

    const entry: NormalizedBodyAsset = { geometry, material };

    if (bodyId === 'saturn') {
      const ringMesh = findFirstMesh(scene, 'Ring');
      if (ringMesh) {
        const { geometry: ringGeo } = buildNormalizedGeometry(ringMesh.geometry, false, halfExtent);
        entry.extraGeometry = ringGeo;
        entry.extraMaterial = clonePreservedMaterial(ringMesh.material, bodyId, true);
      }
    }

    assets[bodyId] = entry;
  });

  cachedAssets = assets;
  return assets;
}

export function useSolarSystemModels(): NormalizedAssetCache {
  const gltf = useGLTF(SOLAR_SYSTEM_MODEL_URL);
  return useMemo(() => buildAllNormalizedAssets(gltf.scene), [gltf.scene]);
}

export function disposeSolarModelsCache(): void {
  if (cachedAssets) {
    Object.values(cachedAssets).forEach((asset) => {
      if (!asset) return;
      asset.geometry.dispose();
      if (asset.material instanceof THREE.MeshStandardMaterial) {
        asset.material.map?.dispose();
        asset.material.emissiveMap?.dispose();
        asset.material.alphaMap?.dispose();
      }
      asset.material.dispose();
      asset.extraGeometry?.dispose();
      if (asset.extraMaterial instanceof THREE.MeshStandardMaterial) {
        asset.extraMaterial.map?.dispose();
        asset.extraMaterial.emissiveMap?.dispose();
        asset.extraMaterial.alphaMap?.dispose();
      }
      asset.extraMaterial?.dispose();
    });
    cachedAssets = null;
  }
  useGLTF.clear(SOLAR_SYSTEM_MODEL_URL);
}
