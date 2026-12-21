import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { celestialBodiesData, celestialBodiesMap } from '../../data/celestialBodies';
import { DEFAULT_SHIP_ID, shipsData, shipsMap } from '../../data/ships';
import { technologiesData } from '../../data/technologies';
import {
  applyWireframeToShipGroup,
  getCachedShipModel,
  loadShipModelLazy,
  normalizeShipGroup,
} from '../../lib/shipLoader';
import type { CelestialBodyId, Locale, OrbitingBodyId } from '../../types/portfolio';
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
const MIN_CRUISE_THROTTLE = 0.62;
const MAX_WING_BANK_RAD = (22 * Math.PI) / 180;

// 40% slower angular speed from 2.2 -> 1.32 rad/s with smooth delta damping
const MAX_YAW_RATE = 1.32;
const ROCKET_COLLISION_RADIUS = 0.11;

const LASER_POOL_SIZE = 12;
const LASER_COOLDOWN_MS = 160;
const LASER_SPEED = 36;
const LASER_MAX_RANGE = 28;
const LASER_HIT_RADIUS_SQ = 0.72 * 0.72;
const LASER_METEOR_PAD = 0.24;
const SUPER_BEAM_LENGTH = 30;
const SUPER_BEAM_DURATION = 0.65;
const SUPER_BEAM_COOLDOWN_MS = 1800;
const SUPER_BEAM_METEOR_PAD = 0.45;
const SUPER_BEAM_CRYSTAL_HIT_SQ = 0.95 * 0.95;
const ROCKET_COLLECT_RADIUS_SQ = 0.85 * 0.85;

const METEOR_COUNT = 20;
const METEOR_MIN_SUN_SQ = 5.2 * 5.2;
const METEOR_WRAP_RADIUS = MAX_SYSTEM_RADIUS - 1.0;

const EXPLOSION_FRAGMENTS = 14;
const EXPLOSION_TOTAL_DURATION = 1.5;
const INVULNERABILITY_DURATION = 1.5;

const TRAIL_POINTS = 18;
const SOLAR_HEAT_WARN_SQ = 4.6 * 4.6;
const SOLAR_HEAT_SAFE_SQ = 5.3 * 5.3;
const BARREL_ROLL_DURATION = 0.6;
const VOYAGER_LOCK_RADIUS_SQ = 0.35 * 0.35;
const RADAR_MAX_WORLD = 24;
const SLINGSHOT_PLANETS = new Set<CelestialBodyId>(['jupiter', 'saturn', 'uranus', 'neptune']);
const AUTO_TOUR_ORDER: OrbitingBodyId[] = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'moon',
];

