import * as THREE from 'three';

/**
 * Computes a 3D position on an inclined elliptical orbit around the origin (Sun).
 */
export function computeEllipticalOrbitPosition(
  orbitRadius: number,
  eccentricity: number,
  angle: number,
  inclination: number,
  scale = 1,
): THREE.Vector3 {
  const a = orbitRadius * scale;
  const b = a * Math.sqrt(Math.max(0.1, 1 - eccentricity * eccentricity));
  const x = Math.cos(angle) * a;
  const zFlat = Math.sin(angle) * b;
  const y = zFlat * Math.sin(inclination);
  const z = zFlat * Math.cos(inclination);
  return new THREE.Vector3(x, y, z);
}

/**
 * Generates closed elliptical orbit points for Three.js Line rendering.
 */
export function generateOrbitPoints(
  orbitRadius: number,
  eccentricity: number,
  inclination: number,
  segments = 128,
  scale = 1,
): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(
      computeEllipticalOrbitPosition(orbitRadius, eccentricity, angle, inclination, scale),
    );
  }
  return points;
}
