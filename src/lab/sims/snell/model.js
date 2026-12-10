/**
 * Snell's law — refraction at a flat boundary.
 *
 *   n1 sin θ1 = n2 sin θ2        sin θc = n2 / n1   (only when n1 > n2)
 *
 * Angles are measured from the normal. Past the critical angle there is no
 * refracted ray at all: total internal reflection.
 */

export function refraction({ n1, n2, angleDeg }) {
  const theta1 = (angleDeg * Math.PI) / 180;
  const sinTheta2 = (n1 / n2) * Math.sin(theta1);
  const critical = n1 > n2 ? Math.asin(n2 / n1) : null;
  const totalInternal = sinTheta2 > 1;

  return {
    theta1,
    theta2: totalInternal ? null : Math.asin(sinTheta2),
    theta2Deg: totalInternal ? null : (Math.asin(sinTheta2) * 180) / Math.PI,
    criticalAngleDeg: critical === null ? null : (critical * 180) / Math.PI,
    totalInternal
  };
}

/** Refracted angle in degrees, for the tests. */
export function refractedAngleDeg(n1, n2, angleDeg) {
  return refraction({ n1, n2, angleDeg }).theta2Deg;
}

/** Speed of light in a medium of index n. */
export function speedInMedium(n, c = 299792458) {
  return c / n;
}
