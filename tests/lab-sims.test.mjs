/** Numeric checks for the orbit and pH models. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrbit, positionAt, periodYears, speedAt } from '../src/lab/sims/orbit/model.js';
import { pHOf, titrationCurve, hydrogenIon } from '../src/lab/sims/ph/model.js';

test('Earth orbit closes after one period', () => {
  const orbit = createOrbit({ semiMajorAxis: 1, eccentricity: 0.0167 });
  assert.ok(orbit.period > 0.99 && orbit.period < 1.01);
  assert.ok(orbit.checkClosure() < 1e-9, `closure ${orbit.checkClosure()}`);
});

test('orbit follows Kepler third law', () => {
  assert.ok(Math.abs(periodYears(4) - 8) < 1e-9);
  assert.ok(Math.abs(periodYears(0.387) - 0.2408) < 5e-3);
});

test('circular orbit speed equals 2*pi AU per year', () => {
  assert.ok(Math.abs(speedAt(1, 1) - 2 * Math.PI) < 1e-9);
});

test('orbit stays on its ellipse for a full lap', () => {
  const orbit = createOrbit({ semiMajorAxis: 1, eccentricity: 0.2 });
  let min = Infinity;
  let max = 0;
  for (let i = 0; i < 2000; i += 1) {
    orbit.step(0.01);
    min = Math.min(min, orbit.state.radius);
    max = Math.max(max, orbit.state.radius);
  }
  assert.ok(Math.abs(min - 0.8) < 1e-3, `perihelion ${min}`);
  assert.ok(Math.abs(max - 1.2) < 1e-3, `aphelion ${max}`);
});

test('pure water is neutral at 25 C', () => {
  assert.ok(Math.abs(pHOf({ ca: 0 }) - 7) < 1e-6);
});

test('0.1 M acetic acid lands near pH 2.87', () => {
  const pH = pHOf({ ca: 0.1, ka: 1.8e-5 });
  assert.ok(Math.abs(pH - 2.87) < 0.03, `pH ${pH}`);
});

test('0.01 M strong acid gives pH 2', () => {
  assert.ok(Math.abs(pHOf({ ca: 0.01, ka: 1e3 }) - 2) < 0.01);
});

test('weak-acid titration passes equivalence above pH 7', () => {
  const { equivalenceMl, points } = titrationCurve({});
  assert.ok(Math.abs(equivalenceMl - 25) < 1e-9);
  const atEq = points.reduce((best, point) => (Math.abs(point.baseMl - equivalenceMl) < Math.abs(best.baseMl - equivalenceMl) ? point : best), points[0]);
  assert.ok(atEq.pH > 7 && atEq.pH < 9.5, `pH at equivalence ${atEq.pH}`);
});

test('titration curve never drops', () => {
  const { points } = titrationCurve({});
  for (let i = 1; i < points.length; i += 1) {
    assert.ok(points[i].pH >= points[i - 1].pH - 1e-9, `pH dropped at ${points[i].baseMl} mL`);
  }
});

test('adding base lowers the hydrogen ion concentration', () => {
  const before = hydrogenIon({ ca: 0.1, ka: 1.8e-5 });
  const after = hydrogenIon({ ca: 0.05, ka: 1.8e-5, cb: 0.05 });
  assert.ok(after < before);
});

// ---------- thin lens ----------
import { imageOf, lensPower, imageDistance } from '../src/lab/sims/lens/model.js';

test('lens: object at 2f gives a real inverted image at 2f', () => {
  const image = imageOf({ objectDistance: 0.2, focalLength: 0.1 });
  assert.ok(Math.abs(image.v - 0.2) < 1e-12, `v ${image.v}`);
  assert.ok(Math.abs(image.magnification + 1) < 1e-12);
  assert.equal(image.real, true);
  assert.equal(image.upright, false);
});

test('lens: object inside the focal length gives a virtual upright image', () => {
  const image = imageOf({ objectDistance: 0.05, focalLength: 0.1 });
  assert.ok(image.v < 0, `v ${image.v}`);
  assert.ok(Math.abs(image.v + 0.1) < 1e-12);
  assert.equal(image.real, false);
  assert.equal(image.upright, true);
  assert.ok(Math.abs(image.magnification - 2) < 1e-12);
});

test('lens: object at the focal point puts the image at infinity', () => {
  const image = imageOf({ objectDistance: 0.1, focalLength: 0.1 });
  assert.equal(image.atInfinity, true);
  assert.equal(Number.isFinite(image.v), false);
});

test('lens: a diverging lens gives a virtual upright reduced image', () => {
  const view = imageOf({ objectDistance: 0.3, focalLength: -0.1 });
  assert.ok(Math.abs(view.v + 0.075) < 1e-12, `v ${view.v}`);
  assert.ok(Math.abs(view.magnification - 0.25) < 1e-12, `m ${view.magnification}`);
  assert.equal(view.real, false);
  assert.equal(view.upright, true);
});

test('lens equation agrees with 1/f = 1/u + 1/v', () => {
  for (const [u, f] of [[0.3, 0.1], [0.15, 0.05], [0.6, 0.08], [0.12, 0.2]]) {
    const v = imageDistance(u, f);
    assert.ok(Math.abs(1 / f - (1 / u + 1 / v)) < 1e-9, `u ${u} f ${f}`);
  }
});

test('lens power is 1/f in dioptres', () => {
  assert.ok(Math.abs(lensPower(0.5) - 2) < 1e-12);
});

// ---------- DC circuit ----------
import { circuit, seriesResistance, parallelResistance } from '../src/lab/sims/circuit/model.js';

test('circuit: 12 V over 2 Ω + 4 Ω in series', () => {
  const result = circuit({ emf: 12, r1: 2, r2: 4, mode: 'series' });
  assert.ok(Math.abs(result.equivalent - 6) < 1e-12);
  assert.ok(Math.abs(result.current - 2) < 1e-12);
  assert.ok(Math.abs(result.v1 - 4) < 1e-12);
  assert.ok(Math.abs(result.v2 - 8) < 1e-12);
  assert.ok(Math.abs(result.v1 + result.v2 - 12) < 1e-12);
  assert.ok(Math.abs(result.power - 24) < 1e-12);
});

test('circuit: 12 V over 2 Ω and 4 Ω in parallel', () => {
  const result = circuit({ emf: 12, r1: 2, r2: 4, mode: 'parallel' });
  assert.ok(Math.abs(result.equivalent - 4 / 3) < 1e-12);
  assert.ok(Math.abs(result.current - 9) < 1e-12);
  assert.ok(Math.abs(result.i1 - 6) < 1e-12);
  assert.ok(Math.abs(result.i2 - 3) < 1e-12);
  assert.ok(Math.abs(result.i1 + result.i2 - result.current) < 1e-12);
  assert.ok(Math.abs(result.v1 - result.v2) < 1e-12);
});

test('circuit: series beats parallel on resistance, parallel beats series on current', () => {
  const series = circuit({ emf: 10, r1: 5, r2: 7, mode: 'series' });
  const parallel = circuit({ emf: 10, r1: 5, r2: 7, mode: 'parallel' });
  assert.ok(seriesResistance(5, 7) > parallelResistance(5, 7));
  assert.ok(series.current < parallel.current);
  assert.ok(Math.abs(series.power1 + series.power2 - series.power) < 1e-12);
});

// ---------- wave superposition ----------
import { waveAt, resultantAmplitude, sumAt, wavelength, beatFrequency } from '../src/lab/sims/waves/model.js';

test('waves: equal amplitudes in phase double', () => {
  assert.ok(Math.abs(resultantAmplitude({ a1: 1, a2: 1, phase: 0 }) - 2) < 1e-12);
});

test('waves: equal amplitudes in antiphase cancel exactly', () => {
  assert.ok(Math.abs(resultantAmplitude({ a1: 1, a2: 1, phase: Math.PI })) < 1e-12);
  for (const x of [0, 0.3, 1.7]) {
    assert.ok(Math.abs(sumAt({ a1: 2, a2: 2, k: 1.5, phase: Math.PI, x, t: 0.4 })) < 1e-12);
  }
});

test('waves: a quarter-turn phase difference gives √2 for equal amplitudes', () => {
  assert.ok(Math.abs(resultantAmplitude({ a1: 1, a2: 1, phase: Math.PI / 2 }) - Math.SQRT2) < 1e-12);
});

test('waves: the sum is the sum, point by point', () => {
  const params = { a1: 0.7, a2: 1.3, k: 2, omega: 1.1, phase: 0.9 };
  for (const x of [0.1, 0.8, 2.2]) {
    const t = 0.37;
    const one = waveAt({ amplitude: params.a1, k: params.k, omega: params.omega, x, t });
    const two = waveAt({ amplitude: params.a2, k: params.k, omega: params.omega, phase: params.phase, x, t });
    assert.ok(Math.abs(sumAt({ ...params, x, t }) - (one + two)) < 1e-12);
  }
});

test('waves: wavelength is 2π/k and beats are the frequency gap', () => {
  assert.ok(Math.abs(wavelength(2 * Math.PI) - 1) < 1e-12);
  assert.ok(Math.abs(beatFrequency(440, 444) - 4) < 1e-12);
});

// ---------- Doppler ----------
import {
  observedFrequency,
  bothSides,
  wavelengthAhead,
  wavelengthBehind,
  machNumber,
  SOUND_SPEED
} from '../src/lab/sims/doppler/model.js';

test('doppler: a source at a tenth of the speed of sound shifts 440 Hz to the known values', () => {
  const ahead = observedFrequency({ sourceFrequency: 440, sourceSpeed: 0.1 * SOUND_SPEED, approaching: true });
  const behind = observedFrequency({ sourceFrequency: 440, sourceSpeed: 0.1 * SOUND_SPEED, approaching: false });
  assert.ok(Math.abs(ahead - 488.8888889) < 1e-4, `ahead ${ahead}`);
  assert.ok(Math.abs(behind - 400) < 1e-9, `behind ${behind}`);
});

test('doppler: a resting source and listener hear the same frequency', () => {
  const sides = bothSides({ sourceFrequency: 523 });
  assert.ok(Math.abs(sides.approaching - 523) < 1e-9);
  assert.ok(Math.abs(sides.receding - 523) < 1e-9);
  assert.ok(Math.abs(machNumber({ sourceSpeed: 0 })) < 1e-12);
});

test('doppler: wavelengths ahead and behind follow the source speed', () => {
  const ahead = wavelengthAhead({ sourceFrequency: 440, sourceSpeed: 34.3 });
  const behind = wavelengthBehind({ sourceFrequency: 440, sourceSpeed: 34.3 });
  assert.ok(Math.abs(ahead - (SOUND_SPEED - 34.3) / 440) < 1e-12);
  assert.ok(Math.abs(behind - (SOUND_SPEED + 34.3) / 440) < 1e-12);
  assert.ok(ahead < behind);
});

test('doppler: the shift grows with speed and the two sides straddle the rest frequency', () => {
  let previous = 0;
  for (const speed of [0, 50, 100, 200, 300]) {
    const sides = bothSides({ sourceFrequency: 600, sourceSpeed: speed });
    assert.ok(sides.approaching >= sides.receding);
    assert.ok(sides.approaching >= 600 && sides.receding <= 600);
    assert.ok(sides.approaching >= previous);
    previous = sides.approaching;
  }
});

// ---------- Snell ----------
import { refraction, refractedAngleDeg, speedInMedium } from '../src/lab/sims/snell/model.js';

test('snell: air to glass at 30 degrees bends to the textbook angle', () => {
  const angle = refractedAngleDeg(1, 1.5, 30);
  assert.ok(Math.abs(angle - 19.471) < 0.01, `angle ${angle}`);
});

test('snell: no bending when the indices match', () => {
  assert.ok(Math.abs(refractedAngleDeg(1.4, 1.4, 55) - 55) < 1e-9);
});

test('snell: the critical angle for glass to air is 41.8 degrees', () => {
  const result = refraction({ n1: 1.5, n2: 1, angleDeg: 20 });
  assert.ok(Math.abs(result.criticalAngleDeg - 41.81) < 0.02, `critical ${result.criticalAngleDeg}`);
  assert.equal(result.totalInternal, false);
});

test('snell: past the critical angle the ray is trapped', () => {
  const result = refraction({ n1: 1.5, n2: 1, angleDeg: 50 });
  assert.equal(result.totalInternal, true);
  assert.equal(result.theta2Deg, null);
});

test('snell: a dense medium slows light by its index', () => {
  assert.ok(Math.abs(speedInMedium(1.5) - 199861638.7) < 1);
});

// ---------- two-source interference ----------
import { pathDifference, intensity, fringeSpacing, orderAt } from '../src/lab/sims/interference/model.js';

test('interference: the centre of the screen is bright', () => {
  const value = intensity({ separation: 0.5e-3, distance: 2, y: 0, wavelength: 550e-9 });
  assert.ok(Math.abs(value - 1) < 1e-9);
});

test('interference: one fringe spacing off centre is dark', () => {
  const wavelength = 550e-9;
  const separation = 0.5e-3;
  const distance = 2;
  const spacing = fringeSpacing({ separation, distance, wavelength });
  const value = intensity({ separation, distance, y: spacing / 2, wavelength });
  assert.ok(value < 1e-6, `value ${value}`);
});

test('interference: spacing follows λL/d', () => {
  assert.ok(Math.abs(fringeSpacing({ separation: 1e-3, distance: 3, wavelength: 600e-9 }) - 1.8e-3) < 1e-12);
});

test('interference: the path difference at the centre is zero and grows outward', () => {
  const args = { separation: 0.4e-3, distance: 1.5 };
  assert.ok(pathDifference({ ...args, y: 0 }) < 1e-12);
  assert.ok(pathDifference({ ...args, y: 2e-3 }) > pathDifference({ ...args, y: 1e-3 }));
  assert.ok(orderAt({ ...args, y: 2e-3, wavelength: 500e-9 }) > 0);
});

// ---------- RC charging ----------
import { charging, timeConstant, timeToFraction } from '../src/lab/sims/rc/model.js';

test('rc: the time constant is RC', () => {
  assert.ok(Math.abs(timeConstant({ resistance: 10000, capacitance: 100e-6 }) - 1) < 1e-12);
});

test('rc: one time constant reaches 63.2% of the source voltage', () => {
  const point = charging({ emf: 10, resistance: 4700, capacitance: 220e-6, time: 4700 * 220e-6 });
  assert.ok(Math.abs(point.fraction - (1 - Math.exp(-1))) < 1e-12);
  assert.ok(Math.abs(point.vc - 6.321) < 0.001, `vc ${point.vc}`);
});

test('rc: the current starts at V/R and falls away', () => {
  const tau = 4700 * 220e-6;
  const atZero = charging({ emf: 10, resistance: 4700, capacitance: 220e-6, time: 0 });
  const later = charging({ emf: 10, resistance: 4700, capacitance: 220e-6, time: 3 * tau });
  assert.ok(Math.abs(atZero.current - 10 / 4700) < 1e-12);
  assert.ok(later.current < atZero.current / 10);
  assert.ok(later.vc > 0.94 * 10);
});

test('rc: time to 63.2% (1 - 1/e) equals the time constant', () => {
  const tau = 2200 * 47e-6;
  const t = timeToFraction({ resistance: 2200, capacitance: 47e-6, fraction: 1 - Math.exp(-1) });
  assert.ok(Math.abs(t - tau) < 1e-12, `t ${t}`);
  // 0.632 is the rounded figure, so it lands a hair short of one time constant
  const rounded = timeToFraction({ resistance: 2200, capacitance: 47e-6, fraction: 0.632 });
  assert.ok(rounded < tau && rounded > 0.99 * tau, `rounded ${rounded}`);
});

// ---------- ideal gas ----------
import { pressureKPa, temperature, moles, R } from '../src/lab/sims/gas/model.js';

test('gas: one mole at 273.15 K in 22.4 L is about 101.3 kPa', () => {
  const p = pressureKPa({ moles: 1, temperature: 273.15, volumeLitres: 22.414 });
  assert.ok(Math.abs(p - 101.3) < 0.2, `p ${p}`);
});

test('gas: halving the volume doubles the pressure at fixed temperature', () => {
  const a = pressureKPa({ moles: 2, temperature: 300, volumeLitres: 10 });
  const b = pressureKPa({ moles: 2, temperature: 300, volumeLitres: 5 });
  assert.ok(Math.abs(b / a - 2) < 1e-12);
});

test('gas: doubling the temperature doubles the pressure at fixed volume', () => {
  const a = pressureKPa({ moles: 1, temperature: 250, volumeLitres: 8 });
  const b = pressureKPa({ moles: 1, temperature: 500, volumeLitres: 8 });
  assert.ok(Math.abs(b / a - 2) < 1e-12);
});

test('gas: the equation inverts cleanly', () => {
  const p = pressureKPa({ moles: 3, temperature: 400, volumeLitres: 12 });
  const back = temperature({ moles: 3, pressurePa: p * 1000, volumeLitres: 12 });
  assert.ok(Math.abs(back - 400) < 1e-9);
  const n = moles({ pressurePa: p * 1000, volumeLitres: 12, temperature: 400 });
  assert.ok(Math.abs(n - 3) < 1e-9);
  assert.ok(Math.abs(R - 8.314462618) < 1e-12);
});

// ---------- calorimetry ----------
import { finalTemperature, heatTransferred, SPECIFIC_HEAT } from '../src/lab/sims/calorimetry/model.js';
test('calorimetry: equal water masses at 20 and 80 C meet at 50 C', () => {
  const w = SPECIFIC_HEAT.water;
  assert.ok(Math.abs(finalTemperature({ m1: 1, c1: w, t1: 80, m2: 1, c2: w, t2: 20 }) - 50) < 1e-9);
});
test('calorimetry: heat lost equals heat gained', () => {
  const p = { m1: 0.2, c1: SPECIFIC_HEAT.copper, t1: 90, m2: 0.5, c2: SPECIFIC_HEAT.water, t2: 20 };
  const tf = finalTemperature(p);
  const lost = p.m1 * p.c1 * (p.t1 - tf);
  const gained = p.m2 * p.c2 * (tf - p.t2);
  assert.ok(Math.abs(lost - gained) < 1e-9);
  assert.ok(Math.abs(heatTransferred(p) - lost) < 1e-9);
  assert.ok(tf > p.t2 && tf < p.t1);
});

// ---------- hydrostatic ----------
import { absolutePressure, gaugePressure, depthForAtmospheres, ATMOSPHERE } from '../src/lab/sims/hydrostatic/model.js';
test('hydrostatic: about 10 m of water adds one atmosphere', () => {
  const extra = gaugePressure({ density: 1000, depth: 10.33 });
  assert.ok(Math.abs(extra - ATMOSPHERE) / ATMOSPHERE < 0.01, `extra ${extra}`);
});
test('hydrostatic: zero depth is the surface pressure and depth inverts', () => {
  assert.equal(absolutePressure({ density: 1000, depth: 0 }), ATMOSPHERE);
  const d = depthForAtmospheres({ density: 1000, atmospheres: 2 });
  assert.ok(Math.abs(absolutePressure({ density: 1000, depth: d }) - 2 * ATMOSPHERE) < 1e-6);
});

// ---------- spring ----------
import { period as springPeriod, displacement, velocity as springVelocity, totalEnergy } from '../src/lab/sims/spring/model.js';
test('spring: T = 2π√(m/k)', () => {
  assert.ok(Math.abs(springPeriod({ k: 4, m: 1 }) - Math.PI) < 1e-12);
});
test('spring: x repeats after one period and energy is conserved', () => {
  const p = { k: 20, m: 0.5, amplitude: 0.1 };
  const T = springPeriod(p);
  assert.ok(Math.abs(displacement({ ...p, time: T }) - p.amplitude) < 1e-12);
  const e = (time) => 0.5 * p.k * displacement({ ...p, time }) ** 2 + 0.5 * p.m * springVelocity({ ...p, time }) ** 2;
  for (const time of [0, 0.13, 0.4, 0.77]) assert.ok(Math.abs(e(time) - totalEnergy(p)) < 1e-12);
});
test('spring: four times the stiffness halves the period', () => {
  assert.ok(Math.abs(springPeriod({ k: 40, m: 1 }) / springPeriod({ k: 10, m: 1 }) - 0.5) < 1e-12);
});

// ---------- collisions ----------
import { finalVelocities, momentum, kineticEnergy, energyLost } from '../src/lab/sims/collisions/model.js';
test('collisions: equal masses swap velocities when elastic', () => {
  const { v1, v2 } = finalVelocities({ m1: 1, u1: 2, m2: 1, u2: 0, restitution: 1 });
  assert.ok(Math.abs(v1 - 0) < 1e-12 && Math.abs(v2 - 2) < 1e-12);
});
test('collisions: momentum is conserved for every restitution', () => {
  for (const e of [1, 0.8, 0.5, 0]) {
    const p = { m1: 3, u1: 4, m2: 1.5, u2: -2, restitution: e };
    const { v1, v2 } = finalVelocities(p);
    const after = momentum({ m1: p.m1, u1: v1, m2: p.m2, u2: v2 });
    assert.ok(Math.abs(after - momentum(p)) < 1e-12, `e=${e}`);
  }
});
test('collisions: kinetic energy is only conserved when e = 1', () => {
  const p = { m1: 2, u1: 3, m2: 5, u2: 0 };
  assert.ok(Math.abs(energyLost({ ...p, restitution: 1 })) < 1e-12);
  const elastic = kineticEnergy({ m1: 2, u1: 3, m2: 5, u2: 0 });
  const { v1, v2 } = finalVelocities({ ...p, restitution: 0 });
  const after = kineticEnergy({ m1: 2, u1: v1, m2: 5, u2: v2 });
  assert.ok(elastic - after > 0);
  assert.ok(Math.abs(v1 - v2) < 1e-12, 'perfectly inelastic hit leaves one common speed');
});
test('collisions: a light block bounces back off a heavy one', () => {
  const { v1 } = finalVelocities({ m1: 1, u1: 5, m2: 20, u2: 0, restitution: 1 });
  assert.ok(v1 < 0);
});

// ---------- incline ----------
import { acceleration, timeToSlide, speedAtBottom, criticalAngle, maxFriction, normalForce, slidesAt } from '../src/lab/sims/incline/model.js';
test('incline: frictionless acceleration is g sin θ', () => {
  assert.ok(Math.abs(acceleration({ angle: 30, mu: 0 }) - 9.81 * 0.5) < 1e-12);
});
test('incline: the block holds still below the critical angle', () => {
  const mu = 0.4;
  const critical = criticalAngle({ mu });
  assert.ok(!slidesAt({ angle: critical - 1, mu }));
  assert.equal(acceleration({ angle: critical - 1, mu }), 0);
  assert.equal(timeToSlide({ angle: critical - 1, mu, distance: 2 }), Infinity);
  assert.ok(slidesAt({ angle: critical + 1, mu }));
});
test('incline: normal force and friction scale with cos θ', () => {
  const n = normalForce({ mass: 2, angle: 60 });
  assert.ok(Math.abs(n - 2 * 9.81 * Math.cos(Math.PI / 3)) < 1e-12);
  assert.ok(Math.abs(maxFriction({ mass: 2, angle: 60, mu: 0.3 }) - 0.3 * n) < 1e-12);
});
test('incline: 2 m from rest at 30° frictionless takes 0.903 s and reaches 4.43 m/s', () => {
  const p = { angle: 30, mu: 0, distance: 2 };
  assert.ok(Math.abs(timeToSlide(p) - 0.9035) < 1e-3, `t=${timeToSlide(p)}`);
  assert.ok(Math.abs(speedAtBottom(p) - 4.4294) < 1e-3, `v=${speedAtBottom(p)}`);
});

// ---------- circular motion ----------
import { centripetalAcceleration, period as circlePeriod, centripetalForce, bankingAngle } from '../src/lab/sims/circular/model.js';
test('circular: a = v²/r and F = ma', () => {
  assert.ok(Math.abs(centripetalAcceleration({ speed: 6, radius: 3 }) - 12) < 1e-12);
  assert.ok(Math.abs(centripetalForce({ mass: 2, speed: 6, radius: 3 }) - 24) < 1e-12);
});
test('circular: one lap at 2π m/s round a 1 m circle takes 1 s', () => {
  assert.ok(Math.abs(circlePeriod({ speed: 2 * Math.PI, radius: 1 }) - 1) < 1e-12);
});
test('circular: doubling the speed quadruples the force at the same radius', () => {
  const a = centripetalForce({ mass: 1, speed: 5, radius: 2 });
  const b = centripetalForce({ mass: 1, speed: 10, radius: 2 });
  assert.ok(Math.abs(b / a - 4) < 1e-12);
});
test('circular: 20 m/s round a 50 m bend needs about 39° of banking', () => {
  assert.ok(Math.abs(bankingAngle({ speed: 20, radius: 50 }) - 39.2) < 0.2);
});

// ---------- buoyancy ----------
import { buoyantForce, floats, submergedFraction, submergedVolume, apparentWeight, weight } from '../src/lab/sims/buoyancy/model.js';
test('buoyancy: 1 L of water pushes up with 9.81 N', () => {
  assert.ok(Math.abs(buoyantForce({ fluidDensity: 1000, volume: 0.001 }) - 9.81) < 1e-9);
});
test('buoyancy: a body half the density of water floats half under', () => {
  assert.ok(Math.abs(submergedFraction({ bodyDensity: 500, fluidDensity: 1000 }) - 0.5) < 1e-12);
  assert.ok(Math.abs(submergedVolume({ volume: 0.002, bodyDensity: 500, fluidDensity: 1000 }) - 0.001) < 1e-12);
  assert.ok(floats({ bodyDensity: 500, fluidDensity: 1000 }));
});
test('buoyancy: a floating body weighs nothing in the liquid', () => {
  const p = { mass: 0.5, volume: 0.001, bodyDensity: 500, fluidDensity: 1000 };
  assert.ok(Math.abs(apparentWeight(p)) < 1e-9, `aw=${apparentWeight(p)}`);
});
test('buoyancy: a sinking body keeps part of its weight', () => {
  const p = { mass: 2, volume: 0.001, bodyDensity: 2000, fluidDensity: 1000 };
  assert.ok(Math.abs(apparentWeight(p) - (weight({ mass: 2 }) - 9.81)) < 1e-9);
  assert.ok(!floats({ bodyDensity: 2000, fluidDensity: 1000 }));
});
