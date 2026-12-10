/**
 * Orbit model: a planet on a Kepler ellipse around the Sun.
 *
 * Position comes from the mean anomaly with Kepler's equation solved by Newton
 * iteration, so the orbit stays closed however long it runs. Units are
 * astronomical units and years, which keeps GM_sun = 4*pi^2.
 */

export const GM = 4 * Math.PI ** 2; // AU^3 / year^2

/** Solve M = E - e*sin(E) for the eccentric anomaly. */
export function solveKepler(meanAnomaly, eccentricity, tolerance = 1e-12) {
  let eccentric = meanAnomaly;
  for (let i = 0; i < 60; i += 1) {
    const f = eccentric - eccentricity * Math.sin(eccentric) - meanAnomaly;
    const fp = 1 - eccentricity * Math.cos(eccentric);
    const next = eccentric - f / fp;
    if (Math.abs(next - eccentric) < tolerance) return next;
    eccentric = next;
  }
  return eccentric;
}

/** Position in AU on the ellipse, Sun at a focus. */
export function positionAt(meanAnomaly, { semiMajorAxis = 1, eccentricity = 0.0167 } = {}) {
  const E = solveKepler(meanAnomaly, eccentricity);
  const x = semiMajorAxis * (Math.cos(E) - eccentricity);
  const y = semiMajorAxis * Math.sqrt(1 - eccentricity ** 2) * Math.sin(E);
  return { x, y, eccentricAnomaly: E };
}

/** Orbital period in years for a semi-major axis in AU (Kepler's third law). */
export function periodYears(semiMajorAxis) {
  return Math.sqrt(semiMajorAxis ** 3);
}

/** Speed in AU/year at a radius, from the vis-viva equation. */
export function speedAt(radius, semiMajorAxis) {
  return Math.sqrt(GM * (2 / radius - 1 / semiMajorAxis));
}

export function createOrbit({ semiMajorAxis = 1, eccentricity = 0.0167, daysPerSecond = 20 } = {}) {
  const period = periodYears(semiMajorAxis);
  const state = { t: 0, meanAnomaly: 0, x: 0, y: 0, radius: semiMajorAxis * (1 - eccentricity), speed: 0 };

  const update = () => {
    state.meanAnomaly = (2 * Math.PI * state.t) / period;
    const point = positionAt(state.meanAnomaly, { semiMajorAxis, eccentricity });
    state.x = point.x;
    state.y = point.y;
    state.radius = Math.hypot(point.x, point.y);
    state.speed = speedAt(state.radius, semiMajorAxis);
  };

  update();

  return {
    state,
    period,
    eccentricity,
    semiMajorAxis,
    step(dt) {
      state.t += (dt * daysPerSecond) / 365.25;
      update();
    },
    /** Closed-form check: after one full period the planet must be back where it started. */
    checkClosure() {
      const start = positionAt(0, { semiMajorAxis, eccentricity });
      const after = positionAt(2 * Math.PI, { semiMajorAxis, eccentricity });
      return Math.hypot(after.x - start.x, after.y - start.y);
    }
  };
}
