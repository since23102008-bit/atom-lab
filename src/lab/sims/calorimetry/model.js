/**
 * Calorimetry — two bodies exchange heat until they share one temperature.
 *
 *   m1 c1 (T1 - Tf) = m2 c2 (Tf - T2)   =>   Tf = (m1 c1 T1 + m2 c2 T2) / (m1 c1 + m2 c2)
 *
 * Isolated system, no phase change, constant specific heats in J/(kg·K).
 */
export const SPECIFIC_HEAT = { water: 4186, aluminium: 897, copper: 385, iron: 449 };

export function finalTemperature({ m1, c1, t1, m2, c2, t2 }) {
  return (m1 * c1 * t1 + m2 * c2 * t2) / (m1 * c1 + m2 * c2);
}

/** Heat that moves from the hotter body to the colder one, in joules. */
export function heatTransferred({ m1, c1, t1, m2, c2, t2 }) {
  const tf = finalTemperature({ m1, c1, t1, m2, c2, t2 });
  return Math.abs(m1 * c1 * (t1 - tf));
}
