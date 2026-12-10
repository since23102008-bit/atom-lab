/**
 * Mass on a spring — simple harmonic motion, frictionless.
 *
 *   ω = √(k/m)   T = 2π√(m/k)   x(t) = A cos ωt   E = ½ k A²
 */
export function angularFrequency({ k, m }) {
  return Math.sqrt(k / m);
}
export function period({ k, m }) {
  return 2 * Math.PI * Math.sqrt(m / k);
}
export function displacement({ k, m, amplitude, time }) {
  return amplitude * Math.cos(angularFrequency({ k, m }) * time);
}
export function velocity({ k, m, amplitude, time }) {
  const w = angularFrequency({ k, m });
  return -amplitude * w * Math.sin(w * time);
}
export function totalEnergy({ k, amplitude }) {
  return 0.5 * k * amplitude * amplitude;
}
