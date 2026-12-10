/**
 * Pendulum — full nonlinear equation with RK4, physics only.
 *
 *   θ'' = −(g/L)·sin θ
 *
 * RK4 at a 2 ms step. The small-angle limit T ≈ 2π√(L/g) is the reference the
 * numeric result is checked against; at larger amplitudes the period grows,
 * which the model reproduces and the UI shows.
 */

export const G = 9.80665;

export function createPendulum({ length = 1, amplitudeDeg = 20, damping = 0, gravity = G } = {}) {
  const dt = 0.002;
  let t = 0;
  let theta = (amplitudeDeg * Math.PI) / 180;
  let omega = 0;
  let crossings = 0;
  let firstCrossing = null;
  let lastTheta = theta;
  let period = null;

  const accel = (th, om) => -(gravity / length) * Math.sin(th) - damping * om;

  function rk4(h) {
    const a1 = accel(theta, omega);
    const k1v = a1;
    const k1x = omega;

    const a2 = accel(theta + (h / 2) * k1x, omega + (h / 2) * k1v);
    const k2v = a2;
    const k2x = omega + (h / 2) * k1v;

    const a3 = accel(theta + (h / 2) * k2x, omega + (h / 2) * k2v);
    const k3v = a3;
    const k3x = omega + (h / 2) * k2v;

    const a4 = accel(theta + h * k3x, omega + h * k3v);
    const k4v = a4;
    const k4x = omega + h * k3v;

    theta += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    omega += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }

  return {
    get state() {
      return { t, theta, omega, period };
    },
    /** Advance by a fixed time slice (seconds). */
    step(seconds = dt) {
      let remaining = seconds;
      while (remaining > 0) {
        const h = Math.min(dt, remaining);
        remaining -= h;
        lastTheta = theta;
        rk4(h);
        t += h;
        // One positive-to-negative crossing happens per full period, so the
        // period is the gap between two consecutive crossings.
        if (lastTheta > 0 && theta <= 0) {
          crossings += 1;
          if (crossings === 1) firstCrossing = t;
          else if (crossings === 2) period = t - firstCrossing;
        }
      }
    },
    /** Simulate for a duration and return the measured period. */
    measure(durationSeconds = 12) {
      const steps = Math.round(durationSeconds / dt);
      for (let i = 0; i < steps; i += 1) this.step(dt);
      return period;
    }
  };
}

/** Small-angle period, T = 2π√(L/g). */
export function smallAnglePeriod(length, gravity = G) {
  return 2 * Math.PI * Math.sqrt(length / gravity);
}
