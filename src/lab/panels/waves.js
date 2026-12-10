/**
 * Wave superposition — two travelling waves and their sum.
 *
 * Physics from sims/waves/model.js. The panel animates in time so the sum can
 * be watched: in step the crests add, in antiphase they cancel. No sound is
 * played; the picture is the whole point.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { waveAt, resultantAmplitude, wavelength } from '../sims/waves/model.js';

const SPAN_METRES = 10; // how much x the canvas shows

export function wavesPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.waves.title') });
  const controls = { a1: 1, a2: 1, phase: 0, lambda: 2 };
  let time = 0;
  const omega = 2 * Math.PI * 0.35; // one cycle every ~2.9 s of screen time

  const loop = createLoop(
    (dt) => {
      time += dt;
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const midY = H / 2;
    const amp = H * 0.26;
    const k = (2 * Math.PI) / controls.lambda;
    const points = 320;

    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(245,247,255,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(W, midY);
    ctx.stroke();

    const plot = (valueAt, color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i <= points; i += 1) {
        const xWorld = (i / points) * SPAN_METRES;
        const x = (i / points) * W;
        const y = midY - amp * valueAt(xWorld);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    plot((x) => waveAt({ amplitude: controls.a1, k, omega, x, t: time }), 'rgba(239,92,168,0.6)', 1.5);
    plot(
      (x) => waveAt({ amplitude: controls.a2, k, omega, phase: controls.phase, x, t: time }),
      'rgba(245,197,66,0.6)',
      1.5
    );
    plot(
      (x) =>
        waveAt({ amplitude: controls.a1, k, omega, x, t: time }) +
        waveAt({ amplitude: controls.a2, k, omega, phase: controls.phase, x, t: time }),
      '#00d9ff',
      2.5
    );

    const total = resultantAmplitude({ a1: controls.a1, a2: controls.a2, phase: controls.phase });
    const kind =
      total < 1e-6
        ? t('lab.waves.destructive')
        : Math.abs(total - (controls.a1 + controls.a2)) < 1e-6
          ? t('lab.waves.constructive')
          : t('lab.waves.partial');

    canvas.setAttribute(
      'aria-label',
      `${t('lab.waves.title')}: resultant amplitude ${total.toFixed(2)}, phase ${(controls.phase / Math.PI).toFixed(2)}π`
    );
    readout.textContent =
      `${t('lab.waves.resultant')}: ${ltr(total.toFixed(2))}` +
      ` · ${t('lab.waves.wavelength')}: ${ltr(`${wavelength(k).toFixed(2)} m`)}` +
      ` · ${kind}`;
  }

  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop));

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.waves.a1'),
        min: 0,
        max: 1,
        step: 0.05,
        value: controls.a1,
        onInput: (value) => {
          controls.a1 = value;
          draw();
        }
      }),
      slider({
        label: t('lab.waves.a2'),
        min: 0,
        max: 1,
        step: 0.05,
        value: controls.a2,
        onInput: (value) => {
          controls.a2 = value;
          draw();
        }
      }),
      slider({
        label: t('lab.waves.phase'),
        min: 0,
        max: 2,
        step: 0.05,
        value: controls.phase / Math.PI,
        format: (raw) => `${Number(raw).toFixed(2)}π`,
        onInput: (value) => {
          controls.phase = value * Math.PI;
          draw();
        }
      }),
      slider({
        label: t('lab.waves.lambda'),
        min: 0.5,
        max: 5,
        step: 0.1,
        value: controls.lambda,
        unit: 'm',
        onInput: (value) => {
          controls.lambda = value;
          draw();
        }
      })
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.waves.assumptions'))
  );

  draw();
  return card;
}
