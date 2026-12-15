import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { PlanetId } from '../../types/portfolio';

interface CameraRigProps {
  selectedPlanet: PlanetId | null;
  focusedTechAnchor: THREE.Vector3 | null;
  planetPositionsRef: React.MutableRefObject<Record<PlanetId, THREE.Vector3>>;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  resetTrigger: number;
  onCameraMovedChange?: (moved: boolean) => void;
}

export function CameraRig({
  selectedPlanet,
  focusedTechAnchor,
  planetPositionsRef,
  isMobile,
  prefersReducedMotion,
  resetTrigger,
  onCameraMovedChange,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const targetLookAt = useRef(new THREE.Vector3(0, -0.7, 0));
  const targetCameraPos = useRef(
    new THREE.Vector3(0, isMobile ? 12.2 : 9.4, isMobile ? 34.5 : 33.5),
  );
  const isUserDragging = useRef(false);
  const overviewSettled = useRef(false);

  // Pre-allocated scratch vectors to avoid per-frame GC allocations
  const scratch = useMemo(
    () => ({
      dir: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      radialView: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      screenRight: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );

  // Reset user drag & settled flags when intentional selection or recenter trigger changes
  useEffect(() => {
    isUserDragging.current = false;
    overviewSettled.current = false;
    onCameraMovedChange?.(false);
  }, [selectedPlanet, focusedTechAnchor, isMobile, resetTrigger, onCameraMovedChange]);

  useFrame((_, delta) => {
    const damp = prefersReducedMotion ? 1 : 1 - Math.exp(-4.8 * delta);

    if (selectedPlanet) {
      const planetPos = planetPositionsRef.current[selectedPlanet];
      if (planetPos) {
        scratch.dir.copy(planetPos).normalize();
        if (scratch.dir.lengthSq() < 0.01) scratch.dir.set(0, 0, 1);
        scratch.tangent.set(-scratch.dir.z, 0, scratch.dir.x).normalize();

        const camDist = isMobile ? 5.8 : 5.4;
        scratch.radialView
          .copy(scratch.dir)
          .multiplyScalar(0.75)
          .addScaledVector(scratch.tangent, 0.66)
          .normalize();

        targetCameraPos.current.set(
          planetPos.x + scratch.radialView.x * camDist,
          planetPos.y + 0.45,
          planetPos.z + scratch.radialView.z * camDist,
        );

        scratch.forward.copy(planetPos).sub(targetCameraPos.current).normalize();
        scratch.screenRight.crossVectors(scratch.forward, scratch.up).normalize();
        const rightShift = isMobile ? 0 : 1.75;

        targetLookAt.current.copy(planetPos).addScaledVector(scratch.screenRight, rightShift);
        targetLookAt.current.y -= 0.52;
      }

      camera.position.lerp(targetCameraPos.current, damp);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt.current, damp);
        controlsRef.current.update();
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
      return;
    }

    // Overview mode: completely stable camera (no cursor parallax).
    // Once settled, let OrbitControls handle intentional drag/zoom cleanly with minimal work.
    if (!isUserDragging.current && !overviewSettled.current) {
      const baseY = isMobile ? 12.2 : 9.4;
      const baseZ = isMobile ? 34.5 : 33.5;
      targetLookAt.current.set(0, -0.7, 0);
      targetCameraPos.current.set(0, baseY, baseZ);

      camera.position.lerp(targetCameraPos.current, damp);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(targetLookAt.current, damp);
        controlsRef.current.update();

        if (
          camera.position.distanceToSquared(targetCameraPos.current) < 0.0004 &&
          controlsRef.current.target.distanceToSquared(targetLookAt.current) < 0.0004
        ) {
          camera.position.copy(targetCameraPos.current);
          controlsRef.current.target.copy(targetLookAt.current);
          controlsRef.current.update();
          overviewSettled.current = true;
        }
      }
    } else if (controlsRef.current) {
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.06}
      minDistance={6}
      maxDistance={44}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.64}
      onStart={() => {
        if (!selectedPlanet && !focusedTechAnchor) {
          isUserDragging.current = true;
          overviewSettled.current = true;
          onCameraMovedChange?.(true);
        }
      }}
    />
  );
}
