/**
 * pH model: a weak monoprotic acid titrated with a strong base.
 *
 * The pH comes from the charge balance, solved by bisection on a log grid, so the
 * curve has no jump at the equivalence point. Concentrations in mol/L.
 */

export const KW = 1e-14;

function acidFraction(h, ka) {
  return ka / (ka + h);
}

/** Charge balance residual for the system; its root is [H+]. */
export function chargeResidual(h, { ca = 0, ka = 1.8e-5, cb = 0, cs = 0 }) {
  const oh = KW / h;
  return h + cb - oh - cs - ca * acidFraction(h, ka);
}

/** [H+] that satisfies the charge balance. */
export function hydrogenIon({ ca = 0, ka = 1.8e-5, cb = 0, cs = 0 } = {}) {
  let low = -14;
  let high = 1;
  let fLow = chargeResidual(10 ** low, { ca, ka, cb, cs });
  for (let i = 0; i < 200; i += 1) {
    const mid = (low + high) / 2;
    const fMid = chargeResidual(10 ** mid, { ca, ka, cb, cs });
    if (Math.sign(fMid) === Math.sign(fLow)) {
      low = mid;
      fLow = fMid;
    } else {
      high = mid;
    }
  }
  return 10 ** ((low + high) / 2);
}

export function pHOf(system) {
  return -Math.log10(hydrogenIon(system));
}

/** Titration curve: base added in mL against pH. */
export function titrationCurve({ acidVolumeMl = 25, acidConcentration = 0.1, baseConcentration = 0.1, ka = 1.8e-5, steps = 120 } = {}) {
  const acidMoles = (acidVolumeMl / 1000) * acidConcentration;
  const equivalenceMl = (acidMoles / baseConcentration) * 1000;
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const baseMl = (equivalenceMl * 1.6 * i) / steps;
    const totalVolume = (acidVolumeMl + baseMl) / 1000;
    const ca = acidMoles / totalVolume;
    const cb = ((baseMl / 1000) * baseConcentration) / totalVolume;
    points.push({ baseMl, pH: -Math.log10(hydrogenIon({ ca, ka, cb })) });
  }
  return { equivalenceMl, points };
}
