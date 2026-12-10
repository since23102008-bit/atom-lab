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
