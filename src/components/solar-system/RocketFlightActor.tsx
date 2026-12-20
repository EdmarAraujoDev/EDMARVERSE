import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { celestialBodiesData, celestialBodiesMap } from '../../data/celestialBodies';
import { technologiesData } from '../../data/technologies';
import type { CelestialBodyId, Locale } from '../../types/portfolio';
import type { FlightHudDomRefs } from './FlightFighterHud';

export const MINI_ROCKET_MODEL_URL = '/models/mini-rocket/scene.gltf';

// Reduced 60% from 0.40 -> 0.16 for micro-spacecraft vs monumental planet scale
const TARGET_ROCKET_LENGTH = 0.16;
const MAX_SYSTEM_RADIUS = 36;
const SAFE_SPAWN = new THREE.Vector3(0, 1.05, 9.2);

const TARGET_LOCK_NDC_RADIUS_SQ = 0.35 * 0.35;
const CRUISE_MAX_SPEED = 3.9;
const BOOST_MAX_SPEED = 7.2;

const LASER_POOL_SIZE = 12;
const LASER_COOLDOWN_MS = 160;
const LASER_SPEED = 36;
const LASER_MAX_RANGE = 28;
const LASER_HIT_RADIUS_SQ = 0.72 * 0.72;
const ROCKET_COLLECT_RADIUS_SQ = 0.85 * 0.85;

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
  prefersReducedMotion: boolean;
  bodyPositionsRef: React.MutableRefObject<Record<CelestialBodyId, THREE.Vector3>>;
  resetFlightTrigger: number;
  collectedTechIds: string[];
  flightHudRefs?: MutableRefObject<FlightHudDomRefs>;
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

