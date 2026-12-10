/**
 * ATOM LAB — lab UI.
 *
 * Two simulations in stage 3: projectile motion and the pendulum. The physics
 * lives in the per-sim model files and is unit-tested there; this file only draws and
 * wires controls. Fixed timestep for the physics, requestAnimationFrame for the
 * painting, and the loop stops when the tab is hidden.
 */

import { t, currentLang } from '../core/i18n.js';
import { createProjectile } from './sims/projectile/model.js';
import { createPendulum, smallAnglePeriod } from './sims/pendulum/model.js';

const STEP = 1 / 240; // physics step, seconds

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function slider({ label, min, max, step, value, unit, onInput }) {
  const wrap = el('label', 'sim__field');
  const head = el('span', 'sim__label');
  const name = el('span', '', label);
  const out = el('output', 'sim__value', `${value}${unit ? ` ${unit}` : ''}`);
  head.append(name, out);

  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.addEventListener('input', () => {
    out.textContent = `${input.value}${unit ? ` ${unit}` : ''}`;
    onInput(Number(input.value));
  });

  wrap.append(head, input);
  return wrap;
}

/** Shared fixed-step loop with pause and tab-visibility handling. */
function createLoop(onStep, onFrame) {
  let running = true;
  let last = performance.now();
  let accumulator = 0;
  let frame = 0;

  const tick = (now) => {
    const delta = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (running) {
      accumulator += delta;
      let guard = 0;
      while (accumulator >= STEP && guard < 400) {
        onStep(STEP);
        accumulator -= STEP;
        guard += 1;
      }
      onFrame();
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
    } else if (running === false) {
      running = true;
      last = performance.now();
    }
  });

  return {
    setRunning(value) {
      running = value;
      last = performance.now();
    },
    get running() {
      return running;
    },
    stop() {
      cancelAnimationFrame(frame);
    }
  };
}

