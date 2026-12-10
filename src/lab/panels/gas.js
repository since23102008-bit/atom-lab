/**
 * Ideal gas — a piston over a fixed amount of gas.
 *
 * P = nRT/V with the numbers shown in kPa, kelvin, litres and moles. The piston
 * follows the volume, the particles speed up with temperature, and the pressure
 * bar shows the number the equation gives.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { pressureKPa } from '../sims/gas/model.js';

const MAX_VOLUME = 20;
const MAX_PRESSURE = 700; // kPa, the top of the gauge

export function gasPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.gas.title'), width: 640, height: 380 });
  const controls = { moles: 1, temperature: 300, volume: 10 };
  let pressure = pressureKPa({ moles: 1, temperature: 300, volumeLitres: 10 });

  // particles live in unit space and bounce inside the gas region
  const parts = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 37) % 97) / 97,
    y: ((i * 53) % 89) / 89,
    vx: ((i % 5) - 2 || 1) * 0.16,
    vy: ((i % 7) - 3 || 1) * 0.16
  }));

  const loop = createLoop(
    (dt) => {
      const speed = Math.sqrt(controls.temperature / 300);
      for (const p of parts) {
        p.x += p.vx * dt * speed * 2.2;
        p.y += p.vy * dt * speed * 2.2;
        if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx); }
        if (p.x > 1) { p.x = 1; p.vx = -Math.abs(p.vx); }
        if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy); }
        if (p.y > 1) { p.y = 1; p.vy = -Math.abs(p.vy); }
      }
    },
    () => draw()
  );

  const recompute = () => {
    pressure = pressureKPa({ moles: controls.moles, temperature: controls.temperature, volumeLitres: controls.volume });
    draw();
  };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const left = 150;
    const right = 380;
    const top = 56;
    const bottom = H - 46;

    ctx.clearRect(0, 0, W, H);

    // the cylinder
    ctx.strokeStyle = 'rgba(245,247,255,0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(left, top - 10);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right, top - 10);
    ctx.stroke();

    // the gas fills a fraction of the cylinder: full at 20 L, a fifth at 4 L
    const fraction = Math.max(0.12, Math.min(1, controls.volume / MAX_VOLUME));
    const gasTop = bottom - (bottom - top) * fraction;

    const fill = ctx.createLinearGradient(0, gasTop, 0, bottom);
    fill.addColorStop(0, 'rgba(0,217,255,0.1)');
    fill.addColorStop(1, 'rgba(0,217,255,0.26)');
    ctx.fillStyle = fill;
    ctx.fillRect(left + 2, gasTop, right - left - 4, bottom - gasTop);

    // particles
    ctx.fillStyle = 'rgba(245,247,255,0.75)';
    for (const p of parts) {
      const px = left + 10 + p.x * (right - left - 20);
      const py = gasTop + 10 + p.y * Math.max(6, bottom - gasTop - 20);
      ctx.beginPath();
      ctx.arc(px, py, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // the piston, with the gas pushing up on it
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(left - 4, gasTop); ctx.lineTo(right + 4, gasTop); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,217,255,0.8)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo((left + right) / 2, gasTop); ctx.lineTo((left + right) / 2, top - 34); ctx.stroke();
    ctx.fillStyle = 'rgba(245,197,66,0.85)';
    for (const dx of [-24, 0, 24]) {
      const ax = (left + right) / 2 + dx;
      ctx.beginPath();
      ctx.moveTo(ax, gasTop + 26);
      ctx.lineTo(ax, gasTop + 12);
      ctx.lineTo(ax - 5, gasTop + 18);
      ctx.lineTo(ax + 5, gasTop + 18);
      ctx.fill();
    }

    // volume scale down the right side of the cylinder
    ctx.font = '12px system-ui, sans-serif';
    for (let v = 0; v <= MAX_VOLUME; v += 4) {
      const y = bottom - (v / MAX_VOLUME) * (bottom - top);
      ctx.strokeStyle = 'rgba(245,247,255,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(right + 4, y); ctx.lineTo(right + 12, y); ctx.stroke();
      ctx.fillStyle = 'rgba(245,247,255,0.5)';
      ctx.fillText(`${v}`, right + 16, y + 4);
    }

    // pressure gauge
    const gx = 470;
    const gTop = 70;
    const gBottom = H - 70;
    const gHeight = gBottom - gTop;
    ctx.strokeStyle = 'rgba(245,247,255,0.3)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(gx, gTop, 46, gHeight);
    const level = Math.min(1, pressure / MAX_PRESSURE);
    const bar = ctx.createLinearGradient(0, gBottom, 0, gTop);
    bar.addColorStop(0, 'rgba(239,92,168,0.45)');
    bar.addColorStop(1, 'rgba(239,92,168,0.95)');
    ctx.fillStyle = bar;
    ctx.fillRect(gx + 2, gBottom - gHeight * level, 42, gHeight * level);
    ctx.fillStyle = '#f5f7ff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${pressure.toFixed(0)} kPa`, gx - 8, gTop - 14);
    ctx.fillStyle = 'rgba(245,247,255,0.5)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(t('lab.gas.pressure'), gx - 8, gBottom + 20);

    canvas.setAttribute(
      'aria-label',
      `${t('lab.gas.title')}: ${controls.volume} L at ${controls.temperature} K gives ${pressure.toFixed(0)} kPa`
    );
    readout.textContent =
      `${t('lab.gas.pressure')}: ${ltr(`${pressure.toFixed(1)} kPa`)}` +
      ` · ${t('lab.gas.volume')}: ${ltr(`${controls.volume.toFixed(0)} L`)}` +
      ` · ${t('lab.gas.temperature')}: ${ltr(`${controls.temperature.toFixed(0)} K`)}` +
      ` · ${t('lab.gas.moles')}: ${ltr(controls.moles.toFixed(2))}`;
  }

  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop));

  card.append(
    canvas,
    buttons,
    controlsRow([
      slider({ label: t('lab.gas.volume'), min: 4, max: 20, step: 1, value: controls.volume, unit: 'L', onInput: (v) => { controls.volume = v; recompute(); } }),
      slider({ label: t('lab.gas.temperature'), min: 150, max: 600, step: 10, value: controls.temperature, unit: 'K', onInput: (v) => { controls.temperature = v; recompute(); } }),
      slider({ label: t('lab.gas.moles'), min: 0.2, max: 3, step: 0.1, value: controls.moles, unit: 'mol', onInput: (v) => { controls.moles = v; recompute(); } })
    ]),
    readout,
    el('p', 'sim__note', t('lab.gas.assumptions'))
  );

  recompute();
  return card;
}
