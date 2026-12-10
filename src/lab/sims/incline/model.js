/**
 * A block on a rough inclined plane.
 *
 * Gravity pulls mg sin θ down the slope, friction pushes back with at most μmg cos θ.
 * The block only moves when tan θ beats μ; until then it sits still and the
 * friction actually holding it is the smaller, static value.
 *
 *   a = g(sin θ − μ cos θ)   N = mg cos θ   f_max = μN
 */
export const G = 9.81;
const rad = (deg) => (deg * Math.PI) / 180;

export function normalForce({ mass, angle }) {
  return mass * G * Math.cos(rad(angle));
}
export function maxFriction({ mass, angle, mu }) {
  return mu * normalForce({ mass, angle });
}
export function slidesAt({ angle, mu }) {
  return Math.tan(rad(angle)) > mu;
}
export function acceleration({ angle, mu }) {
  const a = G * (Math.sin(rad(angle)) - mu * Math.cos(rad(angle)));
  return a > 0 ? a : 0;
}
export function timeToSlide({ angle, mu, distance }) {
  const a = acceleration({ angle, mu });
  return a > 0 ? Math.sqrt((2 * distance) / a) : Infinity;
}
export function speedAtBottom({ angle, mu, distance }) {
  const a = acceleration({ angle, mu });
  return a > 0 ? Math.sqrt(2 * a * distance) : 0;
}
export function criticalAngle({ mu }) {
  return (Math.atan(mu) * 180) / Math.PI;
}
