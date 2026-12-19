import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { celestialBodiesData } from '../../data/celestialBodies';
import type { CelestialBodyId } from '../../types/portfolio';

export const MINI_ROCKET_MODEL_URL = '/models/mini-rocket/scene.gltf';

const TARGET_ROCKET_LENGTH = 1.15;
const MAX_SYSTEM_RADIUS = 36;
const SAFE_SPAWN = new THREE.Vector3(0, 1.35, 9.2);

interface RocketFlightActorProps {
  active: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  bodyPositionsRef: React.MutableRefObject<Record<CelestialBodyId, THREE.Vector3>>;
  resetFlightTrigger: number;
  onNearestBodyChange: (bodyId: CelestialBodyId | null) => void;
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
}

export function RocketFlightActor({
  active,
  isMobile,
  prefersReducedMotion,
  bodyPositionsRef,
  resetFlightTrigger,
  onNearestBodyChange,
  onBoundaryWarningChange,
  onExploreNearest,
  onExitFlight,
}: RocketFlightActorProps) {
  const gltf = useGLTF(MINI_ROCKET_MODEL_URL);
  const { camera } = useThree();

  const rocketRootRef = useRef<THREE.Group>(null);
  const thrusterConeRef = useRef<THREE.Mesh>(null);
  const thrusterMatRef = useRef<THREE.MeshBasicMaterial>(null);

  // Flight physics & control state kept strictly in refs (zero per-frame React state updates)
  const keysRef = useRef<FlightInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false,
  });

  const physicsRef = useRef({
    pos: SAFE_SPAWN.clone(),
    vel: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    bank: 0,
    nearestId: null as CelestialBodyId | null,
    atBoundary: false,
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
    }),
    [],
  );

  // Translate thruster geometry so base stays pinned at engine nozzle and tip extends along +Z
  const thrusterConeGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.068, 0.44, 12);
    geo.translate(0, 0.22, 0);
    return geo;
  }, []);
  // Normalize MiniRocket glTF hierarchy once: center pivot, scale proportionally, orient nose -> -Z
  const normalizedCraft = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) {
            if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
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

    // Position offset centers bounding box at (0,0,0), then wrapper rotates +90deg Y so +X nose points -Z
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

  // Dispose cloned glTF GPU resources cleanly on unmount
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
      useGLTF.clear(MINI_ROCKET_MODEL_URL);
    };
  }, [normalizedCraft, thrusterConeGeo]);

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
  };

  // Reposition cleanly when entering Rocket Mode or pressing R
  useEffect(() => {
    if (!active) return;
    resetPositionSafe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, resetFlightTrigger]);

  // Keyboard listeners isolated to active Flight Mode and fully cleaned up
  useEffect(() => {
    if (!active) {
      onNearestBodyChange(null);
      onBoundaryWarningChange(false);
      return;
    }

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
        const nearest = physicsRef.current.nearestId;
        if (nearest) {
          event.preventDefault();
          onExploreNearest(nearest);
        }
        return;
      }

      if (updateKey(event.code, true)) {
        event.preventDefault();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      updateKey(event.code, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);

    return () => {
      clearKeys();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, onExitFlight, onExploreNearest]);

  // Single-loop flight physics, collision sliding, proximity & Chase Cam
  useFrame((_, rawDelta) => {
    if (!active || !rocketRootRef.current) return;

    const delta = Math.min(rawDelta, 0.05);
    const phys = physicsRef.current;
    const keys = keysRef.current;

    // 1. Assisted Arcade Turning & Banking
    const yawInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    const pitchInput = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
    const throttleInput = (keys.forward ? 1 : 0) - (keys.backward ? 0.55 : 0);

    const turnRate = 2.05;
    phys.yaw += yawInput * turnRate * delta;

    const targetBank = yawInput * 0.42;
    const targetPitch = pitchInput * 0.32;
    const rotDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-8.5 * delta);
    phys.bank = THREE.MathUtils.lerp(phys.bank, targetBank, rotDamp);
    phys.pitch = THREE.MathUtils.lerp(phys.pitch, targetPitch, rotDamp);

    scratch.euler.set(phys.pitch, phys.yaw, phys.bank, 'YXZ');
    scratch.quat.setFromEuler(scratch.euler);
    rocketRootRef.current.quaternion.copy(scratch.quat);

    // 2. Smooth Acceleration & Assisted Drag
    scratch.forward.set(0, 0, -1).applyQuaternion(scratch.quat).normalize();
    const maxSpeed = keys.boost ? 14.5 : 7.6;
    const accel = keys.boost ? 22 : 13;

    scratch.desiredVel.copy(scratch.forward).multiplyScalar(throttleInput * maxSpeed);
    scratch.desiredVel.y += pitchInput * (keys.boost ? 6.8 : 4.8);

    const velDamp =
      throttleInput !== 0 || pitchInput !== 0
        ? 1 - Math.exp(-accel * 0.35 * delta)
        : 1 - Math.exp(-3.4 * delta);
    phys.vel.lerp(scratch.desiredVel, velDamp);

    phys.pos.addScaledVector(phys.vel, delta);

    // 3. Soft Bounding-Sphere Collision Sliding across all 10 Celestial Bodies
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
        body.id === 'sun' ? bodyR * 1.38 + 0.65 : bodyR * (body.hasRings ? 1.55 : 1.25) + 0.52;

      scratch.diff.copy(phys.pos).sub(bodyPos);
      const distSq = scratch.diff.lengthSq();

      // Push gently outward along radial normal & cancel inward velocity component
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

      // Check proximity zone for [F] explore prompt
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

    // 4. Outer Solar System Boundary Clamp (MAX_SYSTEM_RADIUS)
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

    // 5. Lightweight Thruster Cone Animation (scale.y & opacity only, no particles)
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

    // 6. Smooth Third-Person Chase Camera
    const speedRatio = Math.min(1, phys.vel.length() / 14.5);
    const followDist = 3.25 + speedRatio * 0.75;
    scratch.camOffset
      .set(0, 1.08 + speedRatio * 0.18, followDist)
      .applyAxisAngle(THREE.Object3D.DEFAULT_UP, phys.yaw);

    scratch.desiredCamPos.copy(phys.pos).add(scratch.camOffset);
    scratch.desiredLookAt.copy(phys.pos).addScaledVector(scratch.forward, 2.2);

    const camDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-7.2 * delta);
    camera.position.lerp(scratch.desiredCamPos, camDamp);
    scratch.currentLookAt.lerp(
      scratch.desiredLookAt,
      prefersReducedMotion ? 1 : 1 - Math.exp(-10 * delta),
    );
    camera.lookAt(scratch.currentLookAt);
  });

  return (
    <group ref={rocketRootRef} visible={active}>
      <primitive object={normalizedCraft} />

      {/* Lightweight Additive Exhaust Thruster Cone pinned to rear nozzle */}
      <group position={[0, -0.02, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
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
  );
}