function projectilePanel() {
  const card = el('section', 'card sim');
  card.append(el('h2', 'card__title', t('lab.projectile.title')));

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 320;
  canvas.className = 'sim__canvas';
  canvas.setAttribute('role', 'img');

  const readout = el('p', 'sim__readout');
  readout.setAttribute('aria-live', 'polite');

  const controls = {
    speed: 20,
    angle: 45,
    drag: 0,
    height: 0
  };

  let sim = createProjectile({ speed: controls.speed, angleDeg: controls.angle, drag: controls.drag, height: controls.height });
  let flight = null;

  const ctx = canvas.getContext('2d');

  const reset = () => {
    sim = createProjectile({ speed: controls.speed, angleDeg: controls.angle, drag: controls.drag, height: controls.height });
    flight = sim.runToLanding();
    draw();
  };

  const loop = createLoop(
    (dt) => {
      if (!sim.state.landed) sim.step(dt);
    },
    () => {
      draw();
    }
  );

  function draw() {
    const width = canvas.width;
    const height = canvas.height;
    const pad = 24;
    const maxX = Math.max(1, flight ? flight.range : 1);
    const maxY = Math.max(1, ...sim.trail.map((point) => point.y));
    const sx = (width - pad * 2) / maxX;
    const sy = (height - pad * 2) / maxY;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, width, height);

    // ground line
    ctx.strokeStyle = 'rgba(245,247,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, height - pad);
    ctx.lineTo(width - pad, height - pad);
    ctx.stroke();

    // trail
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    sim.trail.forEach((point, index) => {
      const x = pad + point.x * sx;
      const y = height - pad - point.y * sy;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // projectile
    const current = sim.state;
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.arc(pad + current.x * sx, height - pad - current.y * sy, 6, 0, Math.PI * 2);
    ctx.fill();

    canvas.setAttribute(
      'aria-label',
      `${t('lab.projectile.title')}: x = ${current.x.toFixed(1)} m, y = ${current.y.toFixed(1)} m`
    );
    readout.textContent = `${t('lab.range')}: ${flight.range.toFixed(1)} m · ${t('lab.flightTime')}: ${flight.flightTime.toFixed(2)} s · ${t('lab.maxHeight')}: ${maxY.toFixed(1)} m`;
  }

  const buttons = el('div', 'sim__buttons');
  const play = el('button', 'btn btn--secondary', t('lab.pause'));
  play.type = 'button';
  play.addEventListener('click', () => {
    loop.setRunning(!loop.running);
    play.textContent = loop.running ? t('lab.pause') : t('lab.play');
  });
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  buttons.append(play, again);

  card.append(
    canvas,
    controlsRow([
      slider({ label: t('lab.speed'), min: 5, max: 50, step: 1, value: controls.speed, unit: 'm/s', onInput: (value) => { controls.speed = value; reset(); } }),
      slider({ label: t('lab.angle'), min: 5, max: 85, step: 1, value: controls.angle, unit: '°', onInput: (value) => { controls.angle = value; reset(); } }),
      slider({ label: t('lab.height'), min: 0, max: 30, step: 1, value: controls.height, unit: 'm', onInput: (value) => { controls.height = value; reset(); } }),
      slider({ label: t('lab.drag'), min: 0, max: 0.05, step: 0.005, value: controls.drag, onInput: (value) => { controls.drag = value; reset(); } })
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.projectile.assumptions'))
  );

  reset();
  return card;
}

function controlsRow(children) {
  const row = el('div', 'sim__controls');
  children.forEach((child) => row.append(child));
  return row;
}

function pendulumPanel() {
  const card = el('section', 'card sim');
  card.append(el('h2', 'card__title', t('lab.pendulum.title')));

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 320;
  canvas.className = 'sim__canvas';
  canvas.setAttribute('role', 'img');

  const readout = el('p', 'sim__readout');
  readout.setAttribute('aria-live', 'polite');

  const controls = { length: 1, amplitude: 20, damping: 0 };
  let pendulum = createPendulum({ length: controls.length, amplitudeDeg: controls.amplitude, damping: controls.damping });
  const ctx = canvas.getContext('2d');

  const reset = () => {
    pendulum = createPendulum({ length: controls.length, amplitudeDeg: controls.amplitude, damping: controls.damping });
    draw();
  };

  createLoop(
    (dt) => pendulum.step(dt),
    () => draw()
  );

  function draw() {
    const width = canvas.width;
    const height = canvas.height;
    const pivotX = width / 2;
    const pivotY = 40;
    const scale = (height - pivotY - 30) / 2; // 2 m pivot-to-bottom
    const theta = pendulum.state.theta;
    const bobX = pivotX + Math.sin(theta) * controls.length * scale;
    const bobY = pivotY + Math.cos(theta) * controls.length * scale;

    ctx.clearRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(245,247,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    ctx.fillStyle = '#ef5ca8';
    ctx.beginPath();
    ctx.arc(bobX, bobY, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(245,247,255,0.6)';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2);
    ctx.fill();

    const ideal = smallAnglePeriod(controls.length);
    canvas.setAttribute(
      'aria-label',
      `${t('lab.pendulum.title')}: angle ${(theta * (180 / Math.PI)).toFixed(1)}°`
    );
    readout.textContent = `${t('lab.smallAngle')}: ${ideal.toFixed(2)} s · ${t('lab.period')}: ${(pendulum.state.period ?? ideal).toFixed(2)} s`;
  }

  const buttons = el('div', 'sim__buttons');
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  buttons.append(again);

  card.append(
    canvas,
    controlsRow([
      slider({ label: t('lab.length'), min: 0.2, max: 2, step: 0.05, value: controls.length, unit: 'm', onInput: (value) => { controls.length = value; reset(); } }),
      slider({ label: t('lab.amplitude'), min: 2, max: 80, step: 1, value: controls.amplitude, unit: '°', onInput: (value) => { controls.amplitude = value; reset(); } }),
      slider({ label: t('lab.damping'), min: 0, max: 0.6, step: 0.05, value: controls.damping, onInput: (value) => { controls.damping = value; reset(); } })
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.pendulum.assumptions'))
  );

  reset();
  return card;
}

export function initLab(root) {
  if (!root) return;
  root.replaceChildren(projectilePanel(), pendulumPanel());
}
