import * as THREE from 'three';

/**
 * Writes a 3D position on an inclined elliptical orbit directly into `out`
 * to avoid per-frame Vector3 allocations inside useFrame loops.
 */
export function computeEllipticalOrbitPositionInto(
  out: THREE.Vector3,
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
  return out.set(x, y, z);
}

/**
 * Computes a new 3D position on an inclined elliptical orbit around the origin (Sun).
 */
export function computeEllipticalOrbitPosition(
  orbitRadius: number,
  eccentricity: number,
  angle: number,
  inclination: number,
  scale = 1,
): THREE.Vector3 {
  return computeEllipticalOrbitPositionInto(
    new THREE.Vector3(),
    orbitRadius,
    eccentricity,
    angle,
    inclination,
    scale,
  );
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
