/**
 * A body moving in a circle at constant speed.
 *
 * The speed does not change, but the direction does, so there is always an
 * acceleration pointing at the centre of size v²/r.
 *
 *   a = v²/r   T = 2πr/v   F = mv²/r   tan θ = v²/(rg) for a banked track
 */
export const G = 9.81;

export function centripetalAcceleration({ speed, radius }) {
  return (speed * speed) / radius;
}
export function period({ speed, radius }) {
  return (2 * Math.PI * radius) / speed;
}
export function centripetalForce({ mass, speed, radius }) {
  return (mass * speed * speed) / radius;
}
export function bankingAngle({ speed, radius, g = G }) {
  return (Math.atan((speed * speed) / (radius * g)) * 180) / Math.PI;
}
