/**
 * A block on a rough inclined plane.
 *
 * Below the critical angle the block does not move at all: the friction arrow
 * grows with the angle until it can no longer hold, and then the block slides
 * down the slope and the timer runs.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { acceleration, normalForce, maxFriction, criticalAngle, speedAtBottom } from '../sims/incline/model.js';

export function inclinePanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.incline.title'), width: 640, height: 340 });
  const c = { angle: 22, mu: 0.3, mass: 2 };
  const RUN = 3; // metres of slope
  let d = 0;
  let v = 0;

  const reset = () => { d = 0; v = 0; draw(); };
  const loop = createLoop(
    (dt) => {
      const a = acceleration({ angle: c.angle, mu: c.mu });
      if (a <= 0) { d = 0; v = 0; return; }
      v += a * dt;
      d += v * dt;
      if (d > RUN) { d = RUN; v = 0; }
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const rad = (c.angle * Math.PI) / 180;
    const L = 300; // pixels along the slope
    const baseX = 70;
    const baseY = H - 62;
    const topX = baseX;
    const topY = baseY - L * Math.sin(rad);
    const endX = baseX + L * Math.cos(rad);
    const scale = L / RUN; // pixels per metre along the slope
    const a = acceleration({ angle: c.angle, mu: c.mu });
    const sliding = a > 0;

    ctx.clearRect(0, 0, W, H);

    // the ramp
    ctx.fillStyle = 'rgba(0,217,255,0.10)';
    ctx.strokeStyle = 'rgba(0,217,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(endX, baseY);
    ctx.lineTo(baseX, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // the angle arc and label at the foot
    ctx.strokeStyle = 'rgba(245,247,255,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(baseX, baseY, 54, -rad, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245,247,255,0.75)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${c.angle.toFixed(0)}°`, baseX + 60, baseY - 16);

    // the block, riding on the slope
    const bx = topX + d * scale * Math.cos(rad);
    const by = topY + d * scale * Math.sin(rad);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rad);
    const bw = 54;
    const bh = 34;
    ctx.fillStyle = 'rgba(239,92,168,0.85)';
    ctx.strokeStyle = '#ef5ca8';
    ctx.lineWidth = 2;
    if (ctx.roundRect) {
      ctx.beginPath(); ctx.roundRect(-bw / 2, -bh - 2, bw, bh, 5); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillRect(-bw / 2, -bh - 2, bw, bh);
      ctx.strokeRect(-bw / 2, -bh - 2, bw, bh);
    }
    ctx.restore();

    // the forces on the block: down-slope pull, up-slope friction, normal
    const pull = c.mass * 9.81 * Math.sin(rad);
    const fric = sliding ? maxFriction({ mass: c.mass, angle: c.angle, mu: c.mu }) : Math.min(pull, maxFriction({ mass: c.mass, angle: c.angle, mu: c.mu }));
    const norm = normalForce({ mass: c.mass, angle: c.angle });
    const arrow = (ax, ay, dx, dy, len, color, label) => {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + dx * len, ay + dy * len); ctx.stroke();
      const ang = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(ax + dx * (len + 9), ay + dy * (len + 9));
      ctx.lineTo(ax + dx * len + 7 * Math.cos(ang + 2.5), ay + dy * len + 7 * Math.sin(ang + 2.5));
      ctx.lineTo(ax + dx * len + 7 * Math.cos(ang - 2.5), ay + dy * len + 7 * Math.sin(ang - 2.5));
      ctx.fill();
      if (label) {
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(label, ax + dx * (len + 14), ay + dy * (len + 14) + 4);
      }
    };
    const cx = bx;
    const cy = by - 18;
    arrow(cx, cy, Math.cos(rad), Math.sin(rad), Math.min(110, 22 + pull * 6), 'rgba(245,197,66,0.95)', `${pull.toFixed(1)} N`);
    arrow(cx, cy, -Math.cos(rad), -Math.sin(rad), Math.min(90, 12 + fric * 6), 'rgba(239,92,168,0.95)', '');
    arrow(cx, cy, Math.sin(rad), -Math.cos(rad), Math.min(90, 14 + norm * 4), 'rgba(0,217,255,0.95)', '');

    // status note in the corner
    ctx.fillStyle = sliding ? 'rgba(0,217,255,0.9)' : 'rgba(245,197,66,0.9)';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(sliding ? t('lab.incline.moving') : t('lab.incline.holding'), 24, H - 16);

    canvas.setAttribute('aria-label', `${t('lab.incline.title')}: ${c.angle} degrees, mu ${c.mu}`);
    readout.textContent =
      `${t('lab.incline.acceleration')}: ${ltr(`${a.toFixed(2)} m/s²`)}` +
      ` · ${t('lab.incline.normal')}: ${ltr(`${norm.toFixed(1)} N`)}` +
      ` · ${t('lab.incline.friction')}: ${ltr(`${fric.toFixed(1)} N`)}` +
      ` · ${t('lab.incline.critical')}: ${ltr(`${criticalAngle({ mu: c.mu }).toFixed(1)}°`)}` +
      ` · ${t('lab.incline.speed')}: ${ltr(`${speedAtBottom({ angle: c.angle, mu: c.mu, distance: RUN }).toFixed(2)} m/s`)}`;
  }

  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop), again);

  const s = (key, label, min, max, step, unit) =>
    slider({ label: t(`lab.incline.${label}`), min, max, step, value: c[key], unit, onInput: (v2) => { c[key] = v2; reset(); } });

  card.append(
    canvas,
    controlsRow([s('angle', 'angle', 0, 45, 1, '°'), s('mu', 'mu', 0, 1, 0.02, ''), s('mass', 'mass', 0.5, 5, 0.1, 'kg')]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.incline.assumptions'))
  );

  draw();
  return card;
}
