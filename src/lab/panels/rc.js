/**
 * RC charging — the voltage curve and a marker that runs along it.
 *
 * Time is shown in units of the time constant, so the shape stays readable
 * whatever R and C are set to.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { charging, timeConstant, timeToFraction } from '../sims/rc/model.js';

export function rcPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.rc.title') });
  const controls = { emf: 12, resistanceK: 10, capacitanceU: 100 };
  let elapsed = 0;

  const params = () => ({
    emf: controls.emf,
    resistance: controls.resistanceK * 1000,
    capacitance: controls.capacitanceU * 1e-6
  });

  const loop = createLoop(
    (dt) => {
      elapsed += dt * 0.6; // slow the animation down so the curve is watchable
      const tau = timeConstant(params());
      if (elapsed > 5 * tau) elapsed = 0;
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const pad = 40;
    const { emf, resistance, capacitance } = params();
    const tau = timeConstant({ resistance, capacitance });
    const window = 5 * tau;
    const xOf = (seconds) => pad + (seconds / window) * (W - pad * 2);
    const yOf = (volts) => H - pad - (volts / emf) * (H - pad * 2);

    ctx.clearRect(0, 0, W, H);

    // axes
    ctx.strokeStyle = 'rgba(245,247,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad, H - pad);
    ctx.lineTo(W - pad, H - pad);
    ctx.stroke();

    // the source voltage as a dashed ceiling
    ctx.strokeStyle = 'rgba(245,197,66,0.5)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(pad, yOf(emf));
    ctx.lineTo(W - pad, yOf(emf));
    ctx.stroke();
    ctx.setLineDash([]);

    // the charging curve
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 200; i += 1) {
      const seconds = (i / 200) * window;
      const point = charging({ emf, resistance, capacitance, time: seconds });
      const x = xOf(seconds);
      const y = yOf(point.vc);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // the marker
    const now = charging({ emf, resistance, capacitance, time: elapsed });
    ctx.fillStyle = '#ef5ca8';
    ctx.beginPath();
    ctx.arc(xOf(elapsed), yOf(now.vc), 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5f7ff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${(now.fraction * 100).toFixed(0)}%`, xOf(elapsed) + 10, yOf(now.vc) - 10);
    ctx.fillText('τ', W - pad - 14, H - pad + 18);
    ctx.fillText(`${(window / 1000).toFixed(1)} s`, pad, H - pad + 18);

    const toSixtyThree = timeToFraction({ resistance, capacitance, fraction: 0.632 });

    canvas.setAttribute(
      'aria-label',
      `${t('lab.rc.title')}: ${now.vc.toFixed(2)} V of ${emf} V after ${elapsed.toFixed(3)} s`
    );
    readout.textContent =
      `${t('lab.rc.tau')}: ${ltr(`${tau.toFixed(3)} s`)}` +
      ` · ${t('lab.rc.voltage')}: ${ltr(`${now.vc.toFixed(2)} V`)}` +
      ` · ${t('lab.rc.current')}: ${ltr(`${(now.current * 1000).toFixed(2)} mA`)}` +
      ` · ${t('lab.rc.charge')}: ${ltr(`${(now.charge * 1e6).toFixed(1)} µC`)}` +
      ` · ${t('lab.rc.sixtyThree')}: ${ltr(`${toSixtyThree.toFixed(3)} s`)}`;
  }

  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop));

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.rc.emf'),
        min: 1,
        max: 24,
        step: 1,
        value: controls.emf,
        unit: 'V',
        onInput: (value) => {
          controls.emf = value;
          elapsed = 0;
          draw();
        }
      }),
      slider({
        label: t('lab.rc.resistance'),
        min: 1,
        max: 100,
        step: 1,
        value: controls.resistanceK,
        unit: 'kΩ',
        onInput: (value) => {
          controls.resistanceK = value;
          elapsed = 0;
          draw();
        }
      }),
      slider({
        label: t('lab.rc.capacitance'),
        min: 1,
        max: 470,
        step: 1,
        value: controls.capacitanceU,
        unit: 'µF',
        onInput: (value) => {
          controls.capacitanceU = value;
          elapsed = 0;
          draw();
        }
      })
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.rc.assumptions'))
  );

  draw();
  return card;
}
