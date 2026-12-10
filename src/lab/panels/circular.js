/**
 * A body going round a circle at constant speed.
 *
 * The speed stays the same but the direction does not, so the acceleration
 * points at the centre the whole way round. The ball leaves a short trail so
 * the circle is visible even when the page is paused.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { centripetalAcceleration, centripetalForce, period, bankingAngle } from '../sims/circular/model.js';

export function circularPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.circular.title'), width: 640, height: 340 });
  const c = { radius: 2, speed: 6, mass: 1.5 };
  let theta = 0;
  const trail = [];

  const reset = () => { theta = 0; trail.length = 0; draw(); };
  const loop = createLoop(
    (dt) => {
      theta += (c.speed / c.radius) * dt;
      if (trail.length === 0 || Math.abs(theta - trail[trail.length - 1]) > 0.06) {
        trail.push(theta);
        if (trail.length > 70) trail.shift();
      }
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const cx = W * 0.5;
    const cy = H * 0.54;
    const R = Math.min(H * 0.36, (W * 0.34) * (c.radius / 5) + H * 0.12);
    const a = centripetalAcceleration({ speed: c.speed, radius: c.radius });
    const F = centripetalForce({ mass: c.mass, speed: c.speed, radius: c.radius });

    ctx.clearRect(0, 0, W, H);

    // the path
    ctx.strokeStyle = 'rgba(245,247,255,0.18)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // centre mark and radius line
    ctx.fillStyle = 'rgba(245,247,255,0.5)';
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    const bx = cx + R * Math.cos(theta);
    const by = cy + R * Math.sin(theta);
    ctx.strokeStyle = 'rgba(0,217,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = 'rgba(0,217,255,0.8)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`r = ${c.radius.toFixed(1)} m`, (cx + bx) / 2 + 6, (cy + by) / 2 - 6);

    // the trail
    for (let i = 0; i < trail.length; i += 1) {
      const p = trail[i];
      const alpha = (i / trail.length) * 0.5;
      ctx.fillStyle = `rgba(0,217,255,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + R * Math.cos(p), cy + R * Math.sin(p), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // the ball
    ctx.fillStyle = 'rgba(245,197,66,0.95)';
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // velocity, along the tangent
    const tanX = -Math.sin(theta);
    const tanY = Math.cos(theta);
    const vLen = Math.min(96, 16 + c.speed * 4);
    ctx.strokeStyle = '#00d9ff';
    ctx.fillStyle = '#00d9ff';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + tanX * vLen, by + tanY * vLen); ctx.stroke();
    let ang = Math.atan2(tanY, tanX);
    ctx.beginPath();
    ctx.moveTo(bx + tanX * (vLen + 10), by + tanY * (vLen + 10));
    ctx.lineTo(bx + tanX * vLen + 7 * Math.cos(ang + 2.5), by + tanY * vLen + 7 * Math.sin(ang + 2.5));
    ctx.lineTo(bx + tanX * vLen + 7 * Math.cos(ang - 2.5), by + tanY * vLen + 7 * Math.sin(ang - 2.5));
    ctx.fill();
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('v', bx + tanX * (vLen + 16), by + tanY * (vLen + 16) + 4);

    // acceleration, at the centre
    const aLen = Math.min(86, 20 + a * 2.2);
    ctx.strokeStyle = '#ef5ca8';
    ctx.fillStyle = '#ef5ca8';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - Math.cos(theta) * aLen, by - Math.sin(theta) * aLen); ctx.stroke();
    ang = Math.atan2(-Math.sin(theta), -Math.cos(theta));
    ctx.beginPath();
    ctx.moveTo(bx - Math.cos(theta) * (aLen + 10), by - Math.sin(theta) * (aLen + 10));
    ctx.lineTo(bx - Math.cos(theta) * aLen + 7 * Math.cos(ang + 2.5), by - Math.sin(theta) * aLen + 7 * Math.sin(ang + 2.5));
    ctx.lineTo(bx - Math.cos(theta) * aLen + 7 * Math.cos(ang - 2.5), by - Math.sin(theta) * aLen + 7 * Math.sin(ang - 2.5));
    ctx.fill();
    ctx.fillText('a', bx - Math.cos(theta) * (aLen + 16), by - Math.sin(theta) * (aLen + 16) + 4);

    canvas.setAttribute('aria-label', `${t('lab.circular.title')}: r ${c.radius} m, v ${c.speed} m/s`);
    readout.textContent =
      `${t('lab.circular.acceleration')}: ${ltr(`${a.toFixed(2)} m/s²`)}` +
      ` · ${t('lab.circular.force')}: ${ltr(`${F.toFixed(1)} N`)}` +
      ` · ${t('lab.circular.period')}: ${ltr(`${period({ speed: c.speed, radius: c.radius }).toFixed(2)} s`)}` +
      ` · ${t('lab.circular.banking')}: ${ltr(`${bankingAngle({ speed: c.speed, radius: c.radius }).toFixed(0)}°`)}`;
  }

  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop), again);

  const s = (key, label, min, max, step, unit) =>
    slider({ label: t(`lab.circular.${label}`), min, max, step, value: c[key], unit, onInput: (v) => { c[key] = v; reset(); } });

  card.append(
    canvas,
    controlsRow([s('radius', 'radius', 0.5, 5, 0.1, 'm'), s('speed', 'speed', 1, 20, 0.5, 'm/s'), s('mass', 'mass', 0.5, 5, 0.1, 'kg')]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.circular.assumptions'))
  );

  draw();
  return card;
}
