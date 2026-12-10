/**
 * Numeric acceptance tests for the lab simulations.
 * Each simulation is checked against a closed-form solution, not against
 * itself. Run: node --test tests/lab.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProjectile,
  analyticRange,
  analyticMaxHeight,
  G
} from '../src/lab/sims/projectile/model.js';
import { createPendulum, smallAnglePeriod } from '../src/lab/sims/pendulum/model.js';

const closeEnough = (actual, expected, tolerance) => {
  const error = Math.abs(actual - expected) / Math.abs(expected);
  assert.ok(error <= tolerance, `expected ${expected}, got ${actual} (error ${(error * 100).toFixed(3)}%)`);
};

test('projectile range matches v0²·sin(2θ)/g within 0.5%', () => {
  for (const [speed, angle] of [[20, 45], [30, 30], [15, 60], [40, 25]]) {
    const simulation = createProjectile({ speed, angleDeg: angle });
    const { range } = simulation.runToLanding();
    closeEnough(range, analyticRange(speed, angle), 0.005);
  }
});

test('projectile apex matches v0y²/2g within 0.5%', () => {
  const simulation = createProjectile({ speed: 25, angleDeg: 55 });
  let apex = 0;
  while (!simulation.state.landed) {
    simulation.step(0.01);
    apex = Math.max(apex, simulation.state.y);
  }
  closeEnough(apex, analyticMaxHeight(25, 55), 0.005);
});

test('45 degrees gives the longest range in vacuum', () => {
  const ranges = [30, 40, 45, 50, 60].map((angle) => {
    const simulation = createProjectile({ speed: 20, angleDeg: angle });
    return { angle, range: simulation.runToLanding().range };
  });
  const best = ranges.reduce((a, b) => (b.range > a.range ? b : a));
  assert.equal(best.angle, 45);
});

test('air drag shortens the flight and the range', () => {
  const vacuum = createProjectile({ speed: 30, angleDeg: 45 }).runToLanding();
  const withDrag = createProjectile({ speed: 30, angleDeg: 45, drag: 0.02 }).runToLanding();
  assert.ok(withDrag.range < vacuum.range, 'drag must reduce range');
  assert.ok(withDrag.flightTime < vacuum.flightTime, 'drag must shorten the flight');
});

test('flight time in vacuum matches 2·v0y/g within 0.5%', () => {
  const speed = 20;
  const angle = 40;
  const vy = speed * Math.sin((angle * Math.PI) / 180);
  const { flightTime } = createProjectile({ speed, angleDeg: angle }).runToLanding();
  closeEnough(flightTime, (2 * vy) / G, 0.005);
});

test('small-angle pendulum period matches 2π√(L/g) within 1%', () => {
  for (const length of [0.5, 1, 2]) {
    const pendulum = createPendulum({ length, amplitudeDeg: 3 });
    const measured = pendulum.measure(14);
    closeEnough(measured, smallAnglePeriod(length), 0.01);
  }
});

test('large amplitude lengthens the period (nonlinear regime)', () => {
  const small = createPendulum({ length: 1, amplitudeDeg: 3 }).measure(14);
  const large = createPendulum({ length: 1, amplitudeDeg: 60 }).measure(14);
  assert.ok(large > small * 1.03, `60° period ${large}s should exceed the small-angle ${small}s by >3%`);
});

test('damping removes energy and shrinks the swing', () => {
  const pendulum = createPendulum({ length: 1, amplitudeDeg: 30, damping: 0.4 });
  const start = Math.abs(pendulum.state.theta);
  pendulum.step(6);
  assert.ok(Math.abs(pendulum.state.theta) < start, 'amplitude must decay with damping');
});
