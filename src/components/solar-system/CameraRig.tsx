import { useEffect, useRef } from 'react';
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
}

export function CameraRig({
  selectedPlanet,
  focusedTechAnchor,
  planetPositionsRef,
  isMobile,
  prefersReducedMotion,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, pointer } = useThree();

  const targetLookAt = useRef(new THREE.Vector3(0, -0.5, 0));
  const targetCameraPos = useRef(
    new THREE.Vector3(0, isMobile ? 12.2 : 9.4, isMobile ? 34.5 : 33.5),
  );
  const isUserDragging = useRef(false);

  // Reset user drag override whenever selection changes
  useEffect(() => {
    isUserDragging.current = false;
  }, [selectedPlanet, focusedTechAnchor]);

  useFrame((_, delta) => {
    const damp = prefersReducedMotion ? 1 : 1 - Math.exp(-4.5 * delta);

    if (selectedPlanet) {
      const planetPos = planetPositionsRef.current[selectedPlanet];
      if (planetPos) {
        const dir = planetPos.clone().normalize();
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
        const tangent = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

        // Always position camera outside the planet's orbit so the Sun never occludes it
        const camDist = isMobile ? 5.8 : 5.4;
        const radialView = dir
          .clone()
          .multiplyScalar(0.75)
          .addScaledVector(tangent, 0.66)
          .normalize();
        targetCameraPos.current.set(
          planetPos.x + radialView.x * camDist,
          planetPos.y + 0.45,
          planetPos.z + radialView.z * camDist,
        );

        // Shift lookAt toward screen-right & slightly down so the planet sits clear of the right drawer and bottom timeline
        const forward = planetPos.clone().sub(targetCameraPos.current).normalize();
        const screenRight = new THREE.Vector3()
          .crossVectors(forward, new THREE.Vector3(0, 1, 0))
          .normalize();
        const rightShift = isMobile ? 0 : 1.75;
        targetLookAt.current
          .copy(planetPos)
          .addScaledVector(screenRight, rightShift)
          .add(new THREE.Vector3(0, -0.52, 0));
      }
    } else if (focusedTechAnchor) {
      targetLookAt.current.copy(focusedTechAnchor);
      targetCameraPos.current.set(
        focusedTechAnchor.x * 0.65,
        focusedTechAnchor.y + 1.5,
        focusedTechAnchor.z + (isMobile ? 14 : 11),
      );
    } else {
      const baseY = isMobile ? 12.2 : 9.4;
      const baseZ = isMobile ? 34.5 : 33.5;
      const parallaxX = prefersReducedMotion || isMobile ? 0 : pointer.x * 1.4;
      const parallaxY = prefersReducedMotion || isMobile ? 0 : pointer.y * 0.9;

      targetLookAt.current.set(parallaxX * 0.25, -0.7 + parallaxY * 0.2, 0);
      if (!isUserDragging.current) {
        targetCameraPos.current.set(parallaxX, baseY + parallaxY, baseZ);
      }
    }

    if (!isUserDragging.current || selectedPlanet || focusedTechAnchor) {
      camera.position.lerp(targetCameraPos.current, damp);
    }

    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAt.current, damp);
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
      maxDistance={42}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.64}
      onStart={() => {
        if (!selectedPlanet && !focusedTechAnchor) {
          isUserDragging.current = true;
        }
      }}
    />
  );
}
