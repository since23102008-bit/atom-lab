/**
 * Ideal gas — PV = nRT with R = 8.314 J/(mol·K).
 *
 * Volume comes in litres and pressure out in kPa, which is what the panel
 * shows; the conversion happens here so the tests can use SI.
 */

export const R = 8.314462618;

export function pressure({ moles, temperature, volumeLitres }) {
  const cubicMetres = volumeLitres / 1000;
  return (moles * R * temperature) / cubicMetres; // Pa
}

export function pressureKPa({ moles, temperature, volumeLitres }) {
  return pressure({ moles, temperature, volumeLitres }) / 1000;
}

/** Temperature for a given pressure and volume, in kelvin. */
export function temperature({ moles, pressurePa, volumeLitres }) {
  return (pressurePa * (volumeLitres / 1000)) / (moles * R);
}

/** Number of moles from pressure, volume and temperature. */
export function moles({ pressurePa, volumeLitres, temperature }) {
  return (pressurePa * (volumeLitres / 1000)) / (R * temperature);
}