// Module-level pre-allocated math scratch objects (zero GC allocations inside useFrame)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _vSide = new THREE.Vector3();
const _vFwd = new THREE.Vector3();
const _vTrail = new THREE.Vector3();
const _tourTarget = new THREE.Vector3();
const _tourDir = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 0, 0);
const _diff = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _toBody = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);
const _quat = new THREE.Quaternion();
const _qStep = new THREE.Quaternion();
const _qRoll = new THREE.Quaternion();
const _qVisual = new THREE.Quaternion();
const _qTarget = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _mat4 = new THREE.Matrix4();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _zeroVec = new THREE.Vector3(0, 0, 0);
const _scaleOne = new THREE.Vector3(1, 1, 1);
const _scaleZero = new THREE.Vector3(0, 0, 0);
const _tmpColor = new THREE.Color();
const _whiteColor = new THREE.Color('#ffffff');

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
  isLightQuality?: boolean;
  isAutoTourActive?: boolean;
  isCockpitCam?: boolean;
  isWireframeMode?: boolean;
  superBeamTrigger?: number;
  selectedShipId?: string;
  prefersReducedMotion: boolean;
  bodyPositionsRef: React.MutableRefObject<Record<CelestialBodyId, THREE.Vector3>>;
  voyagerPosRef?: React.MutableRefObject<THREE.Vector3>;
  resetFlightTrigger: number;
  collectedTechIds: string[];
  flightHudRefs?: MutableRefObject<FlightHudDomRefs>;
  touchInputRef?: MutableRefObject<TouchFlightInputState>;
  onCollectTechnology: (tech: { id: string; name: string; color: string }) => void;
  onNearestBodyChange: (bodyId: CelestialBodyId | null) => void;
  onLockedTargetChange?: (bodyId: string | null) => void;
  onBoundaryWarningChange: (atBoundary: boolean) => void;
  onExploreNearest: (bodyId: string) => void;
  onCancelAutoTour?: () => void;
  onShipLoadingChange?: (loading: boolean) => void;
  onSuperBeamStateChange?: (firing: boolean) => void;
  onMeteorDestroyed?: () => void;
  onSurviveSolarHeat?: () => void;
  onExitFlight: () => void;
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
  isLightQuality = false,
  isAutoTourActive = false,
  isCockpitCam = false,
  isWireframeMode = false,
  superBeamTrigger = 0,
  selectedShipId = DEFAULT_SHIP_ID,
  prefersReducedMotion,
  bodyPositionsRef,
  voyagerPosRef,
  resetFlightTrigger,
  collectedTechIds,
  flightHudRefs,
  touchInputRef,
  onCollectTechnology,
  onNearestBodyChange,
  onLockedTargetChange,
  onBoundaryWarningChange,
  onExploreNearest,
  onCancelAutoTour,
  onShipLoadingChange,
  onSuperBeamStateChange,
  onMeteorDestroyed,
  onSurviveSolarHeat,
  onExitFlight,
}: RocketFlightActorProps) {
  const gltf = useGLTF(MINI_ROCKET_MODEL_URL);
  const { camera, gl, clock } = useThree();

  const rocketRootRef = useRef<THREE.Group>(null);
  const thrusterConeRef = useRef<THREE.Mesh>(null);
  const thrusterMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const laserInstancedRef = useRef<THREE.InstancedMesh>(null);
  const collectibleInstancedRef = useRef<THREE.InstancedMesh>(null);
  const meteorsInstancedRef = useRef<THREE.InstancedMesh>(null);
  const explosionGroupRef = useRef<THREE.Group>(null);
  const flashMeshRef = useRef<THREE.Mesh>(null);
  const fragInstancedRef = useRef<THREE.InstancedMesh>(null);
  const superBeamGroupRef = useRef<THREE.Group>(null);
  const superBeamCoreRef = useRef<THREE.Mesh>(null);
  const superBeamGlowRef = useRef<THREE.Mesh>(null);
  const superBeamMuzzleRef = useRef<THREE.Mesh>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const fireMouseRef = useRef(false);
  const isAutoTourActiveRef = useRef(isAutoTourActive);
  isAutoTourActiveRef.current = isAutoTourActive;
  const callbacksRef = useRef({
    onCancelAutoTour,
    onExitFlight,
    onExploreNearest,
    onSuperBeamStateChange,
  });
  callbacksRef.current = {
    onCancelAutoTour,
    onExitFlight,
    onExploreNearest,
    onSuperBeamStateChange,
  };

  const lastFireTimeRef = useRef(0);
  const lastSuperBeamTimeRef = useRef(0);
  const physicsRef = useRef({
    pos: SAFE_SPAWN.clone(),
    vel: new THREE.Vector3(),
    shipQuat: new THREE.Quaternion(),
    yawRate: 0,
    pitchRate: 0,
    bankAngle: 0,
    barrelRollTimer: 0,
    barrelRollDir: 1 as -1 | 1,
    manualAxisIdleTime: 0,
    nearestId: null as CelestialBodyId | null,
    lockedId: null as string | null,
    atBoundary: false,
    crystalSpin: 0,
    trailSampleTimer: 0,
    lastHudTime: 0,
    lastRadarTime: 0,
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
    enteredSolarHeat: false,
    solarWarnVisible: false,
    destroyedMeteors: 0,
    superBeamTimer: 0,
    superBeamActive: false,
    tourIndex: 0,
    tourDwellTimer: 0,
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

  // Pre-allocated Zero-GC Super Raio X mega-beam assets (inner white core + cyan plasma aura + muzzle flash)
  const superBeamAssets = useMemo(() => {
    const coreGeo = new THREE.CylinderGeometry(0.036, 0.056, SUPER_BEAM_LENGTH, 10, 1, true);
    coreGeo.rotateX(Math.PI / 2);
    coreGeo.translate(0, 0, -SUPER_BEAM_LENGTH / 2);

    const glowGeo = new THREE.CylinderGeometry(0.11, 0.21, SUPER_BEAM_LENGTH, 12, 1, true);
    glowGeo.rotateX(Math.PI / 2);
    glowGeo.translate(0, 0, -SUPER_BEAM_LENGTH / 2);

    const muzzleGeo = new THREE.SphereGeometry(0.14, 10, 10);

    const coreMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const muzzleMat = new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { coreGeo, glowGeo, muzzleGeo, coreMat, glowMat, muzzleMat };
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

  // Fixed 18-point Ring-Buffer Engine Trail (THREE.Line + AdditiveBlending, Zero-GC)
  const trailObj = useMemo(() => {
    const positions = new Float32Array(TRAIL_POINTS * 3);
    for (let i = 0; i < TRAIL_POINTS; i += 1) {
      positions[i * 3] = SAFE_SPAWN.x;
      positions[i * 3 + 1] = SAFE_SPAWN.y;
      positions[i * 3 + 2] = SAFE_SPAWN.z;
    }
    const geo = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(positions, 3);
    attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', attr);
    const mat = new THREE.LineBasicMaterial({
      color: '#ff7a00',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    return { positions, attr, geo, mat, line };
  }, []);

  const thrusterConeGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.012, 0.08, 10);
    geo.translate(0, 0.04, 0);
    return geo;
  }, []);

  // Normalize built-in default craft hierarchy once via shared Box3 normalizer
  const normalizedCraft = useMemo(
    () => normalizeShipGroup(gltf.scene, TARGET_ROCKET_LENGTH, Math.PI / 2),
    [gltf.scene],
  );

  const shipConfig = shipsMap.get(selectedShipId) ?? shipsData[0]!;
  const shipThemeColor = shipConfig.accentColor;
  const [activeShipObject, setActiveShipObject] = useState<THREE.Group>(() => normalizedCraft);

  // Lazy load & cache external .glb ship models on demand (zero startup download, instant re-select)
  useEffect(() => {
    if (!shipConfig.modelUrl) {
      setActiveShipObject(normalizedCraft);
      onShipLoadingChange?.(false);
      return;
    }

    const cached = getCachedShipModel(shipConfig.id);
    if (cached) {
      setActiveShipObject(cached);
      onShipLoadingChange?.(false);
      return;
    }

    let cancelled = false;
    onShipLoadingChange?.(true);
    loadShipModelLazy(
      shipConfig.id,
      shipConfig.modelUrl,
      TARGET_ROCKET_LENGTH,
      shipConfig.rotationOffsetY,
      shipConfig.rotationOffsetX ?? 0,
      shipConfig.rotationOffsetZ ?? 0,
    )
      .then((loadedGroup) => {
        if (!cancelled) {
          setActiveShipObject(loadedGroup);
          onShipLoadingChange?.(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setActiveShipObject(normalizedCraft);
          onShipLoadingChange?.(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    normalizedCraft,
    onShipLoadingChange,
    shipConfig.id,
    shipConfig.modelUrl,
    shipConfig.rotationOffsetX,
    shipConfig.rotationOffsetY,
    shipConfig.rotationOffsetZ,
  ]);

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
      superBeamAssets.coreGeo.dispose();
      superBeamAssets.glowGeo.dispose();
      superBeamAssets.muzzleGeo.dispose();
      superBeamAssets.coreMat.dispose();
      superBeamAssets.glowMat.dispose();
      superBeamAssets.muzzleMat.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      meteorsData.geo.dispose();
      meteorsData.mat.dispose();
      trailObj.geo.dispose();
      trailObj.mat.dispose();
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
    superBeamAssets,
    crystalGeo,
    crystalMat,
    meteorsData,
    trailObj,
    explosionPool,
  ]);

  // Sync laser, trail & thruster accent tint smoothly when switching ships (zero allocation)
  useEffect(() => {
    laserMat.color.set(shipThemeColor);
    trailObj.mat.color.set(shipThemeColor);
    if (thrusterMatRef.current) {
      thrusterMatRef.current.color.set(shipThemeColor);
    }
  }, [laserMat, shipThemeColor, trailObj]);

  // Toggle Wireframe / X-Ray cleanly across active craft & meteors
  useEffect(() => {
    applyWireframeToShipGroup(activeShipObject, isWireframeMode);
    meteorsData.mat.wireframe = isWireframeMode;
    crystalMat.wireframe = isWireframeMode;
  }, [activeShipObject, crystalMat, isWireframeMode, meteorsData]);

  const fireLaserFromPool = () => {
    if (physicsRef.current.exploding) return;
    const now = performance.now();
    if (now - lastFireTimeRef.current < LASER_COOLDOWN_MS) return;

    const pool = laserPoolRef.current;
    for (let i = 0; i < pool.length; i += 1) {
      const slot = pool[i];
      if (!slot || slot.active) continue;

      const phys = physicsRef.current;
      _v1.set(0, 0, -1).applyQuaternion(phys.shipQuat).normalize();

      slot.active = true;
      slot.dir.copy(_v1);
      slot.pos.copy(phys.pos).addScaledVector(_v1, 0.18);
      slot.quat.copy(phys.shipQuat);
      slot.traveled = 0;
      lastFireTimeRef.current = now;
      spaceAudio.playLaser();
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(15);
        } catch {
          // Ignore devices without vibration permission
        }
      }
      return;
    }
  };

  const fireSuperBeam = () => {
    const phys = physicsRef.current;
    if (!active || phys.exploding || phys.superBeamActive) return;
    const now = performance.now();
    if (now - lastSuperBeamTimeRef.current < SUPER_BEAM_COOLDOWN_MS) return;

    lastSuperBeamTimeRef.current = now;
    phys.superBeamActive = true;
    phys.superBeamTimer = SUPER_BEAM_DURATION;
    callbacksRef.current.onSuperBeamStateChange?.(true);
    spaceAudio.playSuperBeam();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([25, 20, 45]);
      } catch {
        // Ignore devices without vibration permission
      }
    }
  };

  // Trigger Super Raio X whenever HUD button increments superBeamTrigger
  useEffect(() => {
    if (!active || superBeamTrigger === 0) return;
    fireSuperBeam();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [superBeamTrigger]);

  const triggerBarrelRoll = (dir: -1 | 1) => {
    const phys = physicsRef.current;
    if (phys.exploding || phys.barrelRollTimer > 0) return;
    phys.barrelRollTimer = BARREL_ROLL_DURATION;
    phys.barrelRollDir = dir;
    phys.manualAxisIdleTime = 0;
    _vSide.set(dir, 0, 0).applyQuaternion(phys.shipQuat).multiplyScalar(3.4);
    phys.vel.add(_vSide);
  };

  const resetPositionSafe = () => {
    const phys = physicsRef.current;
    phys.pos.copy(SAFE_SPAWN);
    phys.vel.set(0, 0, 0);
    // Offset initial continuous-cruise heading past solar corona so flight starts with a clean flyby
    phys.shipQuat.setFromAxisAngle(_axisY, -0.36);
    phys.yawRate = 0;
    phys.pitchRate = 0;
    phys.bankAngle = 0;
    phys.barrelRollTimer = 0;
    phys.manualAxisIdleTime = 0;
    phys.exploding = false;
    phys.explosionTimer = 0;
    phys.miniFlashTimer = 0;
    phys.enteredSolarHeat = false;
    phys.solarWarnVisible = false;
    phys.superBeamActive = false;
    phys.superBeamTimer = 0;
    callbacksRef.current.onSuperBeamStateChange?.(false);
    if (superBeamGroupRef.current) {
      superBeamGroupRef.current.visible = false;
    }
    if (phys.atBoundary) {
      phys.atBoundary = false;
      onBoundaryWarningChange(false);
    }
    if (rocketRootRef.current) {
      rocketRootRef.current.visible = !isCockpitCam;
      rocketRootRef.current.position.copy(phys.pos);
      rocketRootRef.current.quaternion.copy(phys.shipQuat);
    }
    for (let i = 0; i < TRAIL_POINTS; i += 1) {
      trailObj.positions[i * 3] = phys.pos.x;
      trailObj.positions[i * 3 + 1] = phys.pos.y;
      trailObj.positions[i * 3 + 2] = phys.pos.z;
    }
    trailObj.attr.needsUpdate = true;
    if (explosionGroupRef.current) {
      explosionGroupRef.current.visible = false;
    }
    const hud = flightHudRefs?.current;
    if (hud?.impactBanner) {
      hud.impactBanner.style.opacity = '0';
    }
    if (hud?.solarVignette) {
      hud.solarVignette.style.opacity = '0';
    }
    if (hud?.solarWarningBanner) {
      hud.solarWarningBanner.style.opacity = '0';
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
    phys.enteredSolarHeat = false;
    phys.vel.set(0, 0, 0);
    phys.yawRate = 0;
    phys.pitchRate = 0;
    phys.barrelRollTimer = 0;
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
    if (hud?.solarVignette) {
      hud.solarVignette.style.opacity = '0';
    }
    if (hud?.solarWarningBanner) {
      hud.solarWarningBanner.style.opacity = '0';
    }
    spaceAudio.playExplosion();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([40, 30, 80]);
      } catch {
        // Ignore devices without vibration permission
      }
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

  // Visibility change clock guard + cleanup when Flight Mode turns off
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        spaceAudio.silenceEngine();
      } else {
        clock.getDelta();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [clock]);

  // Keep craft mesh hidden in Cockpit Cam
  useEffect(() => {
    if (rocketRootRef.current && active) {
      rocketRootRef.current.visible = !isCockpitCam && !physicsRef.current.exploding;
    }
    if (!isCockpitCam) {
      camera.up.set(0, 1, 0);
    }
  }, [active, camera, isCockpitCam]);

  // Keyboard + Canvas left-click fire listeners
  useEffect(() => {
    if (!active) {
      spaceAudio.silenceEngine();
      camera.up.set(0, 1, 0);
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
      if (superBeamGroupRef.current) {
        superBeamGroupRef.current.visible = false;
      }
      physicsRef.current.superBeamActive = false;
      physicsRef.current.superBeamTimer = 0;
      callbacksRef.current.onSuperBeamStateChange?.(false);
      const hud = flightHudRefs?.current;
      if (hud?.lockBox) {
        hud.lockBox.style.opacity = '0';
      }
      if (hud?.impactBanner) {
        hud.impactBanner.style.opacity = '0';
      }
      if (hud?.solarVignette) {
        hud.solarVignette.style.opacity = '0';
      }
      if (hud?.solarWarningBanner) {
        hud.solarWarningBanner.style.opacity = '0';
      }
      physicsRef.current.lockVisible = false;
      physicsRef.current.exploding = false;
      physicsRef.current.solarWarnVisible = false;
      physicsRef.current.lastSpeedStr = '';
      physicsRef.current.lastRpmStr = '';
      physicsRef.current.lastLockStr = '';
      return;
    }

    const domEl = gl.domElement;

    const handledCodes = new Set([
      'KeyW',
      'ArrowUp',
      'KeyS',
      'ArrowDown',
      'KeyA',
      'ArrowLeft',
      'KeyD',
      'ArrowRight',
      'Space',
      'ControlLeft',
      'ControlRight',
      'ShiftLeft',
      'ShiftRight',
    ]);

    const clearKeys = () => {
      keysRef.current = {};
      fireMouseRef.current = false;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable ||
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement ||
        activeEl?.isContentEditable
      ) {
        return;
      }

      if (event.code === 'Escape') {
        event.preventDefault();
        callbacksRef.current.onExitFlight();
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
          callbacksRef.current.onExploreNearest(targetBody);
        }
        return;
      }
      if (event.code === 'KeyQ' && !event.repeat) {
        event.preventDefault();
        if (isAutoTourActiveRef.current) callbacksRef.current.onCancelAutoTour?.();
        triggerBarrelRoll(-1);
        return;
      }
      if (event.code === 'KeyE' && !event.repeat) {
        event.preventDefault();
        if (isAutoTourActiveRef.current) callbacksRef.current.onCancelAutoTour?.();
        triggerBarrelRoll(1);
        return;
      }
      if (event.code === 'KeyX' && !event.repeat) {
        event.preventDefault();
        fireSuperBeam();
        return;
      }

      if (handledCodes.has(event.code)) {
        event.preventDefault();
        keysRef.current[event.code] = true;
        if (isAutoTourActiveRef.current) {
          callbacksRef.current.onCancelAutoTour?.();
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (handledCodes.has(event.code)) {
        keysRef.current[event.code] = false;
      }
    };

    const onVisibilityClearKeys = () => {
      if (document.hidden) {
        clearKeys();
      }
    };

    const onCanvasPointerDown = (event: PointerEvent) => {
      if (event.button === 0 && event.target === domEl) {
        fireMouseRef.current = true;
        fireLaserFromPool();
      }
    };

    const onCanvasPointerUp = () => {
      fireMouseRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', onVisibilityClearKeys);
    domEl.addEventListener('pointerdown', onCanvasPointerDown);
    window.addEventListener('pointerup', onCanvasPointerUp);

    return () => {
      clearKeys();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', onVisibilityClearKeys);
      domEl.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('pointerup', onCanvasPointerUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, gl]);

  // Single-loop flight physics, Quaternions, Engine Trail, Slingshot, Meteors, Radar & HUD (Zero GC)
  useFrame((_, rawDelta) => {
    if (!active || !rocketRootRef.current || document.hidden) return;

    const delta = Math.min(rawDelta, 0.05);
    const phys = physicsRef.current;
    const keys = keysRef.current;

    const isForwardHeld = Boolean(keys.KeyW || keys.ArrowUp);
    const isBackwardHeld = Boolean(keys.KeyS || keys.ArrowDown);
    const isLeftHeld = Boolean(keys.KeyA || keys.ArrowLeft);
    const isRightHeld = Boolean(keys.KeyD || keys.ArrowRight);
    const isUpHeld = Boolean(keys.Space);
    const isDownHeld = Boolean(keys.ControlLeft || keys.ControlRight);

    const activeMeteorCount = isLightQuality ? 0 : isMobile ? 10 : METEOR_COUNT;
    const touch = touchInputRef?.current;
    const isBoost = Boolean(keys.ShiftLeft || keys.ShiftRight || touch?.turbo);

    if (touch?.rollRequest) {
      const dir = touch.rollRequest;
      touch.rollRequest = 0;
      if (isAutoTourActive) onCancelAutoTour?.();
      triggerBarrelRoll(dir);
    }

    // Cancel Auto Tour immediately on manual touch joystick / boost input
    if (
      isAutoTourActive &&
      touch &&
      (Math.abs(touch.joyX) > 0.05 || Math.abs(touch.joyY) > 0.05 || touch.turbo)
    ) {
      onCancelAutoTour?.();
    }

    if (touch?.firePending) {
      touch.firePending = false;
      if (!phys.exploding) {
        fireLaserFromPool();
      }
    }

    if (touch?.superBeamPending) {
      touch.superBeamPending = false;
      fireSuperBeam();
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

      if (fireMouseRef.current || touch?.fire) {
        fireLaserFromPool();
      }

      const angDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-8 * delta);
      let throttleInput = 0;

      if (isAutoTourActive) {
        // Automated Scenic Tour between planets with slow-down & Target Lock dwell
        const tourId = AUTO_TOUR_ORDER[phys.tourIndex % AUTO_TOUR_ORDER.length] ?? 'mars';
        const targetPos = bodyPositionsRef.current[tourId];
        const targetCfg = celestialBodiesMap.get(tourId);
        const safeStandOff = (targetCfg?.radius ?? 0.6) * (isMobile ? 0.84 : 1) + 2.15;

        if (targetPos) {
          _tourDir.copy(targetPos).normalize();
          _tourTarget.copy(targetPos).addScaledVector(_tourDir, safeStandOff);
          _tourTarget.y += 0.38;

          _diff.copy(_tourTarget).sub(phys.pos);
          const distToWaypoint = _diff.length();

          _vFwd.copy(targetPos).sub(phys.pos);
          if (_vFwd.lengthSq() > 0.001) {
            _vFwd.normalize();
            _mat4.lookAt(_zeroVec, _vFwd, _upAxis);
            _qTarget.setFromRotationMatrix(_mat4);
            phys.shipQuat.slerp(_qTarget, 1 - Math.exp(-3.2 * delta));
          }

          if (distToWaypoint < 1.35) {
            phys.tourDwellTimer += delta;
            throttleInput = 0.22;
            if (phys.tourDwellTimer >= 3.4) {
              phys.tourDwellTimer = 0;
              phys.tourIndex = (phys.tourIndex + 1) % AUTO_TOUR_ORDER.length;
            }
          } else {
            throttleInput = distToWaypoint > 5 ? 0.82 : 0.48;
          }
        }
        phys.bankAngle = THREE.MathUtils.lerp(phys.bankAngle, 0, angDamp);
      } else {
        // 1. Quaternion 360° Flight Physics — Independent Multi-Key Axes + Stopped Default on Desktop
        const kbYaw = (isLeftHeld ? 1 : 0) - (isRightHeld ? 1 : 0);
        const kbPitch = (isUpHeld ? 1 : 0) - (isDownHeld ? 1 : 0);
        const touchYaw = touch ? -touch.joyX : 0;
        const touchPitch = touch ? touch.joyY : 0;
        const yawInput = Math.max(-1, Math.min(1, kbYaw + touchYaw));
        const pitchInput = Math.max(-1, Math.min(1, kbPitch + touchPitch));

        // Desktop starts stopped (0) & only moves when W / ArrowUp / Shift is held; decelerates cleanly to 0 on release
        const isBraking = isBackwardHeld;
        const isAccelerating = !isBraking && (isForwardHeld || isBoost);
        throttleInput = isAccelerating
          ? 1
          : isTouchFlight && !isBraking
            ? MIN_CRUISE_THROTTLE
            : 0;

        phys.yawRate = THREE.MathUtils.lerp(phys.yawRate, yawInput * MAX_YAW_RATE, angDamp);
        phys.pitchRate = THREE.MathUtils.lerp(phys.pitchRate, pitchInput * 1.48, angDamp);

        _qStep.setFromAxisAngle(_axisY, phys.yawRate * delta);
        phys.shipQuat.multiply(_qStep);
        _qStep.setFromAxisAngle(_axisX, phys.pitchRate * delta);
        phys.shipQuat.multiply(_qStep);
        phys.shipQuat.normalize();

        // Horizon roll auto-leveling once pitch/roll controls released > 0.5s
        if (Math.abs(pitchInput) > 0.05 || phys.barrelRollTimer > 0) {
          phys.manualAxisIdleTime = 0;
        } else {
          phys.manualAxisIdleTime += delta;
          if (phys.manualAxisIdleTime > 0.5) {
            _vFwd.set(0, 0, -1).applyQuaternion(phys.shipQuat);
            if (Math.abs(_vFwd.y) < 0.96) {
              _mat4.lookAt(_zeroVec, _vFwd, _upAxis);
              _qTarget.setFromRotationMatrix(_mat4);
              phys.shipQuat.slerp(_qTarget, 1 - Math.exp(-2.2 * delta));
            }
          }
        }

        // Smooth ±22° visual wing banking when turning (never stalls forward velocity)
        phys.bankAngle = THREE.MathUtils.lerp(
          phys.bankAngle,
          yawInput * MAX_WING_BANK_RAD,
          angDamp,
        );
      }

      // Compute visual ship orientation (stable camera vs ±22° wing bank + 360° Barrel Roll on mesh only)
      if (phys.barrelRollTimer > 0) {
        phys.barrelRollTimer = Math.max(0, phys.barrelRollTimer - delta);
      }
      const rollProgress =
        phys.barrelRollTimer > 0 ? 1 - phys.barrelRollTimer / BARREL_ROLL_DURATION : 0;
      const barrelRollAngle =
        phys.barrelRollTimer > 0 ? phys.barrelRollDir * rollProgress * Math.PI * 2 : 0;

      _qRoll.setFromAxisAngle(_axisZ, phys.bankAngle + barrelRollAngle);
      _qVisual.copy(phys.shipQuat).multiply(_qRoll);
      rocketRootRef.current.quaternion.copy(_qVisual);

      // 2. Decoupled Starfighter Velocity (curves smoothly along nose forward during multi-key turns, coasts to 0 on release)
      _v1.set(0, 0, -1).applyQuaternion(phys.shipQuat).normalize();
      const maxSpeed = isBoost ? BOOST_MAX_SPEED : CRUISE_MAX_SPEED;
      const targetSpeed = isBackwardHeld && !isAutoTourActive ? 0 : throttleInput * maxSpeed;

      const currentSpeed = phys.vel.length();
      const speedRate = isBoost
        ? 5.5
        : isBackwardHeld && !isAutoTourActive
          ? 5.2
          : targetSpeed > 0
            ? 3.8
            : 1.7;
      const nextSpeed = THREE.MathUtils.lerp(
        currentSpeed,
        targetSpeed,
        prefersReducedMotion ? 1 : 1 - Math.exp(-speedRate * delta),
      );

      if (targetSpeed === 0 && nextSpeed < 0.008) {
        phys.vel.set(0, 0, 0);
      } else if (phys.vel.lengthSq() > 0.0001) {
        phys.vel.normalize().lerp(_v1, prefersReducedMotion ? 1 : 1 - Math.exp(-7.5 * delta));
        if (phys.vel.lengthSq() > 0.0001) {
          phys.vel.normalize().multiplyScalar(nextSpeed);
        } else {
          phys.vel.copy(_v1).multiplyScalar(nextSpeed);
        }
      } else {
        phys.vel.copy(_v1).multiplyScalar(nextSpeed);
      }
      phys.pos.addScaledVector(phys.vel, delta);

      // 3. Planet/Sun/Moon Collision + Giant Planet Slingshot Gravity Assist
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
          if (phys.invulnTimer <= 0 && !isAutoTourActive) {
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
        } else if (SLINGSHOT_PLANETS.has(body.id) && !isAutoTourActive) {
          // Giant planet gravity pull + subtle tangential slingshot boost on flyby
          const gravRadius = bodyR * 3.8 + 1.4;
          if (distSq < gravRadius * gravRadius && distSq > 0.05) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / gravRadius;
            _diff.divideScalar(dist);
            phys.vel.addScaledVector(_diff, -falloff * 2.2 * delta);
            if (phys.vel.lengthSq() > 1.2) {
              phys.vel.addScaledVector(_v1, falloff * 0.42 * delta);
            }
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

    // Ring-buffer 18-point Engine Trail update (skipped cleanly in Light Quality or Cockpit Cam)
    trailObj.line.visible = active && !isLightQuality && !isCockpitCam && !phys.exploding;
    if (trailObj.line.visible) {
      phys.trailSampleTimer += delta;
      if (phys.trailSampleTimer >= 0.024) {
        phys.trailSampleTimer = 0;
        _vTrail.set(0, -0.003, 0.085).applyQuaternion(phys.shipQuat).add(phys.pos);
        const arr = trailObj.positions;
        for (let i = TRAIL_POINTS - 1; i > 0; i -= 1) {
          const dst = i * 3;
          const src = (i - 1) * 3;
          arr[dst] = arr[src] ?? 0;
          arr[dst + 1] = arr[src + 1] ?? 0;
          arr[dst + 2] = arr[src + 2] ?? 0;
        }
        arr[0] = _vTrail.x;
        arr[1] = _vTrail.y;
        arr[2] = _vTrail.z;
        trailObj.attr.needsUpdate = true;

        _tmpColor.set(shipThemeColor);
        if (isBoost) _tmpColor.lerp(_whiteColor, 0.45);
        trailObj.mat.color.copy(_tmpColor);
        trailObj.mat.opacity = isBoost ? 0.95 : 0.72;
      }
    }

    // 5. Update Active Meteors in ONE InstancedMesh Draw Call (0 light / 10 mobile / 20 desktop)
    const metInst = meteorsInstancedRef.current;
    const pool = laserPoolRef.current;

    if (metInst) {
      metInst.visible = active && !isLightQuality;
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
                phys.destroyedMeteors += 1;
                if (phys.destroyedMeteors === 5) {
                  onMeteorDestroyed?.();
                }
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

    // 7b. Super Raio X Mega-Beam Animation & Ray Corridor Vaporization (Zero GC)
    const beamGrp = superBeamGroupRef.current;
    if (beamGrp) {
      if (phys.superBeamActive && !phys.exploding) {
        phys.superBeamTimer -= delta;
        if (phys.superBeamTimer <= 0) {
          phys.superBeamActive = false;
          phys.superBeamTimer = 0;
          beamGrp.visible = false;
          callbacksRef.current.onSuperBeamStateChange?.(false);
        } else {
          const elapsed = SUPER_BEAM_DURATION - phys.superBeamTimer;
          const progress = elapsed / SUPER_BEAM_DURATION;
          const envelope =
            progress < 0.12 ? progress / 0.12 : Math.max(0, 1 - (progress - 0.12) / 0.88);
          const pulse = 0.88 + 0.18 * Math.sin(elapsed * 55);

          _v1.set(0, 0, -1).applyQuaternion(phys.shipQuat).normalize();
          beamGrp.visible = true;
          beamGrp.position.copy(phys.pos).addScaledVector(_v1, 0.16);
          beamGrp.quaternion.copy(phys.shipQuat);

          if (superBeamCoreRef.current) {
            superBeamCoreRef.current.scale.set(envelope * pulse, envelope * pulse, 1);
          }
          if (superBeamGlowRef.current) {
            superBeamGlowRef.current.scale.set(
              envelope * (1.05 + 0.25 * pulse),
              envelope * (1.05 + 0.25 * pulse),
              1,
            );
          }
          if (superBeamMuzzleRef.current) {
            superBeamMuzzleRef.current.scale.setScalar(0.7 + envelope * pulse * 0.9);
          }
          superBeamAssets.coreMat.opacity = 0.96 * envelope;
          superBeamAssets.glowMat.opacity = 0.64 * envelope;
          superBeamAssets.muzzleMat.opacity = 0.92 * envelope;

          // Vaporize all meteors inside the beam ray corridor
          for (let m = 0; m < activeMeteorCount; m += 1) {
            const mx = meteorsData.px[m] ?? 0;
            const my = meteorsData.py[m] ?? 0;
            const mz = meteorsData.pz[m] ?? 0;
            const mScale = meteorsData.scale[m] ?? 0.2;
            _v2.set(mx, my, mz);
            _diff.copy(_v2).sub(beamGrp.position);
            const proj = _diff.dot(_v1);
            if (proj >= 0 && proj <= SUPER_BEAM_LENGTH) {
              const perpDistSq = _diff.lengthSq() - proj * proj;
              const hitR = SUPER_BEAM_METEOR_PAD + mScale;
              if (perpDistSq <= hitR * hitR) {
                phys.destroyedMeteors += 1;
                if (phys.destroyedMeteors === 5) {
                  onMeteorDestroyed?.();
                }
                const rSq = mx * mx + mz * mz;
                const invScale = rSq > 0.01 ? (METEOR_WRAP_RADIUS * 0.94) / Math.sqrt(rSq) : 1;
                meteorsData.px[m] = -mx * invScale;
                meteorsData.pz[m] = -mz * invScale;
              }
            }
          }

          // Collect uncollected technology crystals along the Super Raio X beam path
          for (let j = 0; j < collectibles.length; j += 1) {
            const c = collectibles[j];
            if (!c || c.collected) continue;
            _diff.copy(c.pos).sub(beamGrp.position);
            const proj = _diff.dot(_v1);
            if (proj >= 0 && proj <= SUPER_BEAM_LENGTH) {
              const perpDistSq = _diff.lengthSq() - proj * proj;
              if (perpDistSq <= SUPER_BEAM_CRYSTAL_HIT_SQ) {
                c.collected = true;
                onCollectTechnology({ id: c.id, name: c.name, color: c.color });
              }
            }
          }
        }
      } else if (beamGrp.visible) {
        beamGrp.visible = false;
      }
    }

    // 8. Exhaust Thruster Cone Animation
    if (!phys.exploding && thrusterConeRef.current && thrusterMatRef.current) {
      const coneDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-9 * delta);
      const isThrusting =
        isForwardHeld || isBoost || isAutoTourActive || (isTouchFlight && !isBackwardHeld);
      const targetConeLen = isBoost ? 2.15 : isThrusting ? 1.35 : 0.2;
      const targetOpacity = isBoost ? 0.88 : isThrusting ? 0.62 : 0.14;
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

    // 9. Third-Person Chase Camera vs Cockpit First-Person Camera
    _v1.set(0, 0, -1).applyQuaternion(phys.shipQuat).normalize();

    const speedMag = phys.vel.length();
    const speedRatio = Math.min(1, speedMag / BOOST_MAX_SPEED);

    if (isCockpitCam && !phys.exploding) {
      _desiredCamPos.copy(phys.pos).addScaledVector(_v1, 0.14);
      camera.position.copy(_desiredCamPos);
      camera.quaternion.copy(phys.shipQuat);
    } else {
      const followDist = (phys.exploding ? 1.15 : 0.56) + speedRatio * 0.16;
      _vSide.set(0, 1, 0).applyQuaternion(phys.shipQuat);
      _camOffset
        .copy(_v1)
        .multiplyScalar(-followDist)
        .addScaledVector(_vSide, 0.18 + speedRatio * 0.04);

      _desiredCamPos.copy(phys.pos).add(_camOffset);
      _desiredLookAt.copy(phys.pos).addScaledVector(_v1, 0.95);

      const camDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-7.8 * delta);
      camera.position.lerp(_desiredCamPos, camDamp);
      camera.up.lerp(_vSide, prefersReducedMotion ? 1 : 1 - Math.exp(-6.5 * delta)).normalize();
      _currentLookAt.lerp(_desiredLookAt, prefersReducedMotion ? 1 : 1 - Math.exp(-10.5 * delta));
      camera.lookAt(_currentLookAt);
    }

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

    // Solar Critical Heat Proximity Vignette & Warning (pure DOM ref opacity)
    const hud = flightHudRefs?.current;
    const sunDistSq = phys.pos.lengthSq();
    if (!phys.exploding && sunDistSq < SOLAR_HEAT_WARN_SQ) {
      phys.enteredSolarHeat = true;
      const sunDist = Math.sqrt(Math.max(0.1, sunDistSq));
      const heatRatio = Math.min(1, Math.max(0.18, (4.6 - sunDist) / 2.2));
      if (hud?.solarVignette) hud.solarVignette.style.opacity = heatRatio.toFixed(2);
      if (hud?.solarWarningBanner && !phys.solarWarnVisible) {
        phys.solarWarnVisible = true;
        hud.solarWarningBanner.style.opacity = '1';
      }
    } else {
      if (phys.solarWarnVisible) {
        phys.solarWarnVisible = false;
        if (hud?.solarVignette) hud.solarVignette.style.opacity = '0';
        if (hud?.solarWarningBanner) hud.solarWarningBanner.style.opacity = '0';
      }
      if (phys.enteredSolarHeat && !phys.exploding && sunDistSq > SOLAR_HEAT_SAFE_SQ) {
        phys.enteredSolarHeat = false;
        onSurviveSolarHeat?.();
      }
    }

    // 10. Zero-SetState Telemetry HUD (Speed KM/H + RPM + Bar + Mini-Radar 80-100ms) + Target Lock
    const nowMs = performance.now();
    if (hud && nowMs - phys.lastRadarTime > 80) {
      phys.lastRadarTime = nowMs;
      const shipHeading = Math.atan2(_v1.x, -_v1.z);
      const cosH = Math.cos(-shipHeading);
      const sinH = Math.sin(-shipHeading);
      const radarRadiusPx = isMobile ? 38 : 49;

      for (let i = 0; i < celestialBodiesData.length; i += 1) {
        const body = celestialBodiesData[i];
        if (!body) continue;
        const dot = hud.radarDots[body.id];
        const bPos = bodyPositionsRef.current[body.id];
        if (!dot || !bPos) continue;
        const dx = bPos.x - phys.pos.x;
        const dz = bPos.z - phys.pos.z;
        const rx = dx * cosH - dz * sinH;
        const rz = dx * sinH + dz * cosH;
        let px = (rx / RADAR_MAX_WORLD) * radarRadiusPx;
        let py = (rz / RADAR_MAX_WORLD) * radarRadiusPx;
        const mag = Math.hypot(px, py);
        if (mag > radarRadiusPx && mag > 0.001) {
          const clampRatio = radarRadiusPx / mag;
          px *= clampRatio;
          py *= clampRatio;
        }
        dot.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }

      const vDot = hud.radarDots.voyager;
      if (vDot && voyagerPosRef) {
        const dx = voyagerPosRef.current.x - phys.pos.x;
        const dz = voyagerPosRef.current.z - phys.pos.z;
        const rx = dx * cosH - dz * sinH;
        const rz = dx * sinH + dz * cosH;
        let px = (rx / RADAR_MAX_WORLD) * radarRadiusPx;
        let py = (rz / RADAR_MAX_WORLD) * radarRadiusPx;
        const mag = Math.hypot(px, py);
        if (mag > radarRadiusPx && mag > 0.001) {
          const clampRatio = radarRadiusPx / mag;
          px *= clampRatio;
          py *= clampRatio;
        }
        vDot.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
    }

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

    // Target Lock detection across the 10 celestial bodies + Voyager Probe Easter Egg
    camera.getWorldDirection(_camForward);
    let bestTargetId: string | null = null;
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

    if (voyagerPosRef) {
      _toBody.copy(voyagerPosRef.current).sub(camera.position);
      if (_toBody.dot(_camForward) > 0.25) {
        _projVec.copy(voyagerPosRef.current).project(camera);
        if (_projVec.z >= -1 && _projVec.z < 1) {
          const vNdcSq = _projVec.x * _projVec.x + _projVec.y * _projVec.y;
          if (vNdcSq <= Math.min(bestNdcDistSq, VOYAGER_LOCK_RADIUS_SQ)) {
            bestNdcDistSq = vNdcSq;
            bestTargetId = 'voyager';
            bestNdcX = _projVec.x;
            bestNdcY = _projVec.y;
            bestBodyDistSq = _diff.copy(phys.pos).sub(voyagerPosRef.current).lengthSq();
          }
        }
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
          const bodyConfig =
            bestTargetId !== 'voyager'
              ? celestialBodiesMap.get(bestTargetId as CelestialBodyId)
              : undefined;
          const shortName =
            bestTargetId === 'voyager'
              ? 'VOYAGER'
              : (bodyConfig?.shortName[locale] ?? bestTargetId).toUpperCase();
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
      <primitive object={trailObj.line} />
      <group ref={rocketRootRef} visible={active && !isCockpitCam}>
        <primitive object={activeShipObject} />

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

      {/* Pre-allocated Zero-GC Super Raio X Mega-Beam */}
      <group ref={superBeamGroupRef} visible={false}>
        <mesh
          ref={superBeamMuzzleRef}
          geometry={superBeamAssets.muzzleGeo}
          material={superBeamAssets.muzzleMat}
          castShadow={false}
          receiveShadow={false}
          raycast={() => null}
        />
        <mesh
          ref={superBeamCoreRef}
          geometry={superBeamAssets.coreGeo}
          material={superBeamAssets.coreMat}
          castShadow={false}
          receiveShadow={false}
          frustumCulled={false}
          raycast={() => null}
        />
        <mesh
          ref={superBeamGlowRef}
          geometry={superBeamAssets.glowGeo}
          material={superBeamAssets.glowMat}
          castShadow={false}
          receiveShadow={false}
          frustumCulled={false}
          raycast={() => null}
        />
      </group>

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