export function RocketFlightActor({
  active,
  locale,
  isMobile,
  prefersReducedMotion,
  bodyPositionsRef,
  resetFlightTrigger,
  collectedTechIds,
  flightHudRefs,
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
    pitch: 0,
    bank: 0,
    nearestId: null as CelestialBodyId | null,
    lockedId: null as CelestialBodyId | null,
    atBoundary: false,
    crystalSpin: 0,
    hudAccum: 0,
    lockScreenX: 0,
    lockScreenY: 0,
    lockVisible: false,
    lastSpeedStr: '',
    lastLockStr: '',
  });

  // Pre-allocated scratch math objects (zero GC allocations inside useFrame)
  const scratch = useMemo(
    () => ({
      euler: new THREE.Euler(0, 0, 0, 'YXZ'),
      quat: new THREE.Quaternion(),
      forward: new THREE.Vector3(),
      desiredVel: new THREE.Vector3(),
      camOffset: new THREE.Vector3(),
      desiredCamPos: new THREE.Vector3(),
      desiredLookAt: new THREE.Vector3(),
      currentLookAt: new THREE.Vector3(0, 0, 0),
      diff: new THREE.Vector3(),
      camForward: new THREE.Vector3(),
      toBody: new THREE.Vector3(),
      projVec: new THREE.Vector3(),
      mat: new THREE.Matrix4(),
      scaleOne: new THREE.Vector3(1, 1, 1),
      scaleZero: new THREE.Vector3(0, 0, 0),
      upAxis: new THREE.Vector3(0, 1, 0),
      crystalQuat: new THREE.Quaternion(),
      crystalEuler: new THREE.Euler(),
      zeroVec: new THREE.Vector3(0, 0, 0),
    }),
    [],
  );

  // Pre-allocated fixed pool of 12 lasers (1 single InstancedMesh draw call, 0 new Mesh calls)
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

  // Initialize collectible colors once on mount
  useEffect(() => {
    const inst = collectibleInstancedRef.current;
    if (!inst) return;
    const tmpCol = new THREE.Color();
    collectiblesRef.current.forEach((item, idx) => {
      tmpCol.set(item.color);
      inst.setColorAt(idx, tmpCol);
    });
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, []);

  const thrusterConeGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.012, 0.08, 10);
    geo.translate(0, 0.04, 0);
    return geo;
  }, []);

  // Normalize MiniRocket glTF hierarchy once: center pivot, scale proportionally, orient nose -> -Z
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
      useGLTF.clear(MINI_ROCKET_MODEL_URL);
    };
  }, [normalizedCraft, thrusterConeGeo, laserGeo, laserMat, crystalGeo, crystalMat]);

  const fireLaserFromPool = () => {
    const now = performance.now();
    if (now - lastFireTimeRef.current < LASER_COOLDOWN_MS) return;

    const pool = laserPoolRef.current;
    for (let i = 0; i < pool.length; i += 1) {
      const slot = pool[i];
      if (!slot || slot.active) continue;

      const phys = physicsRef.current;
      scratch.euler.set(phys.pitch, phys.yaw, phys.bank, 'YXZ');
      scratch.quat.setFromEuler(scratch.euler);
      scratch.forward.set(0, 0, -1).applyQuaternion(scratch.quat).normalize();

      slot.active = true;
      slot.dir.copy(scratch.forward);
      slot.pos.copy(phys.pos).addScaledVector(scratch.forward, 0.18);
      slot.quat.copy(scratch.quat);
      slot.traveled = 0;
      lastFireTimeRef.current = now;
      return;
    }
  };

  const resetPositionSafe = () => {
    const phys = physicsRef.current;
    phys.pos.copy(SAFE_SPAWN);
    phys.vel.set(0, 0, 0);
    phys.yaw = 0;
    phys.pitch = 0;
    phys.bank = 0;
    if (phys.atBoundary) {
      phys.atBoundary = false;
      onBoundaryWarningChange(false);
    }
    if (rocketRootRef.current) {
      rocketRootRef.current.position.copy(phys.pos);
      rocketRootRef.current.rotation.set(0, 0, 0);
    }
    scratch.currentLookAt.copy(phys.pos);

    const pool = laserPoolRef.current;
    for (let i = 0; i < pool.length; i += 1) {
      if (pool[i]) pool[i]!.active = false;
    }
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
      const hud = flightHudRefs?.current;
      if (hud?.lockBox) {
        hud.lockBox.style.opacity = '0';
      }
      physicsRef.current.lockVisible = false;
      physicsRef.current.lastSpeedStr = '';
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

  // Single-loop flight physics, laser pool, collectibles, collisions & Chase Cam (Zero GC)
  useFrame((_, rawDelta) => {
    if (!active || !rocketRootRef.current) return;

    const delta = Math.min(rawDelta, 0.05);
    const phys = physicsRef.current;
    const keys = keysRef.current;

    if (keys.fire) {
      fireLaserFromPool();
    }

    // 1. Assisted Turning & Banking
    const yawInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    const pitchInput = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
    const throttleInput = (keys.forward ? 1 : 0) - (keys.backward ? 0.55 : 0);

    phys.yaw += yawInput * 2.2 * delta;

    const targetBank = yawInput * 0.44;
    const targetPitch = pitchInput * 0.32;
    const rotDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-9.0 * delta);
    phys.bank = THREE.MathUtils.lerp(phys.bank, targetBank, rotDamp);
    phys.pitch = THREE.MathUtils.lerp(phys.pitch, targetPitch, rotDamp);

    scratch.euler.set(phys.pitch, phys.yaw, phys.bank, 'YXZ');
    scratch.quat.setFromEuler(scratch.euler);
    rocketRootRef.current.quaternion.copy(scratch.quat);

    // 2. Cadenced Acceleration & Heavy Space Feel for giant planet scale
    scratch.forward.set(0, 0, -1).applyQuaternion(scratch.quat).normalize();
    const maxSpeed = keys.boost ? BOOST_MAX_SPEED : CRUISE_MAX_SPEED;
    const accel = keys.boost ? 10.5 : 6.5;

    scratch.desiredVel.copy(scratch.forward).multiplyScalar(throttleInput * maxSpeed);
    scratch.desiredVel.y += pitchInput * (keys.boost ? 3.5 : 2.4);

    const velDamp =
      throttleInput !== 0 || pitchInput !== 0
        ? 1 - Math.exp(-accel * 0.32 * delta)
        : 1 - Math.exp(-2.4 * delta);
    phys.vel.lerp(scratch.desiredVel, velDamp);
    phys.pos.addScaledVector(phys.vel, delta);

    // 3. Tight Soft Bounding-Sphere Collision Sliding across all 10 Celestial Bodies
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
        body.id === 'sun' ? bodyR * 1.18 + 0.14 : bodyR * (body.hasRings ? 1.45 : 1.06) + 0.11;

      scratch.diff.copy(phys.pos).sub(bodyPos);
      const distSq = scratch.diff.lengthSq();

      if (distSq < safeRadius * safeRadius) {
        if (distSq < 0.0001) scratch.diff.set(0, 0.3, 1);
        const dist = Math.sqrt(scratch.diff.lengthSq());
        scratch.diff.divideScalar(dist);
        phys.pos.copy(bodyPos).addScaledVector(scratch.diff, safeRadius);
        const inwardSpeed = phys.vel.dot(scratch.diff);
        if (inwardSpeed < 0) {
          phys.vel.addScaledVector(scratch.diff, -inwardSpeed);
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
      scratch.diff.copy(phys.pos).divideScalar(dist);
      phys.pos.copy(scratch.diff).multiplyScalar(MAX_SYSTEM_RADIUS);
      const outward = phys.vel.dot(scratch.diff);
      if (outward > 0) {
        phys.vel.addScaledVector(scratch.diff, -outward);
      }
    }

    const nextAtBoundary = radialDistSq >= boundaryThresholdSq;
    if (nextAtBoundary !== phys.atBoundary) {
      phys.atBoundary = nextAtBoundary;
      onBoundaryWarningChange(nextAtBoundary);
    }

    rocketRootRef.current.position.copy(phys.pos);

    // 5. Update Laser Pool + Check Collectible Hits (InstancedMesh, zero allocations)
    const pool = laserPoolRef.current;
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
        }
      }

      if (laserInst) {
        if (slot.active) {
          scratch.mat.compose(slot.pos, slot.quat, scratch.scaleOne);
        } else {
          scratch.mat.compose(scratch.zeroVec, scratch.quat, scratch.scaleZero);
        }
        laserInst.setMatrixAt(i, scratch.mat);
      }
    }
    if (laserInst) laserInst.instanceMatrix.needsUpdate = true;

    // 6. Update Collectibles Rotation & Direct Rocket Pickup (distanceToSquared)
    if (colInst) {
      phys.crystalSpin += delta * 1.45;
      scratch.crystalEuler.set(0.35, phys.crystalSpin, 0.2);
      scratch.crystalQuat.setFromEuler(scratch.crystalEuler);

      for (let j = 0; j < collectibles.length; j += 1) {
        const c = collectibles[j];
        if (!c) continue;
        if (!c.collected && phys.pos.distanceToSquared(c.pos) <= ROCKET_COLLECT_RADIUS_SQ) {
          c.collected = true;
          onCollectTechnology({ id: c.id, name: c.name, color: c.color });
        }

        if (c.collected) {
          scratch.mat.compose(scratch.zeroVec, scratch.crystalQuat, scratch.scaleZero);
        } else {
          scratch.mat.compose(c.pos, scratch.crystalQuat, scratch.scaleOne);
        }
        colInst.setMatrixAt(j, scratch.mat);
      }
      colInst.instanceMatrix.needsUpdate = true;
    }

    // 7. Lightweight Exhaust Thruster Cone Animation
    if (thrusterConeRef.current && thrusterMatRef.current) {
      const isMovingForward = keys.forward || keys.boost;
      const targetConeLen = keys.boost ? 2.15 : keys.forward ? 1.2 : 0.32;
      const targetOpacity = keys.boost ? 0.88 : isMovingForward ? 0.58 : 0.16;
      thrusterConeRef.current.scale.y = THREE.MathUtils.lerp(
        thrusterConeRef.current.scale.y,
        targetConeLen,
        rotDamp,
      );
      thrusterMatRef.current.opacity = THREE.MathUtils.lerp(
        thrusterMatRef.current.opacity,
        targetOpacity,
        rotDamp,
      );
    }

    // 8. Close Chase Camera for Micro-Scale Spacecraft & Monumental Horizon
    const speedMag = phys.vel.length();
    const speedRatio = Math.min(1, speedMag / BOOST_MAX_SPEED);
    const followDist = 0.56 + speedRatio * 0.16;
    scratch.camOffset
      .set(0, 0.18 + speedRatio * 0.04, followDist)
      .applyAxisAngle(scratch.upAxis, phys.yaw);

    scratch.desiredCamPos.copy(phys.pos).add(scratch.camOffset);
    scratch.desiredLookAt.copy(phys.pos).addScaledVector(scratch.forward, 0.95);

    const camDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-7.8 * delta);
    camera.position.lerp(scratch.desiredCamPos, camDamp);
    scratch.currentLookAt.lerp(
      scratch.desiredLookAt,
      prefersReducedMotion ? 1 : 1 - Math.exp(-10.5 * delta),
    );
    camera.lookAt(scratch.currentLookAt);

    // 9. Zero-SetState Fighter HUD (Speedometer + 2D Target Lock Projection)
    const hud = flightHudRefs?.current;
    phys.hudAccum += delta;
    const shouldRefreshText = phys.hudAccum >= 0.09;
    if (shouldRefreshText) phys.hudAccum = 0;

    if (hud?.speedBar) {
      hud.speedBar.style.transform = `scaleX(${Math.max(0.02, speedRatio).toFixed(3)})`;
    }
    if (hud?.boostTag) {
      hud.boostTag.style.opacity = keys.boost ? '1' : '0.3';
    }
    if (shouldRefreshText && hud?.speedText) {
      const displayVel = String(Math.round(speedMag * 34)).padStart(3, '0');
      const nextSpeedStr = `VEL ${displayVel} KM/S`;
      if (nextSpeedStr !== phys.lastSpeedStr) {
        phys.lastSpeedStr = nextSpeedStr;
        hud.speedText.textContent = nextSpeedStr;
      }
    }

    // Detect planet closest to center reticle within 0.35 NDC cone
    camera.getWorldDirection(scratch.camForward);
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

      scratch.toBody.copy(bodyPos).sub(camera.position);
      if (scratch.toBody.dot(scratch.camForward) <= 0.25) continue;

      scratch.projVec.copy(bodyPos).project(camera);
      if (scratch.projVec.z < -1 || scratch.projVec.z >= 1) continue;

      const ndcDistSq =
        scratch.projVec.x * scratch.projVec.x + scratch.projVec.y * scratch.projVec.y;
      if (ndcDistSq <= bestNdcDistSq) {
        bestNdcDistSq = ndcDistSq;
        bestTargetId = body.id;
        bestNdcX = scratch.projVec.x;
        bestNdcY = scratch.projVec.y;
        bestBodyDistSq = scratch.diff.copy(phys.pos).sub(bodyPos).lengthSq();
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

        if (hud.lockLabel && (shouldRefreshText || lockChanged)) {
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

      {/* Single-Draw-Call Fixed Pool of 12 Lasers */}
      <instancedMesh
        ref={laserInstancedRef}
        args={[laserGeo, laserMat, LASER_POOL_SIZE]}
        visible={active}
        frustumCulled={false}
        raycast={() => null}
      />

      {/* Single-Draw-Call Technology Collectibles */}
      <instancedMesh
        ref={collectibleInstancedRef}
        args={[crystalGeo, crystalMat, COLLECTIBLE_TECH_IDS.length]}
        visible={active}
        frustumCulled={false}
        raycast={() => null}
      />
    </>
  );
}
