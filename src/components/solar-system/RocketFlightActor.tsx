import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { celestialBodiesData, celestialBodiesMap } from '../../data/celestialBodies';
import { technologiesData } from '../../data/technologies';
import type { CelestialBodyId, Locale } from '../../types/portfolio';
import { spaceAudio } from '../../audio/spaceAudio';
import type { FlightHudDomRefs } from './FlightFighterHud';
import type { TouchFlightInputState } from './MobileFlightControls';

export const MINI_ROCKET_MODEL_URL = '/models/mini-rocket/scene.gltf';

const TARGET_ROCKET_LENGTH = 0.16;
const MAX_SYSTEM_RADIUS = 36;
const SAFE_SPAWN = new THREE.Vector3(0, 1.05, 9.2);

const TARGET_LOCK_NDC_RADIUS_SQ = 0.35 * 0.35;
const CRUISE_MAX_SPEED = 3.9;
const BOOST_MAX_SPEED = 7.2;

// 40% slower angular speed from 2.2 -> 1.32 rad/s with smooth delta damping
const MAX_YAW_RATE = 1.32;
const ROCKET_COLLISION_RADIUS = 0.11;

const LASER_POOL_SIZE = 12;
const LASER_COOLDOWN_MS = 160;
const LASER_SPEED = 36;
const LASER_MAX_RANGE = 28;
const LASER_HIT_RADIUS_SQ = 0.72 * 0.72;
const LASER_METEOR_PAD = 0.24;
const ROCKET_COLLECT_RADIUS_SQ = 0.85 * 0.85;

const METEOR_COUNT = 20;
const METEOR_MIN_SUN_SQ = 5.2 * 5.2;
const METEOR_WRAP_RADIUS = MAX_SYSTEM_RADIUS - 1.0;

const EXPLOSION_FRAGMENTS = 14;
const EXPLOSION_TOTAL_DURATION = 1.5;
const INVULNERABILITY_DURATION = 1.5;

// Module-level pre-allocated math scratch objects (zero GC allocations inside useFrame)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _desiredVel = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 0, 0);
const _diff = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _toBody = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _mat4 = new THREE.Matrix4();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _zeroVec = new THREE.Vector3(0, 0, 0);
const _scaleOne = new THREE.Vector3(1, 1, 1);
const _scaleZero = new THREE.Vector3(0, 0, 0);

export interface CollectibleTechItem {
  id: string;
  name: string;
  color: string;
  pos: THREE.Vector3;
  collected: boolean;
}

const COLLECTIBLE_TECH_IDS = [
  'javascript',
  'typescript',
  'python',
  'java',
  'nodejs',
  'sql',
  'mysql',
  'html5',
  'css3',
  'git',
  'docker',
  'linux',
] as const;

interface RocketFlightActorProps {
  active: boolean;
  locale: Locale;
  isMobile: boolean;
  isTouchFlight?: boolean;
  prefersReducedMotion: boolean;
  bodyPositionsRef: React.MutableRefObject<Record<CelestialBodyId, THREE.Vector3>>;
  resetFlightTrigger: number;
  collectedTechIds: string[];
  flightHudRefs?: MutableRefObject<FlightHudDomRefs>;
  touchInputRef?: MutableRefObject<TouchFlightInputState>;
  onCollectTechnology: (tech: { id: string; name: string; color: string }) => void;
  onNearestBodyChange: (bodyId: CelestialBodyId | null) => void;
  onLockedTargetChange?: (bodyId: CelestialBodyId | null) => void;
  onBoundaryWarningChange: (atBoundary: boolean) => void;
  onExploreNearest: (bodyId: CelestialBodyId) => void;
  onExitFlight: () => void;
}

interface FlightInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  boost: boolean;
  fire: boolean;
}

interface LaserSlot {
  active: boolean;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  quat: THREE.Quaternion;
  traveled: number;
}

