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
  const targetCameraPos = useRef(new THREE.Vector3(0, isMobile ? 11.5 : 8.8, isMobile ? 32 : 28.5));
  const isUserDragging = useRef(false);

  // Reset user drag override whenever selection changes
  useEffect(() => {
    isUserDragging.current = false;
  }, [selectedPlanet, focusedTechAnchor]);

  useFrame(() => {
    const lerpSpeed = prefersReducedMotion ? 0.35 : 0.065;

    if (selectedPlanet) {
      const planetPos = planetPositionsRef.current[selectedPlanet];
      if (planetPos) {
        // Frame planet slightly left so right-hand info panel never covers it on desktop
        const lateralOffset = isMobile ? 0 : 1.8;
        targetLookAt.current.set(planetPos.x + lateralOffset, planetPos.y, planetPos.z);

        const dir = planetPos.clone().normalize();
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
        // Tangential offset frames the planet's lit/shadowed terminator against deep space
        const tangent = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

        const camDist = isMobile ? 5.8 : 5.2;
        targetCameraPos.current.set(
          planetPos.x + dir.x * (camDist * 0.55) + tangent.x * (camDist * 0.78),
          planetPos.y + 1.35,
          planetPos.z + dir.z * (camDist * 0.55) + tangent.z * (camDist * 0.78) + 1.2,
        );
      }
    } else if (focusedTechAnchor) {
      targetLookAt.current.copy(focusedTechAnchor);
      targetCameraPos.current.set(
        focusedTechAnchor.x * 0.65,
        focusedTechAnchor.y + 1.5,
        focusedTechAnchor.z + (isMobile ? 14 : 11),
      );
    } else {
      const baseY = isMobile ? 11.5 : 8.8;
      const baseZ = isMobile ? 32 : 28.5;
      const parallaxX = prefersReducedMotion || isMobile ? 0 : pointer.x * 1.4;
      const parallaxY = prefersReducedMotion || isMobile ? 0 : pointer.y * 0.9;

      targetLookAt.current.set(parallaxX * 0.25, -0.7 + parallaxY * 0.2, 0);
      if (!isUserDragging.current) {
        targetCameraPos.current.set(parallaxX, baseY + parallaxY, baseZ);
      }
    }

    if (!isUserDragging.current || selectedPlanet || focusedTechAnchor) {
      camera.position.lerp(targetCameraPos.current, lerpSpeed);
    }

    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAt.current, lerpSpeed);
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
