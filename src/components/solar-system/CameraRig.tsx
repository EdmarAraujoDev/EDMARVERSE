import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraInteractionState, CelestialBodyId } from '../../types/portfolio';

interface CameraRigProps {
  selectedBody: CelestialBodyId | null;
  selectedBodyRadius: number;
  hoveredBody: CelestialBodyId | null;
  focusedTechAnchor: THREE.Vector3 | null;
  bodyPositionsRef: React.MutableRefObject<Record<CelestialBodyId, THREE.Vector3>>;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  resetTrigger: number;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
}

export function CameraRig({
  selectedBody,
  selectedBodyRadius,
  hoveredBody,
  focusedTechAnchor,
  bodyPositionsRef,
  isMobile,
  prefersReducedMotion,
  resetTrigger,
  onCameraMovedChange,
  onCameraStateChange,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const targetLookAt = useRef(new THREE.Vector3(0, -0.8, 0));
  const targetCameraPos = useRef(new THREE.Vector3(0, isMobile ? 15.2 : 12.6, isMobile ? 46 : 42));
  const isUserDragging = useRef(false);
  const overviewSettled = useRef(false);
  const cameraStateRef = useRef<CameraInteractionState>('overview');

  // Pre-allocated scratch vectors to avoid per-frame GC allocations
  const scratch = useMemo(
    () => ({
      dir: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      radialView: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      screenRight: new THREE.Vector3(),
      guardOffset: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );

  const emitState = (next: CameraInteractionState) => {
    if (cameraStateRef.current !== next) {
      cameraStateRef.current = next;
      onCameraStateChange?.(next);
    }
  };

  // Reset user drag & settled flags when intentional selection or recenter trigger changes
  useEffect(() => {
    isUserDragging.current = false;
    overviewSettled.current = false;
    onCameraMovedChange?.(false);
    if (selectedBody) {
      emitState('transitioning');
    } else if (hoveredBody) {
      emitState('hovered');
    } else {
      emitState('transitioning');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBody, focusedTechAnchor, isMobile, resetTrigger]);

  // Reflect hover changes immediately while keeping camera steady in overview
  useEffect(() => {
    if (selectedBody || focusedTechAnchor) return;
    if (hoveredBody) {
      emitState('hovered');
    } else if (overviewSettled.current || isUserDragging.current) {
      emitState('overview');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredBody, selectedBody, focusedTechAnchor]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const damp = prefersReducedMotion ? 1 : 1 - Math.exp(-5.0 * delta);

    if (selectedBody) {
      const bodyPos = bodyPositionsRef.current[selectedBody];
      if (bodyPos) {
        if (selectedBody === 'sun') {
          const sunDist = Math.max(6.8, selectedBodyRadius * (isMobile ? 4.4 : 3.9));
          targetCameraPos.current.set(sunDist * 0.35, sunDist * 0.25, sunDist);
          targetLookAt.current.set(isMobile ? 0 : 1.2, -0.4, 0);
        } else {
          scratch.dir.copy(bodyPos).normalize();
          if (scratch.dir.lengthSq() < 0.01) scratch.dir.set(0, 0, 1);
          scratch.tangent.set(-scratch.dir.z, 0, scratch.dir.x).normalize();

          const camDist = Math.max(2.6, selectedBodyRadius * (isMobile ? 6.4 : 5.4));
          scratch.radialView
            .copy(scratch.dir)
            .multiplyScalar(0.75)
            .addScaledVector(scratch.tangent, 0.66)
            .normalize();

          targetCameraPos.current.set(
            bodyPos.x + scratch.radialView.x * camDist,
            bodyPos.y + Math.max(0.28, selectedBodyRadius * 0.65),
            bodyPos.z + scratch.radialView.z * camDist,
          );

          scratch.forward.copy(bodyPos).sub(targetCameraPos.current).normalize();
          scratch.screenRight.crossVectors(scratch.forward, scratch.up).normalize();
          const rightShift = isMobile ? 0 : Math.max(0.85, selectedBodyRadius * 1.65);

          targetLookAt.current.copy(bodyPos).addScaledVector(scratch.screenRight, rightShift);
          targetLookAt.current.y -= Math.max(0.25, selectedBodyRadius * 0.45);
        }

        // Anti-clipping guard against selected body surface
        scratch.guardOffset.copy(camera.position).sub(bodyPos);
        const minSafeBodyRadius = Math.max(1.25, selectedBodyRadius * 1.75);
        if (scratch.guardOffset.lengthSq() < minSafeBodyRadius * minSafeBodyRadius) {
          if (scratch.guardOffset.lengthSq() < 0.0001) scratch.guardOffset.set(0, 0.4, 1);
          scratch.guardOffset.normalize().multiplyScalar(minSafeBodyRadius);
          camera.position.copy(bodyPos).add(scratch.guardOffset);
        }
      }

      camera.position.lerp(targetCameraPos.current, damp);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt.current, damp);
        controlsRef.current.update();

        const settled =
          camera.position.distanceToSquared(targetCameraPos.current) < 0.015 &&
          controlsRef.current.target.distanceToSquared(targetLookAt.current) < 0.015;
        emitState(settled ? 'selected' : 'transitioning');
      }
      return;
    }

    if (focusedTechAnchor) {
      targetLookAt.current.copy(focusedTechAnchor);
      targetCameraPos.current.set(
        focusedTechAnchor.x * 0.65,
        focusedTechAnchor.y + 1.5,
        focusedTechAnchor.z + (isMobile ? 14 : 11),
      );
      camera.position.lerp(targetCameraPos.current, damp);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt.current, damp);
        controlsRef.current.update();
      }
      emitState('transitioning');
      return;
    }

    // Overview mode: anti-clipping guard against central Sun sphere
    const sunSafeRadius = isMobile ? 3.1 : 3.5;
    if (camera.position.lengthSq() < sunSafeRadius * sunSafeRadius) {
      if (camera.position.lengthSq() < 0.0001) camera.position.set(0, 1, sunSafeRadius);
      camera.position.normalize().multiplyScalar(sunSafeRadius);
    }

    if (!isUserDragging.current && !overviewSettled.current) {
      const baseY = isMobile ? 15.2 : 12.6;
      const baseZ = isMobile ? 46 : 42;
      targetLookAt.current.set(0, -0.8, 0);
      targetCameraPos.current.set(0, baseY, baseZ);

      camera.position.lerp(targetCameraPos.current, damp);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt.current, damp);
        controlsRef.current.update();

        if (
          camera.position.distanceToSquared(targetCameraPos.current) < 0.002 &&
          controlsRef.current.target.distanceToSquared(targetLookAt.current) < 0.002
        ) {
          camera.position.copy(targetCameraPos.current);
          controlsRef.current.target.copy(targetLookAt.current);
          controlsRef.current.update();
          overviewSettled.current = true;
          emitState(hoveredBody ? 'hovered' : 'overview');
        } else {
          emitState('transitioning');
        }
      }
    } else if (controlsRef.current) {
      controlsRef.current.update();
      emitState(hoveredBody ? 'hovered' : 'overview');
    }
  });

  const dynamicMinDistance = selectedBody ? Math.max(1.35, selectedBodyRadius * 2.2) : 8;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.06}
      minDistance={dynamicMinDistance}
      maxDistance={66}
      minPolarAngle={Math.PI * 0.14}
      maxPolarAngle={Math.PI * 0.66}
      onStart={() => {
        if (!selectedBody && !focusedTechAnchor) {
          isUserDragging.current = true;
          overviewSettled.current = true;
          onCameraMovedChange?.(true);
        }
      }}
    />
  );
}
