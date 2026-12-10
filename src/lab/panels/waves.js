/**
 * Wave superposition — two travelling waves and their sum, on separate lanes.
 *
 * Physics from sims/waves/model.js. Stacking the two waves and the sum in three
 * lanes makes the addition readable: in step the crests line up, in antiphase
 * they cancel and the sum lane goes flat. No sound is played.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { waveAt, resultantAmplitude, wavelength } from '../sims/waves/model.js';

const SPAN_METRES = 10; // how much x the canvas shows

export function wavesPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.waves.title'), width: 640, height: 400 });
  const controls = { a1: 1, a2: 1, phase: 0, lambda: 2 };
  let time = 0;
  const omega = 2 * Math.PI * 0.35; // one cycle every ~2.9 s of screen time

  const loop = createLoop(
    (dt) => { time += dt; },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const k = (2 * Math.PI) / controls.lambda;
    const points = 360;
    const padL = 56;
    const padR = 16;
    const laneTop = 22;
    const laneH = (H - laneTop - 34) / 3;
    const laneMid = (i) => laneTop + laneH * (i + 0.5);
    const amp = laneH * 0.34;

    ctx.clearRect(0, 0, W, H);

    // metre grid
    ctx.strokeStyle = 'rgba(245,247,255,0.06)';
    ctx.lineWidth = 1;
    for (let m = 0; m <= SPAN_METRES; m += 1) {
      const x = padL + ((W - padL - padR) * m) / SPAN_METRES;
      ctx.beginPath(); ctx.moveTo(x, laneTop); ctx.lineTo(x, H - 24); ctx.stroke();
    }

    const lane = (i, label, color) => {
      ctx.strokeStyle = 'rgba(245,247,255,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, laneMid(i)); ctx.lineTo(W - padR, laneMid(i)); ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(label, padL - 8, laneMid(i) + 4);
      ctx.textAlign = 'left';
    };

    const plot = (i, valueAt, color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let p = 0; p <= points; p += 1) {
        const xWorld = (p / points) * SPAN_METRES;
        const x = padL + ((W - padL - padR) * p) / points;
        const y = laneMid(i) - amp * valueAt(xWorld);
        if (p === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    lane(0, 'A1', 'rgba(239,92,168,0.9)');
    lane(1, 'A2', 'rgba(245,197,66,0.9)');
    lane(2, 'A1+A2', '#00d9ff');

    plot(0, (x) => waveAt({ amplitude: controls.a1, k, omega, x, t: time }), 'rgba(239,92,168,0.85)', 2);
    plot(1, (x) => waveAt({ amplitude: controls.a2, k, omega, phase: controls.phase, x, t: time }), 'rgba(245,197,66,0.85)', 2);
    plot(2, (x) =>
      waveAt({ amplitude: controls.a1, k, omega, x, t: time }) +
      waveAt({ amplitude: controls.a2, k, omega, phase: controls.phase, x, t: time }),
      '#00d9ff', 2.6);

    // distance scale along the bottom
    ctx.fillStyle = 'rgba(245,247,255,0.45)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let m = 0; m <= SPAN_METRES; m += 2) {
      const x = padL + ((W - padL - padR) * m) / SPAN_METRES;
      ctx.fillText(`${m} m`, x, H - 8);
    }
    ctx.textAlign = 'left';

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
        label: t('lab.waves.a1'), min: 0, max: 1, step: 0.05, value: controls.a1,
        onInput: (value) => { controls.a1 = value; draw(); }
      }),
      slider({
        label: t('lab.waves.a2'), min: 0, max: 1, step: 0.05, value: controls.a2,
        onInput: (value) => { controls.a2 = value; draw(); }
      }),
      slider({
        label: t('lab.waves.phase'), min: 0, max: 2, step: 0.05, value: controls.phase / Math.PI,
        format: (raw) => `${Number(raw).toFixed(2)}π`,
        onInput: (value) => { controls.phase = value * Math.PI; draw(); }
      }),
      slider({
        label: t('lab.waves.lambda'), min: 0.5, max: 5, step: 0.1, value: controls.lambda, unit: 'm',
        onInput: (value) => { controls.lambda = value; draw(); }
      })
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.waves.assumptions'))
  );

  draw();
  return card;
}
