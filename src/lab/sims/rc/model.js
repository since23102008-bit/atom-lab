/**
 * RC charging — a capacitor charging through a resistor from a fixed source.
 *
 *   τ = R C
 *   Vc(t) = V (1 − e^(−t/τ))
 *   I(t)  = (V / R) e^(−t/τ)
 *
 * R in ohms, C in farads, t in seconds.
 */

export function timeConstant({ resistance, capacitance }) {
  return resistance * capacitance;
}

export function charging({ emf, resistance, capacitance, time }) {
  const tau = timeConstant({ resistance, capacitance });
  const vc = emf * (1 - Math.exp(-time / tau));
  const current = (emf / resistance) * Math.exp(-time / tau);
  const charge = capacitance * vc;
  return { tau, vc, current, charge, fraction: vc / emf };
}

/** Time to reach a given fraction of the source voltage: t = −τ ln(1 − f). */
export function timeToFraction({ resistance, capacitance, fraction }) {
  return -timeConstant({ resistance, capacitance }) * Math.log(1 - fraction);
}
