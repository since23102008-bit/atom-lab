/**
 * Two-source interference — path difference at a point on a distant screen.
 *
 *   Δ = √(L² + (y + d/2)²) − √(L² + (y − d/2)²)
 *   I ∝ cos²(π Δ / λ)
 *   fringe spacing ≈ λ L / d      (small-angle, L ≫ d)
 */

export function pathDifference({ separation, distance, y }) {
  const upper = Math.sqrt(distance * distance + (y + separation / 2) ** 2);
  const lower = Math.sqrt(distance * distance + (y - separation / 2) ** 2);
  return Math.abs(upper - lower);
}

/** Intensity from 0 (dark) to 1 (bright). */
export function intensity({ separation, distance, y, wavelength }) {
  const delta = pathDifference({ separation, distance, y });
  return Math.cos((Math.PI * delta) / wavelength) ** 2;
}

/** Fringe spacing on the screen, small-angle approximation. */
export function fringeSpacing({ separation, distance, wavelength }) {
  return (wavelength * distance) / separation;
}

/** Path difference at the centre of the screen is zero for a symmetric setup. */
export function orderAt({ separation, distance, y, wavelength }) {
  return pathDifference({ separation, distance, y }) / wavelength;
}
