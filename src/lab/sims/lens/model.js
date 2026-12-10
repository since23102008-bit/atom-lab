/**
 * Thin lens — the lens equation, physics only.
 *
 *   1/f = 1/u + 1/v        m = -v/u        P = 1/f (dioptres)
 *
 * Sign convention (the one the UI states under the sim): u is the object
 * distance in front of the lens, f is positive for a converging lens. v comes
 * out positive for a real image behind the lens and negative for a virtual
 * image on the object side; a negative magnification means an inverted image.
 */

/**
 * Image position and magnification for a thin lens. f is positive for a
 * converging lens and negative for a diverging one, which puts v negative
 * (a virtual, upright, reduced image on the object side).
 */
export function imageOf({ objectDistance, focalLength }) {
  const u = objectDistance;
  const f = focalLength;
  if (!(u > 0) || !f) return { v: NaN, magnification: NaN, real: false, upright: false, atInfinity: false };

  const inverse = 1 / f - 1 / u;
  // Object at the focal point: the outgoing rays are parallel, the image is at
  // infinity. Report it instead of dividing by ~zero.
  if (Math.abs(inverse) < 1e-12) {
    return { v: Infinity, magnification: -Infinity, real: false, upright: false, atInfinity: true };
  }

  const v = 1 / inverse;
  const magnification = -v / u;
  return { v, magnification, real: v > 0, upright: magnification > 0, atInfinity: false };
}

/** Lens power in dioptres for a focal length in metres. */
export function lensPower(focalLength) {
  return 1 / focalLength;
}

/** Thin-lens equation solved for v, kept for the tests. */
export function imageDistance(objectDistance, focalLength) {
  return 1 / (1 / focalLength - 1 / objectDistance);
}
