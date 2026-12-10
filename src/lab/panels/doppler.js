/**
 * Doppler effect — a source moving through still air.
 *
 * The drawing is a slowed-down schematic of the real geometry: wavefronts are
 * emitted once per source period, each circle growing at the speed of sound
 * from the point where the source was when it emitted. Ahead of the source the
 * circles bunch up, behind it they spread out. The numbers in the readout come
 * from sims/doppler/model.js, not from the pixels.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { bothSides, machNumber, wavelengthAhead, wavelengthBehind, SOUND_SPEED } from '../sims/doppler/model.js';

const LAMBDA_PX = 26; // wavelength at rest, in pixels
const SCREEN_PERIOD = 0.08; // seconds of screen time per emitted wavefront
const WAVE_SPEED_PX = LAMBDA_PX / SCREEN_PERIOD;

export function dopplerPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.doppler.title') });
  const controls = { sourceFrequency: 440, sourceSpeed: 0 };
  let time = 0;
  let sourceX = 120;
  let lastEmit = 0;
  let fronts = [];

  const loop = createLoop(
    (dt) => {
      time += dt;
      const ratio = controls.sourceSpeed / SOUND_SPEED;
      sourceX += WAVE_SPEED_PX * ratio * dt;
      if (sourceX > canvas.width - 70) {
        sourceX = 70;
        fronts = [];
      }
      if (time - lastEmit >= SCREEN_PERIOD) {
        lastEmit = time;
        fronts.push({ t0: time, x0: sourceX });
      }
      fronts = fronts.filter((front) => (time - front.t0) * WAVE_SPEED_PX < canvas.height * 0.95);
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const midY = H / 2;

    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(0,217,255,0.5)';
    ctx.lineWidth = 1.5;
    for (const front of fronts) {
      const radius = (time - front.t0) * WAVE_SPEED_PX;
      ctx.beginPath();
      ctx.arc(front.x0, midY, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // the source
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.arc(sourceX, midY, 8, 0, Math.PI * 2);
    ctx.fill();

    // velocity arrow
    if (controls.sourceSpeed > 0) {
      ctx.strokeStyle = '#ef5ca8';
      ctx.fillStyle = '#ef5ca8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sourceX + 12, midY);
      ctx.lineTo(sourceX + 52, midY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sourceX + 62, midY);
      ctx.lineTo(sourceX + 48, midY - 7);
      ctx.lineTo(sourceX + 48, midY + 7);
      ctx.fill();
    }

    const sides = bothSides({ sourceFrequency: controls.sourceFrequency, sourceSpeed: controls.sourceSpeed });
    const mach = machNumber({ sourceSpeed: controls.sourceSpeed });
    const ahead = wavelengthAhead({ sourceFrequency: controls.sourceFrequency, sourceSpeed: controls.sourceSpeed });
    const behind = wavelengthBehind({ sourceFrequency: controls.sourceFrequency, sourceSpeed: controls.sourceSpeed });

    canvas.setAttribute(
      'aria-label',
      `${t('lab.doppler.title')}: ${controls.sourceFrequency} Hz source at ${controls.sourceSpeed} m/s, ahead ${sides.approaching.toFixed(1)} Hz, behind ${sides.receding.toFixed(1)} Hz`
    );
    readout.textContent =
      `${t('lab.doppler.ahead')}: ${ltr(`${sides.approaching.toFixed(1)} Hz`)}` +
      ` · ${t('lab.doppler.behind')}: ${ltr(`${sides.receding.toFixed(1)} Hz`)}` +
      ` · ${t('lab.doppler.mach')}: ${ltr(mach.toFixed(2))}` +
      ` · λ ${t('lab.doppler.ahead')}: ${ltr(`${ahead.toFixed(2)} m`)}` +
      ` · λ ${t('lab.doppler.behind')}: ${ltr(`${behind.toFixed(2)} m`)}`;
  }

  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop));

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.doppler.frequency'),
        min: 200,
        max: 800,
        step: 10,
        value: controls.sourceFrequency,
        unit: 'Hz',
        onInput: (value) => {
          controls.sourceFrequency = value;
          draw();
        }
      }),
      slider({
        label: t('lab.doppler.sourceSpeed'),
        min: 0,
        max: 300,
        step: 5,
        value: controls.sourceSpeed,
        unit: 'm/s',
        onInput: (value) => {
          controls.sourceSpeed = value;
          draw();
        }
      })
    ]),
    buttons,
    readout,
    el('p', 'sim__note', t('lab.doppler.assumptions'))
  );

  draw();
  return card;
}
