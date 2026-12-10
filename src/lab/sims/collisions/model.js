/**
 * Two blocks colliding on a straight track.
 *
 * The restitution coefficient e sets how much of the approach speed comes back:
 * e = 1 is perfectly elastic, e = 0 is a perfectly inelastic hit where the two
 * blocks travel on together. Momentum is conserved for every e; kinetic energy
 * is conserved only at e = 1.
 *
 *   v1 = ((m1 − e·m2)·u1 + (1 + e)·m2·u2) / (m1 + m2)
 *   v2 = ((m2 − e·m1)·u2 + (1 + e)·m1·u1) / (m1 + m2)
 */
export function finalVelocities({ m1, u1, m2, u2, restitution = 1 }) {
  const e = Math.min(1, Math.max(0, restitution));
  const total = m1 + m2;
  return {
    v1: ((m1 - e * m2) * u1 + (1 + e) * m2 * u2) / total,
    v2: ((m2 - e * m1) * u2 + (1 + e) * m1 * u1) / total
  };
}
export function momentum({ m1, u1, m2, u2 }) {
  return m1 * u1 + m2 * u2;
}
export function kineticEnergy({ m1, u1, m2, u2 }) {
  return 0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2;
}
export function energyLost({ m1, u1, m2, u2, restitution = 1 }) {
  const { v1, v2 } = finalVelocities({ m1, u1, m2, u2, restitution });
  return kineticEnergy({ m1, u1, m2, u2 }) - kineticEnergy({ m1, u1: v1, m2, u2: v2 });
}
