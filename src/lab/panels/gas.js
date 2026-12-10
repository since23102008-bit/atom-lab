/**
 * Ideal gas — a piston over a fixed amount of gas.
 *
 * P = nRT/V with the numbers shown in kPa, kelvin, litres and moles. The piston
 * height follows the volume; the pressure is the number the equation gives.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel } from '../kit.js';
import { pressureKPa } from '../sims/gas/model.js';

export function gasPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.gas.title') });
  const controls = { moles: 1, temperature: 300, volume: 10 };
  let pressure = 0;

  const recompute = () => {
    pressure = pressureKPa({ moles: controls.moles, temperature: controls.temperature, volumeLitres: controls.volume });
    draw();
  };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const left = W * 0.32;
    const right = W * 0.62;
    const top = 40;
    const bottom = H - 40;

    ctx.clearRect(0, 0, W, H);

    // the cylinder
    ctx.strokeStyle = 'rgba(245,247,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right, top);
    ctx.stroke();

    // the gas fills a fraction of the cylinder: full at 20 L, a fifth at 4 L
    const fraction = Math.max(0.12, Math.min(1, controls.volume / 20));
    const gasTop = bottom - (bottom - top) * fraction;

    ctx.fillStyle = 'rgba(0,217,255,0.14)';
    ctx.fillRect(left + 2, gasTop, right - left - 4, bottom - gasTop);

    // the piston
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(left, gasTop);
    ctx.lineTo(right, gasTop);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,217,255,0.8)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo((left + right) / 2, gasTop);
    ctx.lineTo((left + right) / 2, top - 24);
    ctx.stroke();

    // a few gas particles, evenly spread so the picture never looks emptier
    // than the gas it stands for
    ctx.fillStyle = 'rgba(245,247,255,0.55)';
    const count = 26;
    for (let i = 0; i < count; i += 1) {
      const px = left + 8 + ((i * 37) % (right - left - 16));
      const py = gasTop + 8 + ((i * 53) % Math.max(8, bottom - gasTop - 16));
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // readouts on the canvas: pressure and temperature
    ctx.fillStyle = '#f5f7ff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${pressure.toFixed(1)} kPa`, right + 18, gasTop + 5);
    ctx.fillStyle = 'rgba(245,247,255,0.7)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${controls.volume.toFixed(1)} L`, right + 18, gasTop + 26);
    ctx.fillText(`${controls.temperature.toFixed(0)} K`, right + 18, gasTop + 46);

    canvas.setAttribute(
      'aria-label',
      `${t('lab.gas.title')}: ${controls.moles} mol at ${controls.temperature} K in ${controls.volume} L gives ${pressure.toFixed(1)} kPa`
    );
    readout.textContent =
      `${t('lab.gas.pressure')}: ${ltr(`${pressure.toFixed(1)} kPa`)}` +
      ` · n = ${ltr(`${controls.moles.toFixed(1)} mol`)}` +
      ` · T = ${ltr(`${controls.temperature.toFixed(0)} K`)}` +
      ` · V = ${ltr(`${controls.volume.toFixed(1)} L`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.gas.moles'),
        min: 0.1,
        max: 5,
        step: 0.1,
        value: controls.moles,
        unit: 'mol',
        onInput: (value) => {
          controls.moles = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.gas.temperature'),
        min: 100,
        max: 900,
        step: 10,
        value: controls.temperature,
        unit: 'K',
        onInput: (value) => {
          controls.temperature = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.gas.volume'),
        min: 1,
        max: 20,
        step: 0.5,
        value: controls.volume,
        unit: 'L',
        onInput: (value) => {
          controls.volume = value;
          recompute();
        }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.gas.assumptions'))
  );

  recompute();
  return card;
}
