/**
 * Wave superposition — two travelling waves added point by point.
 *
 *   y1 = A1 sin(kx - ωt)
 *   y2 = A2 sin(kx - ωt + φ)
 *   y  = y1 + y2
 *
 * The resultant amplitude of two waves at a fixed phase difference follows
 * from the cosine rule: A = √(A1² + A2² + 2·A1·A2·cos φ). Fully constructive
 * at φ = 0, fully destructive at φ = π when the amplitudes match.
 */

export function waveAt({ amplitude, k, omega = 0, phase = 0, x = 0, t = 0 }) {
  return amplitude * Math.sin(k * x - omega * t + phase);
}

/** Amplitude of the sum of two waves with a fixed phase difference. */
export function resultantAmplitude({ a1, a2, phase = 0 }) {
  return Math.sqrt(a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(phase));
}

/** Sum of the two waves at one point. */
export function sumAt({ a1, a2, k, omega = 0, phase = 0, x = 0, t = 0 }) {
  return (
    waveAt({ amplitude: a1, k, omega, x, t }) +
    waveAt({ amplitude: a2, k, omega, phase, x, t })
  );
}

/** Wavelength from the wave number. */
export function wavelength(k) {
  return (2 * Math.PI) / k;
}

/** Beat frequency heard from two tones close in frequency. */
export function beatFrequency(f1, f2) {
  return Math.abs(f1 - f2);
}
