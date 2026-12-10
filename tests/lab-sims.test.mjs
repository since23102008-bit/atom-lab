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

test('orbit follows Kepler’s third law', () => {
  assert.ok(Math.abs(periodYears(4) - 8) < 1e-9); // 4 AU -> 8 years
  assert.ok(Math.abs(periodYears(0.387) - 0.2408) < 5e-3); // Mercury
});

test('orbit speed matches Earth’s mean orbital speed', () => {
  // Earth: 29.78 km/s = 6.28 AU/year
  const speed = speedAt(1, 1);
  assert.ok(Math.abs(speed - 2 * Math.PI) < 1e-9, `speed ${speed}`);
});

test('orbit stays on its ellipse for a full lap', () => {
  const orbit = createOrbit({ semiMajorAxis: 1, eccentricity: 0.2 });
  let min = Infinity;
  let max = 0;
  for (let i = 0; i < 400; i += 1) {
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

test('strong acid at 0.01 M gives pH 2', () => {
  assert.ok(Math.abs(pHOf({ ca: 0.01, ka: 1e3 }) - 2) < 0.01);
});

test('titration reaches the equivalence volume at pH > 7 for a weak acid', () => {
  const { equivalenceMl, points } = titrationCurve({});
  assert.ok(Math.abs(equivalenceMl - 25) < 1e-9);
  const atEq = points.reduce((best, point) => (Math.abs(point.baseMl - equivalenceMl) < Math.abs(best.baseMl - equivalenceMl) ? point : best), points[0]);
  assert.ok(atEq.pH > 7 && atEq.pH < 9.5, `pH at equivalence ${atEq.pH}`);
});

test('titration curve is monotonic in base added', () => {
  const { points } = titrationCurve({});
  for (let i = 1; i < points.length; i += 1) {
    assert.ok(points[i].pH >= points[i - 1].pH - 1e-9, `pH dropped at ${points[i].baseMl} mL`);
  }
});

test('hydrogen ion concentration falls as base is added', () => {
  const before = hydrogenIon({ ca: 0.1, ka: 1.8e-5 });
  const after = hydrogenIon({ ca: 0.05, ka: 1.8e-5, cb: 0.05 });
  assert.ok(after < before);
});
