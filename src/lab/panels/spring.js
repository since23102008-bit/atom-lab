/**
 * Mass on a spring — simple harmonic motion, frictionless.
 *
 * The block swings about its rest position, the displacement arrow follows it,
 * and the two energy bars trade places every quarter period.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { period, displacement, velocity, totalEnergy } from '../sims/spring/model.js';

export function springPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.spring.title'), width: 640, height: 360 });
  const c = { k: 20, m: 0.5, amplitude: 0.1 };
  let time = 0;

  const loop = createLoop((dt) => { time += dt; }, () => draw());

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const midY = H * 0.44;
    const wall = 46;
    const rest = W * 0.56;
    const scale = (W * 0.3) / 0.25; // pixels per metre of displacement
    const x = displacement({ k: c.k, m: c.m, amplitude: c.amplitude, time });
    const v = velocity({ k: c.k, m: c.m, amplitude: c.amplitude, time });
    const px = rest + x * scale;
    const blockW = 62;

    ctx.clearRect(0, 0, W, H);

    // wall
    ctx.strokeStyle = 'rgba(245,247,255,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(wall, midY - 62); ctx.lineTo(wall, midY + 62); ctx.stroke();
    for (let i = 0; i < 7; i += 1) {
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(wall - 14, midY - 62 + i * 20);
      ctx.lineTo(wall, midY - 52 + i * 20);
      ctx.stroke();
    }

    // rest position
    ctx.strokeStyle = 'rgba(245,247,255,0.28)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(rest, midY - 74); ctx.lineTo(rest, midY + 74); ctx.stroke();
    ctx.setLineDash([]);

    // spring
    const end = px - blockW / 2;
    const coils = 16;
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(wall, midY);
    for (let i = 1; i <= coils; i += 1) {
      const cx = wall + ((end - wall) * i) / coils;
      ctx.lineTo(cx, midY + (i % 2 ? -16 : 16));
    }
    ctx.lineTo(end, midY);
    ctx.stroke();

    // the block
    ctx.fillStyle = 'rgba(239,92,168,0.85)';
    ctx.strokeStyle = '#ef5ca8';
    ctx.lineWidth = 2;
    if (ctx.roundRect) {
      ctx.beginPath(); ctx.roundRect(px - blockW / 2, midY - 34, blockW, 68, 8); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillRect(px - blockW / 2, midY - 34, blockW, 68);
      ctx.strokeRect(px - blockW / 2, midY - 34, blockW, 68);
    }
    ctx.fillStyle = '#0f1a33';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${c.m.toFixed(2)} kg`, px, midY + 5);
    ctx.textAlign = 'left';

    // displacement arrow from the rest position
    if (Math.abs(x) > 0.004) {
      ctx.strokeStyle = 'rgba(245,197,66,0.9)';
      ctx.fillStyle = 'rgba(245,197,66,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rest, midY + 60); ctx.lineTo(px, midY + 60); ctx.stroke();
      const dir = x > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(px + dir * 6, midY + 60);
      ctx.lineTo(px - dir * 6, midY + 55);
      ctx.lineTo(px - dir * 6, midY + 65);
      ctx.fill();
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('x', (rest + px) / 2, midY + 78);
      ctx.textAlign = 'left';
    }

    // velocity arrow
    if (Math.abs(v) > 0.02) {
      const len = Math.min(90, Math.abs(v) * 46);
      const dir = Math.sign(v);
      ctx.strokeStyle = '#00d9ff';
      ctx.fillStyle = '#00d9ff';
      ctx.lineWidth = 2.6;
      const sy = midY - 46;
      ctx.beginPath(); ctx.moveTo(px, sy); ctx.lineTo(px + dir * len, sy); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + dir * (len + 10), sy);
      ctx.lineTo(px + dir * (len - 4), sy - 6);
      ctx.lineTo(px + dir * (len - 4), sy + 6);
      ctx.fill();
    }

    // energy bars
    const e = totalEnergy(c);
    const ke = 0.5 * c.m * v * v;
    const pe = e - ke;
    const barX = W - 150;
    const barTop = 60;
    const barH = H - 150;
    const bars = [
      { label: 'KE', value: ke, color: 'rgba(0,217,255,0.85)' },
      { label: 'PE', value: pe, color: 'rgba(245,197,66,0.85)' }
    ];
    bars.forEach((b, i) => {
      const bx = barX + i * 54;
      ctx.strokeStyle = 'rgba(245,247,255,0.3)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx, barTop, 40, barH);
      const h = e > 0 ? (b.value / e) * barH : 0;
      ctx.fillStyle = b.color;
      ctx.fillRect(bx + 1, barTop + barH - h, 38, h);
      ctx.fillStyle = 'rgba(245,247,255,0.7)';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, bx + 20, barTop - 8);
      ctx.fillText(`${b.value.toFixed(2)} J`, bx + 20, barTop + barH + 18);
      ctx.textAlign = 'left';
    });

    canvas.setAttribute('aria-label', `${t('lab.spring.title')}: x = ${x.toFixed(3)} m, v = ${v.toFixed(2)} m/s`);
    readout.textContent =
      `${t('lab.spring.period')}: ${ltr(`${period(c).toFixed(3)} s`)}` +
      ` · x = ${ltr(`${x.toFixed(3)} m`)}` +
      ` · v = ${ltr(`${v.toFixed(2)} m/s`)}` +
      ` · ${t('lab.spring.energy')}: ${ltr(`${e.toFixed(3)} J`)}`;
  }

  const reset = () => { time = 0; draw(); };
  const buttons = el('div', 'sim__buttons');
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  buttons.append(playPause(loop), again);

  card.append(
    canvas,
    buttons,
    controlsRow([
      slider({ label: t('lab.spring.k'), min: 5, max: 100, step: 1, value: c.k, unit: 'N/m', onInput: (v) => { c.k = v; reset(); } }),
      slider({ label: t('lab.spring.m'), min: 0.1, max: 2, step: 0.05, value: c.m, unit: 'kg', onInput: (v) => { c.m = v; reset(); } }),
      slider({ label: t('lab.spring.amplitude'), min: 0.02, max: 0.2, step: 0.01, value: c.amplitude, unit: 'm', onInput: (v) => { c.amplitude = v; reset(); } })
    ]),
    readout,
    el('p', 'sim__note', t('lab.spring.assumptions'))
  );

  draw();
  return card;
}
