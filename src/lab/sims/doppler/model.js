/**
 * Doppler effect — a source moving through still air.
 *
 *   approaching:  f' = f · (v + vo) / (v - vs)
 *   receding:     f' = f · (v - vo) / (v + vs)
 *
 * v is the speed of sound in still air (343 m/s at 20 °C), vs the source speed,
 * vo the observer speed. The source must stay below the speed of sound; at
 * vs = v the wavefronts pile up (a shock) and the formula no longer applies.
 */

export const SOUND_SPEED = 343; // m/s in dry air at 20 °C

export function observedFrequency({
  sourceFrequency,
  soundSpeed = SOUND_SPEED,
  sourceSpeed = 0,
  observerSpeed = 0,
  approaching = true
}) {
  const numerator = soundSpeed + (approaching ? observerSpeed : -observerSpeed);
  const denominator = soundSpeed - (approaching ? sourceSpeed : -sourceSpeed);
  return (sourceFrequency * numerator) / denominator;
}

/** Both sides at once, the way the readout shows them. */
export function bothSides({ sourceFrequency, soundSpeed = SOUND_SPEED, sourceSpeed = 0, observerSpeed = 0 }) {
  return {
    approaching: observedFrequency({ sourceFrequency, soundSpeed, sourceSpeed, observerSpeed, approaching: true }),
    receding: observedFrequency({ sourceFrequency, soundSpeed, sourceSpeed, observerSpeed, approaching: false })
  };
}

/** Wavelength heard ahead of the source: λ' = (v - vs) / f. */
export function wavelengthAhead({ sourceFrequency, soundSpeed = SOUND_SPEED, sourceSpeed = 0 }) {
  return (soundSpeed - sourceSpeed) / sourceFrequency;
}

/** Wavelength left behind the source: λ' = (v + vs) / f. */
export function wavelengthBehind({ sourceFrequency, soundSpeed = SOUND_SPEED, sourceSpeed = 0 }) {
  return (soundSpeed + sourceSpeed) / sourceFrequency;
}

/** Mach number of the source. */
export function machNumber({ sourceSpeed, soundSpeed = SOUND_SPEED }) {
  return sourceSpeed / soundSpeed;
}
