/**
 * Projectile motion — physics only, no DOM.
 *
 * With no air resistance the trajectory is analytic:
 *   x = v0·cosθ·t,  y = v0·sinθ·t − ½·g·t²
 * With drag the model integrates the same equations numerically with a fixed
 * step (semi-implicit Euler) and a quadratic drag force −k·|v|·v.
 * SI units throughout: metres, seconds, m/s, radians internally.
 */

export const G = 9.80665; // standard gravity, NIST/CODATA

export function createProjectile({
  speed = 20, // v0, m/s
  angleDeg = 45,
  height = 0, // launch height above ground, m
  drag = 0, // 0 = vacuum, 0.02 = light drag
  gravity = G
} = {}) {
  const angle = (angleDeg * Math.PI) / 180;
  let t = 0;
  let x = 0;
  let y = height;
  let vx = speed * Math.cos(angle);
  let vy = speed * Math.sin(angle);
  let landed = false;
  const dt = 0.001;
  const trail = [{ x, y }];

  function accel(currentVx, currentVy) {
    const v = Math.hypot(currentVx, currentVy);
    return {
      ax: -drag * v * currentVx,
      ay: -gravity - drag * v * currentVy
    };
  }

  return {
    get state() {
      return { t, x, y, vx, vy, landed };
    },
    trail,
    /** Advance by a fixed time slice, stopping at the ground. */
    step(seconds = dt) {
      if (landed) return;
      let remaining = seconds;
      while (remaining > 0 && !landed) {
        const h = Math.min(dt, remaining);
        remaining -= h;
        if (drag === 0) {
          t += h;
          x += vx * h;
          y += vy * h - 0.5 * gravity * h * h;
          vy -= gravity * h;
        } else {
          const { ax, ay } = accel(vx, vy);
          vx += ax * h;
          vy += ay * h;
          x += vx * h;
          y += vy * h;
          t += h;
        }
        if (y <= 0 && t > 0) {
          // linear interpolation back to the ground plane
          const overshoot = y < 0 ? -y / Math.max(1e-6, Math.abs(vy)) : 0;
          y = 0;
          x = Math.max(0, x - Math.abs(vx) * overshoot);
          landed = true;
        }
        if (trail.length < 4000) trail.push({ x, y });
      }
    },
    /** Run to impact and return the key numbers. */
    runToLanding(maxSeconds = 120) {
      while (!landed && t < maxSeconds) this.step(0.01);
      return { range: x, flightTime: t, impactSpeed: Math.hypot(vx, vy) };
    }
  };
}

/** Analytic range for a launch from ground level with no drag. */
export function analyticRange(speed, angleDeg, gravity = G) {
  const angle = (angleDeg * Math.PI) / 180;
  return (speed * speed * Math.sin(2 * angle)) / gravity;
}

/** Analytic maximum height for a launch from ground level with no drag. */
export function analyticMaxHeight(speed, angleDeg, gravity = G) {
  const angle = (angleDeg * Math.PI) / 180;
  const vy = speed * Math.sin(angle);
  return (vy * vy) / (2 * gravity);
}
