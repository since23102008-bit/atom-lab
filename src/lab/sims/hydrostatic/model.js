/**
 * Hydrostatic pressure — P = P0 + ρ g h.
 *
 * ρ in kg/m³, h in metres below the surface, result in pascals.
 */
export const G = 9.80665;
export const ATMOSPHERE = 101325; // Pa, standard atmosphere

export function gaugePressure({ density, depth, gravity = G }) {
  return density * gravity * depth;
}

export function absolutePressure({ density, depth, gravity = G, surface = ATMOSPHERE }) {
  return surface + gaugePressure({ density, depth, gravity });
}

/** Depth at which the absolute pressure reaches a given multiple of the surface pressure. */
export function depthForAtmospheres({ density, atmospheres, gravity = G }) {
  return ((atmospheres - 1) * ATMOSPHERE) / (density * gravity);
}