function deterministicRand(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function RocketFlightActor({
  active,
  locale,
  isMobile,
  isTouchFlight = false,
  prefersReducedMotion,
  bodyPositionsRef,
  resetFlightTrigger,
  collectedTechIds,
  flightHudRefs,
  touchInputRef,
  onCollectTechnology,
  onNearestBodyChange,
  onLockedTargetChange,
  onBoundaryWarningChange,
  onExploreNearest,
  onExitFlight,
}: RocketFlightActorProps) {
  const gltf = useGLTF(MINI_ROCKET_MODEL_URL);
  const { camera, gl } = useThree();

  const rocketRootRef = useRef<THREE.Group>(null);
  const thrusterConeRef = useRef<THREE.Mesh>(null);
  const thrusterMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const laserInstancedRef = useRef<THREE.InstancedMesh>(null);
  const collectibleInstancedRef = useRef<THREE.InstancedMesh>(null);
  const meteorsInstancedRef = useRef<THREE.InstancedMesh>(null);
  const explosionGroupRef = useRef<THREE.Group>(null);
  const flashMeshRef = useRef<THREE.Mesh>(null);
  const fragInstancedRef = useRef<THREE.InstancedMesh>(null);

  const keysRef = useRef<FlightInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false,
    fire: false,
  });

  const lastFireTimeRef = useRef(0);
  const physicsRef = useRef({
    pos: SAFE_SPAWN.clone(),
    vel: new THREE.Vector3(),
    yaw: 0,
    yawVel: 0,
    pitch: 0,
    bank: 0,
    nearestId: null as CelestialBodyId | null,
    lockedId: null as CelestialBodyId | null,
    atBoundary: false,
    crystalSpin: 0,
    lastHudTime: 0,
    lockScreenX: 0,
    lockScreenY: 0,
    lockVisible: false,
    lastSpeedStr: '',
    lastRpmStr: '',
    lastLockStr: '',
    exploding: false,
    explosionTimer: 0,
    miniFlashTimer: 0,
    invulnTimer: 0,
  });

  // Pre-allocated fixed pool of 12 lasers (1 single InstancedMesh draw call)
  const laserPoolRef = useRef<LaserSlot[]>(
    Array.from({ length: LASER_POOL_SIZE }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      dir: new THREE.Vector3(0, 0, -1),
      quat: new THREE.Quaternion(),
      traveled: 0,
    })),
  );

  const { laserGeo, laserMat } = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.007, 0.007, 0.42, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { laserGeo: geo, laserMat: mat };
  }, []);

  // Pre-allocated meteor typed arrays (20 meteors in 1 InstancedMesh draw call)
  const meteorsData = useMemo(() => {
    const px = new Float32Array(METEOR_COUNT);
    const py = new Float32Array(METEOR_COUNT);
    const pz = new Float32Array(METEOR_COUNT);
    const vx = new Float32Array(METEOR_COUNT);
    const vy = new Float32Array(METEOR_COUNT);
    const vz = new Float32Array(METEOR_COUNT);
    const rx = new Float32Array(METEOR_COUNT);
    const ry = new Float32Array(METEOR_COUNT);
    const vrx = new Float32Array(METEOR_COUNT);
    const vry = new Float32Array(METEOR_COUNT);
    const scale = new Float32Array(METEOR_COUNT);

    for (let i = 0; i < METEOR_COUNT; i += 1) {
      const angle = (i / METEOR_COUNT) * Math.PI * 2 + deterministicRand(i + 1) * 0.4;
      let dist = 7.2 + deterministicRand(i + 31) * 23.0;
      let x = Math.cos(angle) * dist;
      const y = (deterministicRand(i + 67) - 0.5) * 6.4;
      let z = Math.sin(angle) * dist;

      // Ensure clear of initial SAFE_SPAWN (0, 1.05, 9.2)
      if ((x - SAFE_SPAWN.x) ** 2 + (z - SAFE_SPAWN.z) ** 2 < 12) {
        dist += 5.5;
        x = Math.cos(angle) * dist;
        z = Math.sin(angle) * dist;
      }

      const moveAngle = angle + Math.PI * 0.55 + (deterministicRand(i + 101) - 0.5) * 0.8;
      const speed = 1.05 + deterministicRand(i + 149) * 1.55;

      px[i] = x;
      py[i] = y;
      pz[i] = z;
      vx[i] = Math.cos(moveAngle) * speed;
      vy[i] = (deterministicRand(i + 191) - 0.5) * 0.25;
      vz[i] = Math.sin(moveAngle) * speed;
      rx[i] = deterministicRand(i + 211) * Math.PI;
      ry[i] = deterministicRand(i + 241) * Math.PI;
      vrx[i] = 0.4 + deterministicRand(i + 271) * 1.1;
      vry[i] = 0.4 + deterministicRand(i + 307) * 1.1;
      scale[i] = 0.14 + deterministicRand(i + 353) * 0.26;
    }

    const geo = new THREE.DodecahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x8b857c,
      roughness: 0.9,
      metalness: 0.1,
    });

    return { px, py, pz, vx, vy, vz, rx, ry, vrx, vry, scale, geo, mat };
  }, []);

  // Pre-allocated pooled explosion sphere + 14 low-poly fragments (zero runtime allocation)
  const explosionPool = useMemo(() => {
    const flashGeo = new THREE.SphereGeometry(1, 12, 12);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xff7a00,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fragGeo = new THREE.TetrahedronGeometry(0.15, 0);
    const fragMat = new THREE.MeshBasicMaterial({ color: 0xffaa33 });

    const dirs = new Float32Array(EXPLOSION_FRAGMENTS * 3);
    const speeds = new Float32Array(EXPLOSION_FRAGMENTS);
    const tmpDir = new THREE.Vector3();

    for (let i = 0; i < EXPLOSION_FRAGMENTS; i += 1) {
      const theta = (i / EXPLOSION_FRAGMENTS) * Math.PI * 2 + deterministicRand(i + 401) * 0.5;
      const phi = (deterministicRand(i + 433) - 0.5) * Math.PI * 0.85;
      tmpDir
        .set(Math.cos(phi) * Math.cos(theta), Math.sin(phi), Math.cos(phi) * Math.sin(theta))
        .normalize();
      dirs[i * 3] = tmpDir.x;
      dirs[i * 3 + 1] = tmpDir.y;
      dirs[i * 3 + 2] = tmpDir.z;
      speeds[i] = 1.6 + deterministicRand(i + 479) * 2.4;
    }

    return { flashGeo, flashMat, fragGeo, fragMat, dirs, speeds };
  }, []);

  // Build 12 real technology collectibles positioned safely between orbital lanes
  const collectiblesRef = useRef<CollectibleTechItem[]>([]);
  const { crystalGeo, crystalMat } = useMemo(() => {
    const techMap = new Map(technologiesData.map((t) => [t.id, t]));
    const safeLaneRadii = [4.65, 6.45, 8.5, 10.85, 13.5, 16.4, 18.9, 5.9, 9.9, 12.9, 15.8, 18.1];

    collectiblesRef.current = COLLECTIBLE_TECH_IDS.map((id, idx) => {
      const tech = techMap.get(id);
      const laneR = safeLaneRadii[idx % safeLaneRadii.length] ?? 8.5;
      const angle = (idx / COLLECTIBLE_TECH_IDS.length) * Math.PI * 2 + 0.35;
      const y = ((idx % 3) - 1) * 0.95;
      return {
        id,
        name: tech?.name ?? id,
        color: tech?.color ?? '#38bdf8',
        pos: new THREE.Vector3(Math.cos(angle) * laneR, y, Math.sin(angle) * laneR * 0.9),
        collected: false,
      };
    });

    const geo = new THREE.OctahedronGeometry(0.24, 0);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    return { crystalGeo: geo, crystalMat: mat };
  }, []);

  // Sync already-collected items if Flight Mode is toggled off and back on
  useEffect(() => {
    const collectedSet = new Set(collectedTechIds);
    collectiblesRef.current.forEach((c) => {
      c.collected = collectedSet.has(c.id);
    });
  }, [collectedTechIds]);

  // Initialize collectible colors & dynamic meteor buffer usage once on mount
  useEffect(() => {
    const inst = collectibleInstancedRef.current;
    if (inst) {
      const tmpCol = new THREE.Color();
      collectiblesRef.current.forEach((item, idx) => {
        tmpCol.set(item.color);
        inst.setColorAt(idx, tmpCol);
      });
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }

    const metInst = meteorsInstancedRef.current;
    if (metInst) {
      metInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      metInst.count = isMobile ? 10 : METEOR_COUNT;
    }
    const fragInst = fragInstancedRef.current;
    if (fragInst) {
      fragInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
  }, [isMobile]);

  useEffect(() => {
    if (meteorsInstancedRef.current) {
      meteorsInstancedRef.current.count = isMobile ? 10 : METEOR_COUNT;
    }
  }, [isMobile]);

  const thrusterConeGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.012, 0.08, 10);
    geo.translate(0, 0.04, 0);
    return geo;
  }, []);

  // Normalize MiniRocket glTF hierarchy once
  const normalizedCraft = useMemo(() => {
    const clone = gltf.scene.clone(true);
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

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const uniformScale = TARGET_ROCKET_LENGTH / maxDim;

    clone.position.set(
      -center.x * uniformScale,
      -center.y * uniformScale,
      -center.z * uniformScale,
    );
    clone.scale.setScalar(uniformScale);

    const orientedWrapper = new THREE.Group();
    orientedWrapper.rotation.y = Math.PI / 2;
    orientedWrapper.add(clone);

    return orientedWrapper;
  }, [gltf.scene]);

  useEffect(() => {
    const thrusterMat = thrusterMatRef.current;
    return () => {
      normalizedCraft.traverse((obj) => {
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
      thrusterConeGeo.dispose();
      thrusterMat?.dispose();
      laserGeo.dispose();
      laserMat.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      meteorsData.geo.dispose();
      meteorsData.mat.dispose();
      explosionPool.flashGeo.dispose();
      explosionPool.flashMat.dispose();
      explosionPool.fragGeo.dispose();
      explosionPool.fragMat.dispose();
      useGLTF.clear(MINI_ROCKET_MODEL_URL);
    };
  }, [
    normalizedCraft,
    thrusterConeGeo,
    laserGeo,
    laserMat,
    crystalGeo,
    crystalMat,
    meteorsData,
    explosionPool,
  ]);

  const fireLaserFromPool = () => {
    if (physicsRef.current.exploding) return;
    const now = performance.now();
    if (now - lastFireTimeRef.current < LASER_COOLDOWN_MS) return;

    const pool = laserPoolRef.current;
    for (let i = 0; i < pool.length; i += 1) {
      const slot = pool[i];
      if (!slot || slot.active) continue;

      const phys = physicsRef.current;
      _euler.set(phys.pitch, phys.yaw, phys.bank, 'YXZ');
      _quat.setFromEuler(_euler);
      _v1.set(0, 0, -1).applyQuaternion(_quat).normalize();

      slot.active = true;
      slot.dir.copy(_v1);
      slot.pos.copy(phys.pos).addScaledVector(_v1, 0.18);
      slot.quat.copy(_quat);
      slot.traveled = 0;
      lastFireTimeRef.current = now;
      spaceAudio.playLaser();
      return;
    }
  };

  const resetPositionSafe = () => {
    const phys = physicsRef.current;
    phys.pos.copy(SAFE_SPAWN);
    phys.vel.set(0, 0, 0);
    // Offset initial touch auto-cruise heading past solar corona so mobile flight starts with a safe flyby
    phys.yaw = isTouchFlight ? -0.36 : 0;
    phys.yawVel = 0;
    phys.pitch = 0;
    phys.bank = 0;
    phys.exploding = false;
    phys.explosionTimer = 0;
    phys.miniFlashTimer = 0;
    if (phys.atBoundary) {
      phys.atBoundary = false;
      onBoundaryWarningChange(false);
    }
    if (rocketRootRef.current) {
      rocketRootRef.current.visible = true;
      rocketRootRef.current.position.copy(phys.pos);
      rocketRootRef.current.rotation.set(0, 0, 0);
    }
    if (explosionGroupRef.current) {
      explosionGroupRef.current.visible = false;
    }
    const hud = flightHudRefs?.current;
    if (hud?.impactBanner) {
      hud.impactBanner.style.opacity = '0';
    }
    _currentLookAt.copy(phys.pos);

    const pool = laserPoolRef.current;
    for (let i = 0; i < pool.length; i += 1) {
      if (pool[i]) pool[i]!.active = false;
    }
  };

  const triggerCrashExplosion = (impactPos: THREE.Vector3) => {
    const phys = physicsRef.current;
    if (phys.exploding || phys.invulnTimer > 0) return;
    phys.exploding = true;
    phys.explosionTimer = 0;
    phys.miniFlashTimer = 0;
    phys.vel.set(0, 0, 0);
    phys.yawVel = 0;
    if (rocketRootRef.current) {
      rocketRootRef.current.visible = false;
    }
    if (explosionGroupRef.current) {
      explosionGroupRef.current.position.copy(impactPos);
      explosionGroupRef.current.visible = true;
    }
    if (flashMeshRef.current) {
      flashMeshRef.current.visible = true;
      flashMeshRef.current.scale.setScalar(0.15);
    }
    explosionPool.flashMat.opacity = 1;
    if (fragInstancedRef.current) {
      fragInstancedRef.current.visible = true;
    }
    const hud = flightHudRefs?.current;
    if (hud?.impactBanner) {
      hud.impactBanner.style.opacity = '1';
    }
    spaceAudio.playExplosion();
  };

  useEffect(() => {
    if (!active) return;
    resetPositionSafe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, resetFlightTrigger]);

  // Adjust camera near-plane (0.05) & cinematic FOV (65 deg) while Flight Mode is active
  useEffect(() => {
    if (!active || !(camera instanceof THREE.PerspectiveCamera)) return;
    const prevNear = camera.near;
    const prevFov = camera.fov;
    camera.near = 0.05;
    camera.fov = 65;
    camera.updateProjectionMatrix();

    return () => {
      camera.near = prevNear;
      camera.fov = prevFov;
      camera.updateProjectionMatrix();
    };
  }, [active, camera]);

  // Keyboard + Canvas left-click fire listeners
  useEffect(() => {
    if (!active) {
      spaceAudio.silenceEngine();
      if (physicsRef.current.lockedId !== null) {
        physicsRef.current.lockedId = null;
        onLockedTargetChange?.(null);
      }
      if (physicsRef.current.nearestId !== null) {
        physicsRef.current.nearestId = null;
        onNearestBodyChange(null);
      }
      if (physicsRef.current.atBoundary) {
        physicsRef.current.atBoundary = false;
        onBoundaryWarningChange(false);
      }
      if (explosionGroupRef.current) {
        explosionGroupRef.current.visible = false;
      }
      const hud = flightHudRefs?.current;
      if (hud?.lockBox) {
        hud.lockBox.style.opacity = '0';
      }
      if (hud?.impactBanner) {
        hud.impactBanner.style.opacity = '0';
      }
      physicsRef.current.lockVisible = false;
      physicsRef.current.exploding = false;
      physicsRef.current.lastSpeedStr = '';
      physicsRef.current.lastRpmStr = '';
      physicsRef.current.lastLockStr = '';
      return;
    }

    const domEl = gl.domElement;

    const updateKey = (code: string, pressed: boolean): boolean => {
      const k = keysRef.current;
      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          k.forward = pressed;
          return true;
        case 'KeyS':
        case 'ArrowDown':
          k.backward = pressed;
          return true;
        case 'KeyA':
        case 'ArrowLeft':
          k.left = pressed;
          return true;
        case 'KeyD':
        case 'ArrowRight':
          k.right = pressed;
          return true;
        case 'Space':
        case 'KeyE':
          k.up = pressed;
          return true;
        case 'ControlLeft':
        case 'ControlRight':
        case 'KeyQ':
          k.down = pressed;
          return true;
        case 'ShiftLeft':
        case 'ShiftRight':
          k.boost = pressed;
          return true;
        case 'KeyX':
          k.fire = pressed;
          return true;
        default:
          return false;
      }
    };

    const clearKeys = () => {
      keysRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        up: false,
        down: false,
        boost: false,
        fire: false,
      };
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (event.code === 'Escape') {
        event.preventDefault();
        onExitFlight();
        return;
      }
      if (event.code === 'KeyR') {
        event.preventDefault();
        resetPositionSafe();
        return;
      }
      if (event.code === 'KeyF' || event.code === 'Enter') {
        const targetBody = physicsRef.current.lockedId ?? physicsRef.current.nearestId;
        if (targetBody) {
          event.preventDefault();
          onExploreNearest(targetBody);
        }
        return;
      }

      if (event.code === 'KeyX') {
        event.preventDefault();
        keysRef.current.fire = true;
        fireLaserFromPool();
        return;
      }

      if (updateKey(event.code, true)) {
        event.preventDefault();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      updateKey(event.code, false);
    };

    const onCanvasPointerDown = (event: PointerEvent) => {
      if (event.button === 0 && event.target === domEl) {
        keysRef.current.fire = true;
        fireLaserFromPool();
      }
    };

    const onCanvasPointerUp = () => {
      keysRef.current.fire = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    domEl.addEventListener('pointerdown', onCanvasPointerDown);
    window.addEventListener('pointerup', onCanvasPointerUp);

    return () => {
      clearKeys();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      domEl.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('pointerup', onCanvasPointerUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, gl, onExitFlight, onExploreNearest]);

  // Single-loop flight physics, explosion pool, meteors, lasers, collectibles & Fighter HUD (Zero GC)
  useFrame((_, rawDelta) => {
    // Early-return outside Flight Mode: zero CPU cost during normal 3D overview
    if (!active || !rocketRootRef.current) return;

    const delta = Math.min(rawDelta, 0.05);
    const phys = physicsRef.current;
    const keys = keysRef.current;

    const activeMeteorCount = isMobile ? 10 : METEOR_COUNT;
    const touch = touchInputRef?.current;
    const isBoost = keys.boost || Boolean(touch?.turbo);

    if (touch?.firePending) {
      touch.firePending = false;
      if (!phys.exploding) {
        fireLaserFromPool();
      }
    }

    if (phys.invulnTimer > 0) {
      phys.invulnTimer = Math.max(0, phys.invulnTimer - delta);
    }

    // Active explosion sequence (0.0s -> 1.5s)
    if (phys.exploding) {
      phys.explosionTimer += delta;
      const t = phys.explosionTimer;

      // 0.0s -> 0.4s: additive flash expansion & fade
      if (flashMeshRef.current) {
        if (t <= 0.4) {
          const ft = t / 0.4;
          flashMeshRef.current.visible = true;
          flashMeshRef.current.scale.setScalar(0.15 + ft * 1.35);
          explosionPool.flashMat.opacity = Math.max(0, 1 - ft);
        } else {
          flashMeshRef.current.visible = false;
        }
      }

      // 0.0s -> 1.0s: 14 low-poly fragments burst outward & shrink to 0
      const fragInst = fragInstancedRef.current;
      if (fragInst) {
        if (t <= 1.0) {
          const ft = t / 1.0;
          const s = Math.max(0.001, 1 - ft);
          for (let i = 0; i < EXPLOSION_FRAGMENTS; i += 1) {
            const spd = explosionPool.speeds[i] ?? 2;
            const dIdx = i * 3;
            _v1.set(
              (explosionPool.dirs[dIdx] ?? 0) * spd * t,
              (explosionPool.dirs[dIdx + 1] ?? 0) * spd * t,
              (explosionPool.dirs[dIdx + 2] ?? 0) * spd * t,
            );
            _euler.set(t * 5 + i, t * 6 + i * 0.7, 0);
            _quat.setFromEuler(_euler);
            _scaleVec.setScalar(s);
            _mat4.compose(_v1, _quat, _scaleVec);
            fragInst.setMatrixAt(i, _mat4);
          }
          fragInst.instanceMatrix.needsUpdate = true;
        } else {
          fragInst.visible = false;
        }
      }

      if (t >= EXPLOSION_TOTAL_DURATION) {
        resetPositionSafe();
        phys.invulnTimer = INVULNERABILITY_DURATION;
      }
    } else {
      // Mini-flash animation from laser hitting a meteor
      if (phys.miniFlashTimer > 0 && explosionGroupRef.current && flashMeshRef.current) {
        phys.miniFlashTimer -= delta;
        if (phys.miniFlashTimer <= 0) {
          explosionGroupRef.current.visible = false;
        } else {
          const ft = 1 - phys.miniFlashTimer / 0.22;
          flashMeshRef.current.visible = true;
          flashMeshRef.current.scale.setScalar(0.12 + ft * 0.55);
          explosionPool.flashMat.opacity = Math.max(0, 0.9 * (1 - ft));
        }
      }

      if (keys.fire || touch?.fire) {
        fireLaserFromPool();
      }

      // 1. Slower, Precise Starfighter Turning with Multiplicative Angular Damping (Keyboard + Multi-Touch Joystick)
      const kbYaw = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      const kbPitch = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      const touchYaw = touch ? -touch.joyX : 0;
      const touchPitch = touch ? touch.joyY : 0;
      const yawInput = Math.max(-1, Math.min(1, kbYaw + touchYaw));
      const pitchInput = Math.max(-1, Math.min(1, kbPitch + touchPitch));

      // Touch mobile flight maintains steady forward auto-cruise so thumb steers smoothly
      const throttleInput = keys.forward
        ? 1
        : keys.backward
          ? -0.55
          : isTouchFlight
            ? isBoost
              ? 1
              : 0.72
            : 0;

      const angDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-8 * delta);
      phys.yawVel = THREE.MathUtils.lerp(phys.yawVel, yawInput * MAX_YAW_RATE, angDamp);
      phys.yaw += phys.yawVel * delta;

      phys.bank = THREE.MathUtils.lerp(phys.bank, yawInput * 0.34, angDamp);
      phys.pitch = THREE.MathUtils.lerp(phys.pitch, pitchInput * 0.22, angDamp);

      _euler.set(phys.pitch, phys.yaw, phys.bank, 'YXZ');
      _quat.setFromEuler(_euler);
      rocketRootRef.current.quaternion.copy(_quat);

      // 2. Cadenced Acceleration & Heavy Space Feel
      _v1.set(0, 0, -1).applyQuaternion(_quat).normalize();
      const maxSpeed = isBoost ? BOOST_MAX_SPEED : CRUISE_MAX_SPEED;
      const accel = isBoost ? 10.5 : 6.5;

      _desiredVel.copy(_v1).multiplyScalar(throttleInput * maxSpeed);
      _desiredVel.y += pitchInput * (isBoost ? 2.8 : 1.9);

      const velDamp =
        throttleInput !== 0 || pitchInput !== 0
          ? 1 - Math.exp(-accel * 0.32 * delta)
          : 1 - Math.exp(-2.4 * delta);
      phys.vel.lerp(_desiredVel, velDamp);
      phys.pos.addScaledVector(phys.vel, delta);

      // 3. Planet/Sun/Moon Collision -> Explosion (or soft slide while invulnerable)
      const mobileScale = isMobile ? 0.84 : 1;
      let closestId: CelestialBodyId | null = null;
      let closestDistSq = Infinity;

      for (let i = 0; i < celestialBodiesData.length; i += 1) {
        const body = celestialBodiesData[i];
        if (!body || !body.visible) continue;
        const bodyPos = bodyPositionsRef.current[body.id];
        if (!bodyPos) continue;

        const bodyR = body.radius * mobileScale;
        const safeRadius =
          body.id === 'sun'
            ? bodyR * 1.12 + ROCKET_COLLISION_RADIUS
            : bodyR * (body.hasRings ? 1.35 : 1.02) + ROCKET_COLLISION_RADIUS;

        _diff.copy(phys.pos).sub(bodyPos);
        const distSq = _diff.lengthSq();

        if (distSq < safeRadius * safeRadius) {
          if (phys.invulnTimer <= 0) {
            triggerCrashExplosion(phys.pos);
            break;
          }
          if (distSq < 0.0001) _diff.set(0, 0.3, 1);
          const dist = Math.sqrt(distSq);
          _diff.divideScalar(dist);
          phys.pos.copy(bodyPos).addScaledVector(_diff, safeRadius);
          const inwardSpeed = phys.vel.dot(_diff);
          if (inwardSpeed < 0) {
            phys.vel.addScaledVector(_diff, -inwardSpeed);
          }
        }

        const interactRadius = body.id === 'sun' ? bodyR * 2.5 + 1.8 : bodyR * 2.8 + 1.85;
        if (distSq <= interactRadius * interactRadius && distSq < closestDistSq) {
          closestDistSq = distSq;
          closestId = body.id;
        }
      }

      if (closestId !== phys.nearestId) {
        phys.nearestId = closestId;
        onNearestBodyChange(closestId);
      }

      // 4. Outer Solar System Boundary Clamp
      const radialDistSq = phys.pos.lengthSq();
      const boundaryThresholdSq = (MAX_SYSTEM_RADIUS - 1.5) * (MAX_SYSTEM_RADIUS - 1.5);
      const maxRadiusSq = MAX_SYSTEM_RADIUS * MAX_SYSTEM_RADIUS;

      if (radialDistSq > maxRadiusSq) {
        const dist = Math.sqrt(radialDistSq);
        _diff.copy(phys.pos).divideScalar(dist);
        phys.pos.copy(_diff).multiplyScalar(MAX_SYSTEM_RADIUS);
        const outward = phys.vel.dot(_diff);
        if (outward > 0) {
          phys.vel.addScaledVector(_diff, -outward);
        }
      }

      const nextAtBoundary = radialDistSq >= boundaryThresholdSq;
      if (nextAtBoundary !== phys.atBoundary) {
        phys.atBoundary = nextAtBoundary;
        onBoundaryWarningChange(nextAtBoundary);
      }

      rocketRootRef.current.position.copy(phys.pos);
    }

    // 5. Update Active Meteors in ONE InstancedMesh Draw Call (10 mobile / 20 desktop)
    const metInst = meteorsInstancedRef.current;
    const pool = laserPoolRef.current;

    if (metInst) {
      metInst.count = activeMeteorCount;
      for (let i = 0; i < activeMeteorCount; i += 1) {
        let mx = (meteorsData.px[i] ?? 0) + (meteorsData.vx[i] ?? 0) * delta;
        let my = (meteorsData.py[i] ?? 0) + (meteorsData.vy[i] ?? 0) * delta;
        let mz = (meteorsData.pz[i] ?? 0) + (meteorsData.vz[i] ?? 0) * delta;
        const mScale = meteorsData.scale[i] ?? 0.2;

        const rSq = mx * mx + mz * mz;
        if (rSq > METEOR_WRAP_RADIUS * METEOR_WRAP_RADIUS || rSq + my * my < METEOR_MIN_SUN_SQ) {
          // Recycle cleanly to opposite outer edge outside Sun keepout
          const invScale = rSq > 0.01 ? (METEOR_WRAP_RADIUS * 0.92) / Math.sqrt(rSq) : 1;
          mx = -mx * invScale;
          mz = -mz * invScale;
          my = -my * 0.8;
        }

        const mrx = (meteorsData.rx[i] ?? 0) + (meteorsData.vrx[i] ?? 0) * delta;
        const mry = (meteorsData.ry[i] ?? 0) + (meteorsData.vry[i] ?? 0) * delta;
        meteorsData.px[i] = mx;
        meteorsData.py[i] = my;
        meteorsData.pz[i] = mz;
        meteorsData.rx[i] = mrx;
        meteorsData.ry[i] = mry;

        _v2.set(mx, my, mz);

        // Rocket <-> Meteor collision (cheap distanceToSquared)
        if (!phys.exploding && phys.invulnTimer <= 0) {
          const hitDist = ROCKET_COLLISION_RADIUS + mScale;
          if (phys.pos.distanceToSquared(_v2) <= hitDist * hitDist) {
            triggerCrashExplosion(phys.pos);
            // Push meteor away after impact
            meteorsData.px[i] = -mx;
            meteorsData.pz[i] = -mz;
          }
        }

        _euler.set(mrx, mry, 0);
        _quat.setFromEuler(_euler);
        _scaleVec.setScalar(mScale);
        _mat4.compose(_v2, _quat, _scaleVec);
        metInst.setMatrixAt(i, _mat4);
      }
      metInst.instanceMatrix.needsUpdate = true;
    }

    // 6. Update Laser Pool + Check Collectible & Meteor Hits (Zero GC)
    const collectibles = collectiblesRef.current;
    const laserInst = laserInstancedRef.current;
    const colInst = collectibleInstancedRef.current;

    for (let i = 0; i < LASER_POOL_SIZE; i += 1) {
      const slot = pool[i];
      if (!slot) continue;

      if (slot.active) {
        const step = LASER_SPEED * delta;
        slot.pos.addScaledVector(slot.dir, step);
        slot.traveled += step;

        if (slot.traveled >= LASER_MAX_RANGE) {
          slot.active = false;
        } else {
          // Check collectible hits
          for (let j = 0; j < collectibles.length; j += 1) {
            const c = collectibles[j];
            if (!c || c.collected) continue;
            if (slot.pos.distanceToSquared(c.pos) <= LASER_HIT_RADIUS_SQ) {
              c.collected = true;
              slot.active = false;
              onCollectTechnology({ id: c.id, name: c.name, color: c.color });
              break;
            }
          }

          // Check meteor hits (Laser <-> Meteor via distanceToSquared)
          if (slot.active && metInst) {
            for (let m = 0; m < activeMeteorCount; m += 1) {
              const mx = meteorsData.px[m] ?? 0;
              const my = meteorsData.py[m] ?? 0;
              const mz = meteorsData.pz[m] ?? 0;
              const mScale = meteorsData.scale[m] ?? 0.2;
              _v3.set(mx, my, mz);
              const hitR = LASER_METEOR_PAD + mScale;
              if (slot.pos.distanceToSquared(_v3) <= hitR * hitR) {
                slot.active = false;
                // Trigger pooled quick mini-flash at impact point (if no full crash active)
                if (!phys.exploding && explosionGroupRef.current && flashMeshRef.current) {
                  explosionGroupRef.current.position.copy(_v3);
                  explosionGroupRef.current.visible = true;
                  flashMeshRef.current.visible = true;
                  if (fragInstancedRef.current) fragInstancedRef.current.visible = false;
                  phys.miniFlashTimer = 0.22;
                }
                // Recycle meteor to opposite edge immediately
                const rSq = mx * mx + mz * mz;
                const invScale = rSq > 0.01 ? (METEOR_WRAP_RADIUS * 0.94) / Math.sqrt(rSq) : 1;
                meteorsData.px[m] = -mx * invScale;
                meteorsData.pz[m] = -mz * invScale;
                break;
              }
            }
          }
        }
      }

      if (laserInst) {
        if (slot.active) {
          _mat4.compose(slot.pos, slot.quat, _scaleOne);
        } else {
          _mat4.compose(_zeroVec, slot.quat, _scaleZero);
        }
        laserInst.setMatrixAt(i, _mat4);
      }
    }
    if (laserInst) laserInst.instanceMatrix.needsUpdate = true;

    // 7. Update Collectibles Rotation & Direct Rocket Pickup
    if (colInst) {
      phys.crystalSpin += delta * 1.45;
      _euler.set(0.35, phys.crystalSpin, 0.2);
      _quat.setFromEuler(_euler);

      for (let j = 0; j < collectibles.length; j += 1) {
        const c = collectibles[j];
        if (!c) continue;
        if (
          !phys.exploding &&
          !c.collected &&
          phys.pos.distanceToSquared(c.pos) <= ROCKET_COLLECT_RADIUS_SQ
        ) {
          c.collected = true;
          onCollectTechnology({ id: c.id, name: c.name, color: c.color });
        }

        if (c.collected) {
          _mat4.compose(_zeroVec, _quat, _scaleZero);
        } else {
          _mat4.compose(c.pos, _quat, _scaleOne);
        }
        colInst.setMatrixAt(j, _mat4);
      }
      colInst.instanceMatrix.needsUpdate = true;
    }

    // 8. Exhaust Thruster Cone Animation
    if (!phys.exploding && thrusterConeRef.current && thrusterMatRef.current) {
      const coneDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-9 * delta);
      const isMovingForward = keys.forward || isTouchFlight || isBoost;
      const targetConeLen = isBoost ? 2.15 : isMovingForward ? 1.2 : 0.32;
      const targetOpacity = isBoost ? 0.88 : isMovingForward ? 0.58 : 0.16;
      thrusterConeRef.current.scale.y = THREE.MathUtils.lerp(
        thrusterConeRef.current.scale.y,
        targetConeLen,
        coneDamp,
      );
      thrusterMatRef.current.opacity = THREE.MathUtils.lerp(
        thrusterMatRef.current.opacity,
        targetOpacity,
        coneDamp,
      );
    }

    // 9. Close Chase Camera (also stays framing explosion nicely on crash)
    _euler.set(phys.pitch, phys.yaw, phys.bank, 'YXZ');
    _quat.setFromEuler(_euler);
    _v1.set(0, 0, -1).applyQuaternion(_quat).normalize();

    const speedMag = phys.vel.length();
    const speedRatio = Math.min(1, speedMag / BOOST_MAX_SPEED);
    const followDist = (phys.exploding ? 1.15 : 0.56) + speedRatio * 0.16;
    _camOffset.set(0, 0.18 + speedRatio * 0.04, followDist).applyAxisAngle(_upAxis, phys.yaw);

    _desiredCamPos.copy(phys.pos).add(_camOffset);
    _desiredLookAt.copy(phys.pos).addScaledVector(_v1, 0.95);

    const camDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-7.8 * delta);
    camera.position.lerp(_desiredCamPos, camDamp);
    _currentLookAt.lerp(_desiredLookAt, prefersReducedMotion ? 1 : 1 - Math.exp(-10.5 * delta));
    camera.lookAt(_currentLookAt);

    // Subtle Warp FOV transition when Boost (Shift / Touch TURBO) is held (only updates projection matrix while interpolating)
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isBoost && !phys.exploding ? 75 : 65;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        const fovDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-7 * delta);
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, fovDamp);
        if (Math.abs(camera.fov - targetFov) <= 0.05) {
          camera.fov = targetFov;
        }
        camera.updateProjectionMatrix();
      }
    }

    // Native Web Audio engine drone synced to throttle/RPM (no-op while muted)
    if (phys.exploding) {
      spaceAudio.silenceEngine();
    } else {
      spaceAudio.updateEngine(speedRatio, isBoost);
    }

    // 10. Zero-SetState Bottom-Center Telemetry HUD (Speed KM/H + RPM + Bar throttled at 100ms) + 2D Target Lock
    const hud = flightHudRefs?.current;
    const nowMs = performance.now();
    const shouldRefreshHud = nowMs - phys.lastHudTime > 100;
    if (shouldRefreshHud) {
      phys.lastHudTime = nowMs;
      const kmhVal = Math.round(speedMag * 6950);
      const kmhThousands = Math.floor(kmhVal / 1000);
      const kmhRemainder = kmhVal % 1000;
      const nextSpeedStr = `${String(kmhThousands).padStart(2, '0')}.${String(kmhRemainder).padStart(3, '0')}`;
      if (hud?.speedText && nextSpeedStr !== phys.lastSpeedStr) {
        phys.lastSpeedStr = nextSpeedStr;
        hud.speedText.textContent = nextSpeedStr;
      }

      const cruiseRatio = Math.min(1, speedMag / CRUISE_MAX_SPEED);
      const boostBonus = isBoost && speedMag > 0.2 ? 2800 : 0;
      const rpmVal = Math.round(800 + cruiseRatio * 5600 + boostBonus);
      const nextRpmStr = `${String(rpmVal).padStart(4, '0')} RPM`;
      if (hud?.rpmText && nextRpmStr !== phys.lastRpmStr) {
        phys.lastRpmStr = nextRpmStr;
        hud.rpmText.textContent = nextRpmStr;
      }

      if (hud?.rpmBarMask) {
        const barRatio = Math.min(
          1,
          Math.max(0, speedRatio * 0.92 + (isBoost && speedMag > 0.3 ? 0.08 : 0)),
        );
        hud.rpmBarMask.style.transform = `scaleX(${(1 - barRatio).toFixed(3)})`;
      }
    }

    // Target Lock detection across the 10 celestial bodies
    camera.getWorldDirection(_camForward);
    let bestTargetId: CelestialBodyId | null = null;
    let bestNdcDistSq = TARGET_LOCK_NDC_RADIUS_SQ;
    let bestNdcX = 0;
    let bestNdcY = 0;
    let bestBodyDistSq = 0;

    for (let i = 0; i < celestialBodiesData.length; i += 1) {
      const body = celestialBodiesData[i];
      if (!body || !body.visible) continue;
      const bodyPos = bodyPositionsRef.current[body.id];
      if (!bodyPos) continue;

      _toBody.copy(bodyPos).sub(camera.position);
      if (_toBody.dot(_camForward) <= 0.25) continue;

      _projVec.copy(bodyPos).project(camera);
      if (_projVec.z < -1 || _projVec.z >= 1) continue;

      const ndcDistSq = _projVec.x * _projVec.x + _projVec.y * _projVec.y;
      if (ndcDistSq <= bestNdcDistSq) {
        bestNdcDistSq = ndcDistSq;
        bestTargetId = body.id;
        bestNdcX = _projVec.x;
        bestNdcY = _projVec.y;
        bestBodyDistSq = _diff.copy(phys.pos).sub(bodyPos).lengthSq();
      }
    }

    const lockChanged = bestTargetId !== phys.lockedId;
    if (lockChanged) {
      phys.lockedId = bestTargetId;
      onLockedTargetChange?.(bestTargetId);
    }

    if (hud?.lockBox) {
      if (bestTargetId) {
        const vw = gl.domElement.clientWidth || window.innerWidth;
        const vh = gl.domElement.clientHeight || window.innerHeight;
        const targetScreenX = (bestNdcX * 0.5 + 0.5) * vw;
        const targetScreenY = (-bestNdcY * 0.5 + 0.5) * vh;

        if (!phys.lockVisible || lockChanged || prefersReducedMotion) {
          phys.lockScreenX = targetScreenX;
          phys.lockScreenY = targetScreenY;
        } else {
          const lockDamp = 1 - Math.exp(-16 * delta);
          phys.lockScreenX = THREE.MathUtils.lerp(phys.lockScreenX, targetScreenX, lockDamp);
          phys.lockScreenY = THREE.MathUtils.lerp(phys.lockScreenY, targetScreenY, lockDamp);
        }

        hud.lockBox.style.transform = `translate3d(${phys.lockScreenX.toFixed(1)}px, ${phys.lockScreenY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        if (!phys.lockVisible) {
          hud.lockBox.style.opacity = '1';
          phys.lockVisible = true;
        }

        if (hud.lockLabel && (shouldRefreshHud || lockChanged)) {
          const bodyConfig = celestialBodiesMap.get(bestTargetId);
          const shortName = (bodyConfig?.shortName[locale] ?? bestTargetId).toUpperCase();
          const distUnits = Math.round(Math.sqrt(bestBodyDistSq) * 10);
          const nextLockStr = `${shortName} • ${distUnits}u`;
          if (nextLockStr !== phys.lastLockStr) {
            phys.lastLockStr = nextLockStr;
            hud.lockLabel.textContent = nextLockStr;
          }
        }
      } else if (phys.lockVisible) {
        hud.lockBox.style.opacity = '0';
        phys.lockVisible = false;
        phys.lastLockStr = '';
      }
    }
  });

  return (
    <>
      <group ref={rocketRootRef} visible={active}>
        <primitive object={normalizedCraft} />

        {/* Lightweight Additive Exhaust Thruster Cone */}
        <group position={[0, -0.003, 0.076]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh ref={thrusterConeRef} geometry={thrusterConeGeo} raycast={() => null}>
            <meshBasicMaterial
              ref={thrusterMatRef}
              color="#38bdf8"
              transparent
              opacity={0.2}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      </group>

      {/* Pre-allocated Pooled Explosion Group (zero dynamic lights, zero runtime allocation) */}
      <group ref={explosionGroupRef} visible={false}>
        <mesh
          ref={flashMeshRef}
          geometry={explosionPool.flashGeo}
          material={explosionPool.flashMat}
          castShadow={false}
          receiveShadow={false}
          raycast={() => null}
        />
        <instancedMesh
          ref={fragInstancedRef}
          args={[explosionPool.fragGeo, explosionPool.fragMat, EXPLOSION_FRAGMENTS]}
          castShadow={false}
          receiveShadow={false}
          frustumCulled={false}
          raycast={() => null}
        />
      </group>

      {/* Single-Draw-Call 20 Dynamic Meteors (skipped & hidden outside Flight Mode) */}
      <instancedMesh
        ref={meteorsInstancedRef}
        args={[meteorsData.geo, meteorsData.mat, METEOR_COUNT]}
        visible={active}
        castShadow={false}
        receiveShadow={false}
        frustumCulled={false}
        raycast={() => null}
      />

      {/* Single-Draw-Call Fixed Pool of 12 Lasers */}
      <instancedMesh
        ref={laserInstancedRef}
        args={[laserGeo, laserMat, LASER_POOL_SIZE]}
        visible={active}
        castShadow={false}
        receiveShadow={false}
        frustumCulled={false}
        raycast={() => null}
      />

      {/* Single-Draw-Call Technology Collectibles */}
      <instancedMesh
        ref={collectibleInstancedRef}
        args={[crystalGeo, crystalMat, COLLECTIBLE_TECH_IDS.length]}
        visible={active}
        castShadow={false}
        receiveShadow={false}
        frustumCulled={false}
        raycast={() => null}
      />
    </>
  );
}
