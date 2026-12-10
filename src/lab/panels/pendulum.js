/**
 * Pendulum — full nonlinear swing (RK4 in sims/pendulum/model.js). Protractor
 * arc with the starting angle, a fading trail of recent bob positions, a
 * velocity arrow, and the angle drawn against time along the bottom.
 */
import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { createPendulum, smallAnglePeriod } from '../sims/pendulum/model.js';

export function pendulumPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.pendulum.title'), width: 640, height: 420 });
  const c = { length: 1, amplitude: 30, damping: 0 };
  let pendulum;
  let trail = [];
  let graph = [];
  let clock = 0;

  const reset = () => {
    pendulum = createPendulum({ length: c.length, amplitudeDeg: c.amplitude, damping: c.damping });
    trail = [];
    graph = [];
    clock = 0;
    draw();
  };

  const loop = createLoop(
    (dt) => {
      pendulum.step(dt);
      clock += dt;
    },
    () => {
      const th = pendulum.state.theta;
      graph.push({ t: clock, th });
      if (graph.length > 600) graph.shift();
      draw();
    }
  );

  function draw() {
    const W = canvas.width, H = canvas.height;
    const pivotX = W / 2, pivotY = 42;
    // Rod length in pixels: grows with the slider, but stays inside the canvas
    // even at the widest starting angle.
    const a0 = (c.amplitude * Math.PI) / 180;
    const maxL = Math.min(H - 130 - pivotY, (W / 2 - 44) / Math.max(0.34, Math.sin(a0)));
    const L = maxL * Math.min(1, 0.55 + 0.28 * c.length);
    const th = pendulum.state.theta, om = pendulum.state.omega;
    const bx = pivotX + Math.sin(th) * L, by = pivotY + Math.cos(th) * L;
    ctx.clearRect(0, 0, W, H);

    // support bar
    ctx.strokeStyle = 'rgba(245,247,255,0.55)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(pivotX - 60, pivotY - 8); ctx.lineTo(pivotX + 60, pivotY - 8); ctx.stroke();

    // vertical reference and protractor arc for the starting angle
    ctx.strokeStyle = 'rgba(245,247,255,0.25)'; ctx.lineWidth = 1; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(pivotX, pivotY + L + 20); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(245,197,66,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(pivotX, pivotY, L, Math.PI / 2 - a0, Math.PI / 2 + a0); ctx.stroke();

    // fading trail
    const last = trail[trail.length - 1];
    if (!last || Math.hypot(last.x - bx, last.y - by) > 1.2) trail.push({ x: bx, y: by });
    if (trail.length > 34) trail.shift();
    trail.forEach((p, i) => {
      ctx.fillStyle = `rgba(239,92,168,${(i / trail.length) * 0.4})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    });

    // rod and bob
    ctx.strokeStyle = 'rgba(245,247,255,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ef5ca8'; ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5f7ff'; ctx.beginPath(); ctx.arc(pivotX, pivotY, 5, 0, Math.PI * 2); ctx.fill();

    // velocity arrow, tangent to the arc
    const speed = om * c.length; // m/s along the arc
    const tx = Math.cos(th), ty = -Math.sin(th);
    const ex = bx + tx * speed * 22, ey = by + ty * speed * 22;
    if (Math.abs(speed) > 0.05) {
      ctx.strokeStyle = '#00d9ff'; ctx.fillStyle = '#00d9ff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      const a = Math.atan2(ey - by, ex - bx);
      ctx.beginPath(); ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 9 * Math.cos(a - 0.4), ey - 9 * Math.sin(a - 0.4));
      ctx.lineTo(ex - 9 * Math.cos(a + 0.4), ey - 9 * Math.sin(a + 0.4)); ctx.fill();
    }

    // angle against time strip
    const gx = 22, gw = W - 44, gh = 96, mid = H - 56;
    ctx.strokeStyle = 'rgba(245,247,255,0.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(gx, mid); ctx.lineTo(gx + gw, mid); ctx.stroke();
    ctx.strokeStyle = '#00d9ff'; ctx.lineWidth = 2; ctx.beginPath();
    const t0 = graph.length ? graph[0].t : 0;
    graph.forEach((p, i) => {
      const x = gx + ((p.t - t0) / 6) * gw;
      const y = mid - (p.th / (a0 || 1)) * (gh / 2);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.stroke();

    const ideal = smallAnglePeriod(c.length);
    const deg = (th * 180) / Math.PI;
    canvas.setAttribute('aria-label', `${t('lab.pendulum.title')}: ${deg.toFixed(1)}°`);
    readout.textContent =
      `${t('lab.angleNow')}: ${ltr(`${deg.toFixed(1)}°`)} · ${t('lab.smallAngle')}: ${ltr(`${ideal.toFixed(2)} s`)} · ${t('lab.period')}: ${ltr(`${(pendulum.state.period ?? ideal).toFixed(2)} s`)} · ${t('lab.speedNow')}: ${ltr(`${Math.abs(speed).toFixed(2)} m/s`)}`;
  }

  const buttons = el('div', 'sim__buttons');
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  buttons.append(playPause(loop), again);

  const s = (label, key, min, max, step, unit) =>
    slider({ label, min, max, step, value: c[key], unit, onInput: (v) => { c[key] = v; reset(); } });
  card.append(
    canvas,
    buttons,
    controlsRow([s(t('lab.length'), 'length', 0.2, 2, 0.05, 'm'), s(t('lab.amplitude'), 'amplitude', 2, 80, 1, '°'), s(t('lab.damping'), 'damping', 0, 0.6, 0.05)]),
    readout,
    el('p', 'sim__note', t('lab.pendulum.assumptions'))
  );
  reset();
  return card;
}
