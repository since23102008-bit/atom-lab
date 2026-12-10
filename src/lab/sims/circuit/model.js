/**
 * DC circuit — Ohm's law with two resistors, series and parallel.
 *
 * Series:   R = R1 + R2,  I = V/R,  the same current in both, V = V1 + V2
 * Parallel: 1/R = 1/R1 + 1/R2,  the same voltage across both, I = I1 + I2
 *
 * Ideal wires, ideal source (no internal resistance), resistors at a fixed
 * temperature. The numbers are closed form, so the tests compare them exactly.
 */

export function circuit({ emf, r1, r2, mode = 'series' }) {
  const series = mode === 'series';
  const equivalent = series ? r1 + r2 : (r1 * r2) / (r1 + r2);
  const current = emf / equivalent;

  const v1 = series ? current * r1 : emf;
  const v2 = series ? current * r2 : emf;
  const i1 = series ? current : emf / r1;
  const i2 = series ? current : emf / r2;

  return {
    mode,
    equivalent,
    current,
    v1,
    v2,
    i1,
    i2,
    power: emf * current,
    power1: v1 * i1,
    power2: v2 * i2
  };
}

/** Equivalent resistance of two resistors in series. */
export function seriesResistance(r1, r2) {
  return r1 + r2;
}

/** Equivalent resistance of two resistors in parallel. */
export function parallelResistance(r1, r2) {
  return (r1 * r2) / (r1 + r2);
}
