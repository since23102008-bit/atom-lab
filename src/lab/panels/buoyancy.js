/**
 * A block lowered into a liquid.
 *
 * A block lighter than the liquid floats with only part of it under the
 * surface; a heavier one sinks and keeps the whole buoyant force. The two
 * arrows show the weight and the push of the liquid.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { buoyantForce, weight, floats, submergedFraction } from '../sims/buoyancy/model.js';

export function buoyancyPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.buoyancy.title'), width: 640, height: 340 });
  const c = { bodyDensity: 600, fluidDensity: 1000, volume: 2 }; // kg/m³ and litres
  let drop = 0; // 0 above the liquid, 1 settled

  const reset = () => { drop = 0; draw(); };
  const loop = createLoop((dt) => { drop = Math.min(1, drop + dt * 0.9); }, () => draw());

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const tankX = 90;
    const tankW = W - 220;
    const tankTop = 54;
    const tankBottom = H - 46;
    const surface = tankTop + (tankBottom - tankTop) * 0.28;
    const vol = c.volume / 1000; // m³
    const mass = c.bodyDensity * vol;
    const under = submergedFraction({ bodyDensity: c.bodyDensity, fluidDensity: c.fluidDensity });
    const up = buoyantForce({ fluidDensity: c.fluidDensity, volume: vol * under });
    const down = weight({ mass });
    const floating = floats({ bodyDensity: c.bodyDensity, fluidDensity: c.fluidDensity });

    ctx.clearRect(0, 0, W, H);

    // tank
    ctx.strokeStyle = 'rgba(245,247,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tankX, tankTop);
    ctx.lineTo(tankX, tankBottom);
    ctx.lineTo(tankX + tankW, tankBottom);
    ctx.lineTo(tankX + tankW, tankTop);
    ctx.stroke();

    // liquid
    const grad = ctx.createLinearGradient(0, surface, 0, tankBottom);
    grad.addColorStop(0, 'rgba(0,217,255,0.22)');
    grad.addColorStop(1, 'rgba(0,217,255,0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(tankX + 2, surface, tankW - 4, tankBottom - surface - 2);
    ctx.strokeStyle = 'rgba(0,217,255,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tankX + 2, surface); ctx.lineTo(tankX + tankW - 2, surface); ctx.stroke();

    // the block
    const side = 40 + c.volume * 8;
    const bw = side;
    const bh = side;
    const travel = (surface - 70) * (1 - drop);
    const centreY = floating
      ? surface + bh / 2 - bh * under + travel
      : tankBottom - 6 - bh / 2 - travel * 0.2;
    const cx = tankX + tankW * 0.5;
    const by = Math.max(tankTop + 4, centreY - bh / 2);

    ctx.fillStyle = 'rgba(239,92,168,0.85)';
    ctx.strokeStyle = '#ef5ca8';
    ctx.lineWidth = 2;
    if (ctx.roundRect) {
      ctx.beginPath(); ctx.roundRect(cx - bw / 2, by, bw, bh, 6); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillRect(cx - bw / 2, by, bw, bh);
      ctx.strokeRect(cx - bw / 2, by, bw, bh);
    }
    ctx.fillStyle = '#0f1a33';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${c.bodyDensity}`, cx, by + bh / 2 + 4);
    ctx.textAlign = 'left';

    // weight down, buoyancy up
    const arrow = (dir, len, color, label) => {
      const ax = cx + bw / 2 + 40;
      const ay = by + bh / 2;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay + dir * len); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax, ay + dir * (len + 9));
      ctx.lineTo(ax - 6, ay + dir * (len - 3));
      ctx.lineTo(ax + 6, ay + dir * (len - 3));
      ctx.fill();
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(label, ax + 10, ay + dir * (len / 2) + 4);
    };
    arrow(1, Math.min(120, 20 + down * 3), 'rgba(245,197,66,0.95)', `${down.toFixed(1)} N`);
    arrow(-1, Math.min(120, 20 + up * 3), 'rgba(0,217,255,0.95)', `${up.toFixed(1)} N`);

    // verdict
    ctx.fillStyle = floating ? 'rgba(0,217,255,0.9)' : 'rgba(245,197,66,0.9)';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(floating ? t('lab.buoyancy.floats') : t('lab.buoyancy.sinks'), 24, H - 14);
    ctx.fillStyle = 'rgba(245,247,255,0.55)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${(under * 100).toFixed(0)}%`, cx - bw / 2 - 10, surface + 20);
    ctx.textAlign = 'left';

    canvas.setAttribute('aria-label', `${t('lab.buoyancy.title')}: ${floating ? 'floats' : 'sinks'}`);
    readout.textContent =
      `${t('lab.buoyancy.weight')}: ${ltr(`${down.toFixed(1)} N`)}` +
      ` · ${t('lab.buoyancy.up')}: ${ltr(`${up.toFixed(1)} N`)}` +
      ` · ${t('lab.buoyancy.apparent')}: ${ltr(`${(down - up).toFixed(1)} N`)}` +
      ` · ${t('lab.buoyancy.under')}: ${ltr(`${(under * 100).toFixed(0)}%`)}`;
  }

  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop), again);

  const s = (key, label, min, max, step, unit) =>
    slider({ label: t(`lab.buoyancy.${label}`), min, max, step, value: c[key], unit, onInput: (v) => { c[key] = v; reset(); } });

  card.append(
    canvas,
    controlsRow([
      s('bodyDensity', 'bodyDensity', 200, 3000, 20, 'kg/m³'),
      s('fluidDensity', 'fluidDensity', 700, 1400, 10, 'kg/m³'),
      s('volume', 'volume', 0.5, 5, 0.1, 'L')
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.buoyancy.assumptions'))
  );

  draw();
  return card;
}
