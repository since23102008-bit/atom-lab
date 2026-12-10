/**
 * Projectile motion — axes, grid, predicted path, live trail with time dots,
 * velocity arrow and a launch-angle arc. Physics from sims/projectile/model.js.
 * One scale for both axes, fixed for the whole flight, so nothing jumps.
 */
import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop } from '../kit.js';
import { createProjectile } from '../sims/projectile/model.js';

const niceStep = (span) => {
  const raw = span / 5;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
};

export function projectilePanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.projectile.title'), width: 640, height: 360 });
  const c = { speed: 20, angle: 45, height: 0, drag: 0, rate: 1 };
  let sim, path, landedFor = 0;

  const params = () => ({ speed: c.speed, angleDeg: c.angle, drag: c.drag, height: c.height });

  const reset = () => {
    sim = createProjectile(params());
    // full predicted path, sampled every 20 ms of flight
    const probe = createProjectile(params());
    path = [{ t: 0, x: 0, y: c.height }];
    let guard = 0;
    while (!probe.state.landed && guard < 5000) {
      probe.step(0.02);
      path.push({ t: probe.state.t, x: probe.state.x, y: Math.max(0, probe.state.y) });
      guard += 1;
    }
    landedFor = 0;
    draw();
  };

  const loop = createLoop(
    (dt) => {
      if (!sim.state.landed) sim.step(dt * c.rate);
      else {
        landedFor += dt;
        if (landedFor > 1.6) reset();
      }
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width, H = canvas.height;
    const padL = 44, padR = 18, padT = 18, padB = 34;
    const last = path[path.length - 1];
    const maxX = Math.max(1, last.x);
    const maxY = Math.max(1, ...path.map((p) => p.y));
    const s = Math.min((W - padL - padR) / maxX, (H - padT - padB) / maxY);
    const X = (m) => padL + m * s;
    const Y = (m) => H - padB - m * s;
    ctx.clearRect(0, 0, W, H);
    ctx.direction = 'ltr';

    // grid + axis labels
    const step = niceStep(Math.max((W - padL - padR) / s, (H - padT - padB) / s));
    ctx.font = '14px system-ui, sans-serif';
    ctx.lineWidth = 1;
    for (let v = 0; X(v) <= W - padR + 1; v += step) {
      ctx.strokeStyle = 'rgba(245,247,255,0.07)';
      ctx.beginPath(); ctx.moveTo(X(v), padT); ctx.lineTo(X(v), H - padB); ctx.stroke();
      ctx.fillStyle = 'rgba(245,247,255,0.55)';
      ctx.fillText(`${+v.toFixed(1)}`, X(v) - 6, H - padB + 15);
    }
    for (let v = 0; Y(v) >= padT - 1; v += step) {
      ctx.strokeStyle = 'rgba(245,247,255,0.07)';
      ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(W - padR, Y(v)); ctx.stroke();
      ctx.fillStyle = 'rgba(245,247,255,0.55)';
      ctx.fillText(`${+v.toFixed(1)}`, 8, Y(v) + 4);
    }
    ctx.fillStyle = 'rgba(245,247,255,0.7)';
    ctx.fillText('x (m)', W - padR - 34, H - 6);
    ctx.fillText('y (m)', 8, padT - 4);

    // ground + axes
    ctx.strokeStyle = 'rgba(245,247,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, H - padB); ctx.lineTo(W - padR, H - padB); ctx.stroke();

    // predicted path, dashed
    ctx.strokeStyle = 'rgba(0,217,255,0.35)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    path.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
    ctx.stroke();
    ctx.setLineDash([]);

    const now = sim.state;
    // live trail: the part of the path already flown
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (const p of path) {
      if (p.t > now.t) break;
      if (started) ctx.lineTo(X(p.x), Y(p.y)); else { ctx.moveTo(X(p.x), Y(p.y)); started = true; }
    }
    ctx.lineTo(X(now.x), Y(Math.max(0, now.y)));
    ctx.stroke();

    // a dot every 0.5 s of flight time
    ctx.fillStyle = 'rgba(245,247,255,0.85)';
    for (const p of path) {
      if (p.t > now.t) break;
      if (Math.abs(p.t / 0.5 - Math.round(p.t / 0.5)) < 0.02 / 0.5 / 2 + 1e-6 && p.t > 0) {
        ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 3, 0, Math.PI * 2); ctx.fill();
      }
    }

    // launch angle arc
    const lx = X(0), ly = Y(c.height);
    ctx.strokeStyle = 'rgba(245,197,66,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lx, ly, 26, -(c.angle * Math.PI) / 180, 0); ctx.stroke();

    // the projectile and its velocity arrow
    const px = X(now.x), py = Y(Math.max(0, now.y));
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
    if (!now.landed) {
      const k = 2.2; // px per (m/s)
      const ex = px + now.vx * k, ey = py - now.vy * k;
      ctx.strokeStyle = '#ef5ca8'; ctx.fillStyle = '#ef5ca8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke();
      const a = Math.atan2(ey - py, ex - px);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 9 * Math.cos(a - 0.4), ey - 9 * Math.sin(a - 0.4));
      ctx.lineTo(ex - 9 * Math.cos(a + 0.4), ey - 9 * Math.sin(a + 0.4));
      ctx.fill();
    }

    const apex = Math.max(...path.map((p) => p.y));
    const speedNow = Math.hypot(now.vx, now.vy);
    canvas.setAttribute('aria-label', `${t('lab.projectile.title')}: x = ${now.x.toFixed(1)} m, y = ${Math.max(0, now.y).toFixed(1)} m`);
    readout.textContent =
      `${t('lab.range')}: ${ltr(`${last.x.toFixed(1)} m`)} · ${t('lab.flightTime')}: ${ltr(`${last.t.toFixed(2)} s`)} · ${t('lab.maxHeight')}: ${ltr(`${apex.toFixed(1)} m`)} · ${t('lab.speedNow')}: ${ltr(`${speedNow.toFixed(1)} m/s`)}`;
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
  again.addEventListener('click', () => { loop.setRunning(true); play.textContent = t('lab.pause'); reset(); });
  buttons.append(play, again);

  const s = (label, key, min, max, step, unit, restart = true, format) =>
    slider({ label, min, max, step, value: c[key], unit, format, onInput: (v) => { c[key] = v; if (restart) reset(); } });
  card.append(
    canvas,
    buttons,
    controlsRow([
      s(t('lab.speed'), 'speed', 5, 50, 1, 'm/s'),
      s(t('lab.angle'), 'angle', 5, 85, 1, '°'),
      s(t('lab.height'), 'height', 0, 30, 1, 'm'),
      s(t('lab.drag'), 'drag', 0, 0.05, 0.005, undefined),
      s(t('lab.timeScale'), 'rate', 0.25, 2, 0.25, undefined, false, (r) => `×${r}`)
    ]),
    readout,
    el('p', 'sim__note', t('lab.projectile.assumptions'))
  );
  reset();
  return card;
}
