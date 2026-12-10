/**
 * Two blocks colliding on a straight track.
 *
 * The blocks slide in, meet, and leave with the speeds the restitution
 * coefficient gives them. The readout shows momentum and energy either side of
 * the hit so the conserved and the lost quantity sit next to each other.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { finalVelocities, momentum, kineticEnergy } from '../sims/collisions/model.js';

export function collisionsPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.collisions.title'), width: 640, height: 320 });
  const c = { m1: 1.5, u1: 3, m2: 1, u2: -1.5, restitution: 0.6 };
  const WORLD = 10; // metres across the track
  let x1 = 2;
  let x2 = 7.5;
  let v1 = c.u1;
  let v2 = c.u2;
  let hit = false;

  const halfWidth = (m) => 0.32 + m * 0.1;

  const reset = () => {
    x1 = 2;
    x2 = 7.5;
    v1 = c.u1;
    v2 = c.u2;
    hit = false;
    draw();
  };

  const loop = createLoop(
    (dt) => {
      x1 += v1 * dt;
      x2 += v2 * dt;
      if (!hit && x2 - x1 <= halfWidth(c.m1) + halfWidth(c.m2)) {
        const out = finalVelocities({ m1: c.m1, u1: v1, m2: c.m2, u2: v2, restitution: c.restitution });
        v1 = out.v1;
        v2 = out.v2;
        hit = true;
      }
      if (x1 < halfWidth(c.m1) * 0.2 || x2 > WORLD - halfWidth(c.m2) * 0.2) reset();
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const px = (m) => 40 + (m / WORLD) * (W - 80);
    const floorY = H * 0.66;
    const bh = 54;

    ctx.clearRect(0, 0, W, H);

    // track
    ctx.strokeStyle = 'rgba(245,247,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20, floorY); ctx.lineTo(W - 20, floorY); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,247,255,0.16)';
    ctx.lineWidth = 1;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(245,247,255,0.4)';
    ctx.textAlign = 'center';
    for (let m = 0; m <= WORLD; m += 1) {
      const x = px(m);
      ctx.beginPath(); ctx.moveTo(x, floorY); ctx.lineTo(x, floorY + 7); ctx.stroke();
      if (m % 2 === 0) ctx.fillText(String(m), x, floorY + 22);
    }
    ctx.textAlign = 'left';

    const blocks = [
      { x: x1, m: c.m1, v: v1, color: 'rgba(0,217,255,0.85)', stroke: '#00d9ff' },
      { x: x2, m: c.m2, v: v2, color: 'rgba(239,92,168,0.85)', stroke: '#ef5ca8' }
    ];
    for (const b of blocks) {
      const w = halfWidth(b.m) * 2 * ((W - 80) / WORLD);
      const cx = px(b.x);
      ctx.fillStyle = b.color;
      ctx.strokeStyle = b.stroke;
      ctx.lineWidth = 2;
      if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(cx - w / 2, floorY - bh, w, bh, 6); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillRect(cx - w / 2, floorY - bh, w, bh);
        ctx.strokeRect(cx - w / 2, floorY - bh, w, bh);
      }
      ctx.fillStyle = '#0f1a33';
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${b.m.toFixed(1)} kg`, cx, floorY - bh / 2 + 5);

      // velocity arrow above the block
      const len = Math.min(90, Math.abs(b.v) * 18);
      if (len > 4) {
        const dir = Math.sign(b.v);
        const y = floorY - bh - 22;
        const tip = Math.max(10, Math.min(W - 10, cx + dir * len));
        const reach = Math.abs(tip - cx);
        ctx.strokeStyle = b.stroke;
        ctx.fillStyle = b.stroke;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(tip, y); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tip + dir * 9, y);
        ctx.lineTo(tip - dir * 4, y - 6);
        ctx.lineTo(tip - dir * 4, y + 6);
        ctx.fill();
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = dir > 0 ? 'right' : 'left';
        ctx.fillText(`${Math.abs(b.v).toFixed(2)} m/s`, cx - dir * 10, y - 10);
        ctx.textAlign = 'center';
      }
      ctx.textAlign = 'left';
    }

    const pBefore = momentum({ m1: c.m1, u1: c.u1, m2: c.m2, u2: c.u2 });
    const eBefore = kineticEnergy({ m1: c.m1, u1: c.u1, m2: c.m2, u2: c.u2 });
    const pNow = momentum({ m1: c.m1, u1: v1, m2: c.m2, u2: v2 });
    const eNow = kineticEnergy({ m1: c.m1, u1: v1, m2: c.m2, u2: v2 });
    const lost = Math.max(0, eBefore - eNow);

    canvas.setAttribute('aria-label', `${t('lab.collisions.title')}: ${hit ? 'after' : 'before'} the hit`);
    readout.textContent =
      `${t('lab.collisions.momentum')}: ${ltr(`${pBefore.toFixed(2)} → ${pNow.toFixed(2)} kg·m/s`)}` +
      ` · ${t('lab.collisions.energy')}: ${ltr(`${eBefore.toFixed(2)} → ${eNow.toFixed(2)} J`)}` +
      ` · ${t('lab.collisions.lost')}: ${ltr(`${lost.toFixed(2)} J`)}`;
  }

  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop), again);

  const s = (key, label, min, max, step, unit) =>
    slider({ label: t(`lab.collisions.${label}`), min, max, step, value: c[key], unit, onInput: (v) => { c[key] = v; reset(); } });

  card.append(
    canvas,
    controlsRow([
      s('m1', 'm1', 0.5, 5, 0.1, 'kg'),
      s('u1', 'u1', 0, 6, 0.1, 'm/s'),
      s('m2', 'm2', 0.5, 5, 0.1, 'kg'),
      s('u2', 'u2', -6, 0, 0.1, 'm/s'),
      s('restitution', 'restitution', 0, 1, 0.05, '')
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.collisions.assumptions'))
  );

  draw();
  return card;
}
