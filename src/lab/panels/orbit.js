/**
 * Planet orbit — Kepler ellipse (sims/orbit/model.js). Sun with glow, orbit
 * path, a fading trail, perihelion and aphelion marks, the radius line with the
 * area swept in the last stretch (equal areas in equal times), and a velocity arrow.
 */
import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { createOrbit, positionAt, periodYears } from '../sims/orbit/model.js';

export function orbitPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.orbit.title'), width: 640, height: 420 });
  const c = { a: 1, e: 0.45, rate: 40 };
  let orbit;
  let recent = [];

  const reset = () => {
    orbit = createOrbit({ semiMajorAxis: c.a, eccentricity: c.e, daysPerSecond: 20 });
    recent = [];
    draw();
  };

  const loop = createLoop(
    (dt) => orbit.step((dt * c.rate) / 20),
    () => draw()
  );

  function draw() {
    const W = canvas.width, H = canvas.height;
    const a = c.a, e = c.e;
    const b = a * Math.sqrt(1 - e * e);
    const margin = 34;
    const scale = Math.min((W - 2 * margin) / (2 * a), (H - 2 * margin) / (2 * b));
    const sunX = W / 2 + a * e * scale;
    const sunY = H / 2;
    const X = (x) => sunX + x * scale;
    const Y = (y) => sunY - y * scale;
    ctx.clearRect(0, 0, W, H);

    // starfield, fixed
    ctx.fillStyle = 'rgba(245,247,255,0.35)';
    for (let i = 0; i < 46; i += 1) ctx.fillRect((i * 97) % W, (i * 53) % H, 1.5, 1.5);

    // orbit path
    ctx.strokeStyle = 'rgba(245,247,255,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 180; i += 1) {
      const p = positionAt((i / 180) * 2 * Math.PI, { semiMajorAxis: a, eccentricity: e });
      if (i) ctx.lineTo(X(p.x), Y(p.y)); else ctx.moveTo(X(p.x), Y(p.y));
    }
    ctx.stroke();

    // perihelion and aphelion marks, labels kept inside the canvas
    ctx.font = '12px system-ui, sans-serif';
    const mark = (x, label, side) => {
      ctx.fillStyle = 'rgba(245,247,255,0.7)';
      ctx.beginPath(); ctx.arc(X(x), Y(0), 3, 0, Math.PI * 2); ctx.fill();
      const w = ctx.measureText(label).width;
      const raw = side > 0 ? X(x) + 10 : X(x) - 10 - w;
      const lx = Math.max(8, Math.min(W - w - 8, raw));
      ctx.fillText(label, lx, Y(0) + 4);
    };
    mark(a * (1 - e), t('lab.orbit.perihelion'), 1);
    mark(-a * (1 + e), t('lab.orbit.aphelion'), -1);

    const st = orbit.state;
    // area swept over the last tenth of the period
    const per = periodYears(a);
    ctx.fillStyle = 'rgba(0,217,255,0.16)'; ctx.beginPath(); ctx.moveTo(sunX, sunY);
    for (let k = 0; k <= 12; k += 1) {
      const m = st.meanAnomaly - (k / 12) * 0.1 * 2 * Math.PI;
      const p = positionAt(m, { semiMajorAxis: a, eccentricity: e });
      ctx.lineTo(X(p.x), Y(p.y));
    }
    ctx.closePath(); ctx.fill();

    // trail
    const last = recent[recent.length - 1];
    if (!last || Math.hypot(last.x - X(st.x), last.y - Y(st.y)) > 1.5) recent.push({ x: X(st.x), y: Y(st.y) });
    if (recent.length > 50) recent.shift();
    recent.forEach((p, i) => { ctx.fillStyle = `rgba(0,217,255,${(i / recent.length) * 0.5})`; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill(); });

    // Sun with a glow
    const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 26);
    glow.addColorStop(0, 'rgba(245,197,66,1)'); glow.addColorStop(1, 'rgba(245,197,66,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.arc(sunX, sunY, 8, 0, Math.PI * 2); ctx.fill();

    // radius line and planet
    ctx.strokeStyle = 'rgba(245,247,255,0.35)'; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(sunX, sunY); ctx.lineTo(X(st.x), Y(st.y)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#00d9ff'; ctx.beginPath(); ctx.arc(X(st.x), Y(st.y), 7, 0, Math.PI * 2); ctx.fill();

    // velocity arrow from two nearby positions
    const next = positionAt(st.meanAnomaly + 0.01, { semiMajorAxis: a, eccentricity: e });
    let dx = X(next.x) - X(st.x), dy = Y(next.y) - Y(st.y);
    const dl = Math.hypot(dx, dy) || 1;
    const len = 12 + 26 * (st.speed / (2 * Math.PI * 1.3));
    dx = (dx / dl) * len; dy = (dy / dl) * len;
    const px = X(st.x), py = Y(st.y), ex = px + dx, ey = py + dy;
    ctx.strokeStyle = '#ef5ca8'; ctx.fillStyle = '#ef5ca8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke();
    const ang = Math.atan2(dy, dx);
    ctx.beginPath(); ctx.moveTo(ex, ey);
    ctx.lineTo(ex - 9 * Math.cos(ang - 0.4), ey - 9 * Math.sin(ang - 0.4));
    ctx.lineTo(ex - 9 * Math.cos(ang + 0.4), ey - 9 * Math.sin(ang + 0.4)); ctx.fill();

    const kms = st.speed * 4.74057;
    canvas.setAttribute('aria-label', `${t('lab.orbit.title')}: r = ${st.radius.toFixed(2)} AU, v = ${kms.toFixed(1)} km/s`);
    readout.textContent =
      `${t('lab.orbit.periodLabel')}: ${ltr(`${per.toFixed(2)} ${t('lab.orbit.yearUnit')}`)} · r = ${ltr(`${st.radius.toFixed(2)} AU`)} · v = ${ltr(`${kms.toFixed(1)} km/s`)}`;
  }

  const buttons = el('div', 'sim__buttons');
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  buttons.append(playPause(loop), again);

  card.append(
    canvas,
    buttons,
    controlsRow([
      slider({ label: t('lab.orbit.axis'), min: 0.4, max: 5, step: 0.1, value: c.a, unit: 'AU', onInput: (v) => { c.a = v; reset(); } }),
      slider({ label: t('lab.orbit.eccentricity'), min: 0, max: 0.7, step: 0.01, value: c.e, onInput: (v) => { c.e = v; reset(); } }),
      slider({ label: t('lab.orbit.speed'), min: 2, max: 120, step: 1, value: c.rate, unit: 'day/s', onInput: (v) => { c.rate = v; } })
    ]),
    readout,
    el('p', 'sim__note', t('lab.orbit.assumptions'))
  );
  reset();
  return card;
}
