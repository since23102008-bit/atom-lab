/**
 * A block lowered into a liquid.
 *
 * The liquid pushes up with the weight of the liquid the block pushes aside.
 * A block lighter than the liquid floats with only part of it under the surface;
 * a heavier one sinks and keeps the full buoyant force.
 *
 *   F_b = ρ_fluid · g · V_submerged   fraction under = ρ_body / ρ_fluid
 */
export const G = 9.81;

export function weight({ mass, g = G }) {
  return mass * g;
}
export function buoyantForce({ fluidDensity, volume, g = G }) {
  return fluidDensity * g * volume;
}
export function floats({ bodyDensity, fluidDensity }) {
  return bodyDensity <= fluidDensity;
}
export function submergedFraction({ bodyDensity, fluidDensity }) {
  return Math.min(1, bodyDensity / fluidDensity);
}
export function submergedVolume({ volume, bodyDensity, fluidDensity }) {
  return volume * submergedFraction({ bodyDensity, fluidDensity });
}
export function apparentWeight({ mass, volume, bodyDensity, fluidDensity }) {
  const up = buoyantForce({ fluidDensity, volume: submergedVolume({ volume, bodyDensity, fluidDensity }) });
  return weight({ mass }) - up;
}
