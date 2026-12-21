import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const shipCache = new Map<string, THREE.Group>();
const inflightLoads = new Map<string, Promise<THREE.Group>>();
const gltfLoader = new GLTFLoader();

const _normBox = new THREE.Box3();
const _normSize = new THREE.Vector3();
const _normCenter = new THREE.Vector3();

/**
 * Normalizes any loaded GLTF/GLB ship hierarchy to center its pivot at (0,0,0),
 * scale its largest axis to targetLength, and disable shadows on all inner meshes.
 */
export function normalizeShipGroup(
  sourceScene: THREE.Object3D,
  targetLength: number,
  rotationOffsetY = 0,
  rotationOffsetX = 0,
  rotationOffsetZ = 0,
): THREE.Group {
  const clone = sourceScene.clone(true);

  clone.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.frustumCulled = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          if (m.map) {
            m.map.colorSpace = THREE.SRGBColorSpace;
            m.map.anisotropy = Math.min(m.map.anisotropy || 4, 4);
          }
          if (m.normalMap) m.normalMap.anisotropy = Math.min(m.normalMap.anisotropy || 4, 4);
          if (m.roughnessMap) {
            m.roughnessMap.anisotropy = Math.min(m.roughnessMap.anisotropy || 4, 4);
          }
          if (m.metalnessMap) {
            m.metalnessMap.anisotropy = Math.min(m.metalnessMap.anisotropy || 4, 4);
          }
        }
      });
    }
  });

  clone.updateMatrixWorld(true);
  _normBox.setFromObject(clone);
  _normBox.getSize(_normSize);
  _normBox.getCenter(_normCenter);

  const maxDim = Math.max(_normSize.x, _normSize.y, _normSize.z, 0.001);
  const uniformScale = targetLength / maxDim;

  clone.position.set(
    -_normCenter.x * uniformScale,
    -_normCenter.y * uniformScale,
    -_normCenter.z * uniformScale,
  );
  clone.scale.setScalar(uniformScale);

  const orientedWrapper = new THREE.Group();
  orientedWrapper.rotation.set(rotationOffsetX, rotationOffsetY, rotationOffsetZ, 'YXZ');
  orientedWrapper.add(clone);
  return orientedWrapper;
}

export function getCachedShipModel(shipId: string): THREE.Group | undefined {
  return shipCache.get(shipId);
}

/**
 * Lazily loads a .glb ship model on demand, normalizes via Box3, and caches it in memory.
 */
export function loadShipModelLazy(
  shipId: string,
  modelUrl: string,
  targetLength: number,
  rotationOffsetY = 0,
  rotationOffsetX = 0,
  rotationOffsetZ = 0,
): Promise<THREE.Group> {
  const cached = shipCache.get(shipId);
  if (cached) {
    return Promise.resolve(cached);
  }

  const inflight = inflightLoads.get(shipId);
  if (inflight) {
    return inflight;
  }

  const promise = new Promise<THREE.Group>((resolve, reject) => {
    gltfLoader.load(
      modelUrl,
      (gltf) => {
        const normalized = normalizeShipGroup(
          gltf.scene,
          targetLength,
          rotationOffsetY,
          rotationOffsetX,
          rotationOffsetZ,
        );
        shipCache.set(shipId, normalized);
        inflightLoads.delete(shipId);
        resolve(normalized);
      },
      undefined,
      (error) => {
        inflightLoads.delete(shipId);
        reject(error instanceof Error ? error : new Error(`Failed loading ship model: ${modelUrl}`));
      },
    );
  });

  inflightLoads.set(shipId, promise);
  return promise;
}

export function applyWireframeToShipGroup(group: THREE.Object3D | null | undefined, enabled: boolean) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m && 'wireframe' in m) {
          (m as THREE.MeshStandardMaterial).wireframe = enabled;
        }
      });
    }
  });
}

export function clearExternalShipCache(): void {
  shipCache.forEach((group, id) => {
    if (id === 'mini-rocket') return;
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.map?.dispose();
            m.normalMap?.dispose();
            m.roughnessMap?.dispose();
            m.metalnessMap?.dispose();
          }
          m?.dispose();
        });
      }
    });
  });
  shipCache.clear();
  inflightLoads.clear();
}
