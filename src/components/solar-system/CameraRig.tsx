import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraInteractionState, CelestialBodyId } from '../../types/portfolio';

export interface CameraRigHandle {
  nudgeOrbit: (deltaAzimuth: number, deltaPolar: number) => void;
}

interface CameraRigProps {
  selectedBody: CelestialBodyId | null;
  selectedBodyRadius: number;
  focusedCommunityStarPos?: THREE.Vector3 | null;
  hoveredBody: CelestialBodyId | null;
  isDetailDrawerOpen: boolean;
  isFlightMode: boolean;
  isDraggingRef?: React.MutableRefObject<boolean>;
  bodyPositionsRef: React.MutableRefObject<Record<CelestialBodyId, THREE.Vector3>>;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  resetTrigger: number;
  onCameraMovedChange?: (moved: boolean) => void;
  onCameraStateChange?: (state: CameraInteractionState) => void;
}

export const CameraRig = forwardRef<CameraRigHandle, CameraRigProps>(function CameraRig(
  {
    selectedBody,
    selectedBodyRadius,
    focusedCommunityStarPos = null,
    hoveredBody,
    isDetailDrawerOpen,
    isFlightMode,
    isDraggingRef,
    bodyPositionsRef,
    isMobile,
    prefersReducedMotion,
    resetTrigger,
    onCameraMovedChange,
    onCameraStateChange,
  },
  ref,
) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const targetLookAt = useRef(new THREE.Vector3(0, -0.8, 0));
  const targetCameraPos = useRef(new THREE.Vector3(0, isMobile ? 14.5 : 11.8, isMobile ? 42 : 36));
  const isUserDragging = useRef(false);
  const overviewSettled = useRef(false);
  const cameraStateRef = useRef<CameraInteractionState>('overview');

  // Pre-allocated scratch objects to avoid per-frame GC allocations
  const scratch = useMemo(
    () => ({
      dir: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      radialView: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      screenRight: new THREE.Vector3(),
      guardOffset: new THREE.Vector3(),
      spherical: new THREE.Spherical(),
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

  useImperativeHandle(
    ref,
    () => ({
      nudgeOrbit: (deltaAzimuth: number, deltaPolar: number) => {
        const controls = controlsRef.current;
        if (!controls) return;
        isUserDragging.current = true;
        overviewSettled.current = true;
        scratch.guardOffset.copy(camera.position).sub(controls.target);
        scratch.spherical.setFromVector3(scratch.guardOffset);
        scratch.spherical.theta += deltaAzimuth;
        scratch.spherical.phi = THREE.MathUtils.clamp(
          scratch.spherical.phi + deltaPolar,
          Math.PI * 0.14,
          Math.PI * 0.66,
        );
        scratch.guardOffset.setFromSpherical(scratch.spherical);
        camera.position.copy(controls.target).add(scratch.guardOffset);
        controls.update();
        onCameraMovedChange?.(true);
      },
    }),
    [camera, onCameraMovedChange, scratch],
  );

  useEffect(() => {
    isUserDragging.current = false;
    overviewSettled.current = false;
    onCameraMovedChange?.(false);
    if (selectedBody) {
      emitState('transitioning');
    } else if (focusedCommunityStarPos) {
      emitState('transitioning');
    } else if (hoveredBody) {
      emitState('hovered');
    } else {
      emitState('transitioning');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBody, focusedCommunityStarPos, isDetailDrawerOpen, isFlightMode, isMobile, resetTrigger]);

  useEffect(() => {
    if (selectedBody) return;
    if (hoveredBody) {
      emitState('hovered');
    } else if (overviewSettled.current || isUserDragging.current) {
      emitState('overview');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredBody, selectedBody]);

  useFrame((_, rawDelta) => {
    if (isFlightMode) return;
    const delta = Math.min(rawDelta, 0.05);
    const damp = prefersReducedMotion ? 1 : 1 - Math.exp(-5.0 * delta);

    if (selectedBody) {
      const bodyPos = bodyPositionsRef.current[selectedBody];
      if (bodyPos) {
        if (selectedBody === 'sun') {
          const sunDist = Math.max(7.0, selectedBodyRadius * (isMobile ? 4.4 : 3.9));
          targetCameraPos.current.set(sunDist * 0.35, sunDist * 0.25, sunDist);
          targetLookAt.current.set(isMobile || !isDetailDrawerOpen ? 0 : 1.15, -0.3, 0);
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
          const rightShift =
            isMobile || !isDetailDrawerOpen ? 0 : Math.max(0.85, selectedBodyRadius * 1.55);

          targetLookAt.current.copy(bodyPos).addScaledVector(scratch.screenRight, rightShift);
          targetLookAt.current.y -= Math.max(0.2, selectedBodyRadius * 0.35);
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

      if (!isUserDragging.current) {
        camera.position.lerp(targetCameraPos.current, damp);
      }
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

    // Overview / Focused Community Star mode: anti-clipping guard against central Sun sphere
    const sunSafeRadius = isMobile ? 3.1 : 3.5;
    if (camera.position.lengthSq() < sunSafeRadius * sunSafeRadius) {
      if (camera.position.lengthSq() < 0.0001) camera.position.set(0, 1, sunSafeRadius);
      camera.position.normalize().multiplyScalar(sunSafeRadius);
    }

    if (focusedCommunityStarPos) {
      targetLookAt.current.copy(focusedCommunityStarPos);
      targetCameraPos.current.set(
        focusedCommunityStarPos.x * 0.88 + 0.8,
        focusedCommunityStarPos.y + 0.75,
        focusedCommunityStarPos.z + 4.2,
      );
      if (!isUserDragging.current) {
        camera.position.lerp(targetCameraPos.current, damp);
      }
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

    if (!isUserDragging.current && !overviewSettled.current) {
      const baseY = isMobile ? 14.5 : 11.8;
      const baseZ = isMobile ? 42 : 36;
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
      enabled={!isFlightMode && !isDetailDrawerOpen}
      enablePan={false}
      enableDamping
      dampingFactor={0.06}
      minDistance={focusedCommunityStarPos ? 1.5 : dynamicMinDistance}
      maxDistance={85}
      minPolarAngle={Math.PI * 0.14}
      maxPolarAngle={Math.PI * 0.66}
      onStart={() => {
        if (isDraggingRef) isDraggingRef.current = true;
        isUserDragging.current = true;
        overviewSettled.current = true;
        onCameraMovedChange?.(true);
      }}
      onEnd={() => {
        if (isDraggingRef) isDraggingRef.current = false;
      }}
    />
  );
});
