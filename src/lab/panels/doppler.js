/**
 * Doppler effect — a source moving through still air.
 *
 * The drawing is a slowed-down schematic of the real geometry: wavefronts are
 * emitted once per source period, each circle growing at the speed of sound
 * from the point where the source was when it emitted. Ahead of the source the
 * circles bunch up, behind it they spread out, and the bracket on each side
 * measures that wavelength. The numbers in the readout come from
 * sims/doppler/model.js, not from the pixels.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { bothSides, machNumber, wavelengthAhead, wavelengthBehind, SOUND_SPEED } from '../sims/doppler/model.js';

const LAMBDA_PX = 26; // wavelength at rest, in pixels
const SCREEN_PERIOD = 0.08; // seconds of screen time per emitted wavefront
const WAVE_SPEED_PX = LAMBDA_PX / SCREEN_PERIOD;

export function dopplerPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.doppler.title'), width: 640, height: 380 });
  const controls = { sourceFrequency: 440, sourceSpeed: 0 };
  let time = 0;
  let sourceX = 110;
  let lastEmit = 0;
  let fronts = [];

  const loop = createLoop(
    (dt) => {
      time += dt;
      const ratio = controls.sourceSpeed / SOUND_SPEED;
      sourceX += WAVE_SPEED_PX * ratio * dt;
      if (sourceX > canvas.width - 60) {
        sourceX = 110;
        fronts = [];
      }
      if (time - lastEmit >= SCREEN_PERIOD) {
        lastEmit = time;
        fronts.push({ t0: time, x0: sourceX });
      }
      fronts = fronts.filter((front) => (time - front.t0) * WAVE_SPEED_PX < canvas.height * 0.92);
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const midY = H / 2;

    ctx.clearRect(0, 0, W, H);

    // ground line
    ctx.strokeStyle = 'rgba(245,247,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(W, midY); ctx.stroke();

    // wavefronts, older ones dimmer
    const newest = fronts.length ? fronts[fronts.length - 1].t0 : 0;
    for (const front of fronts) {
      const radius = (time - front.t0) * WAVE_SPEED_PX;
      const age = (time - front.t0) / Math.max(0.001, time - newest + 0.001);
      const fade = Math.max(0.08, 0.55 - (radius / (H * 0.92)) * 0.4);
      ctx.strokeStyle = `rgba(0,217,255,${fade.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(front.x0, midY, radius, 0, Math.PI * 2); ctx.stroke();
      void age;
    }

    // wavelength brackets between the two newest fronts, on each side
    if (fronts.length >= 2 && controls.sourceSpeed > 0) {
      const a = fronts[fronts.length - 1];
      const b = fronts[fronts.length - 2];
      const ra = (time - a.t0) * WAVE_SPEED_PX;
      const rb = (time - b.t0) * WAVE_SPEED_PX;
      const bracket = (p, q, labelY) => {
        if (p < 10 || p > W - 10 || q < 10 || q > W - 10) return;
        ctx.strokeStyle = 'rgba(245,247,255,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p, labelY - 5); ctx.lineTo(p, labelY + 5);
        ctx.moveTo(q, labelY - 5); ctx.lineTo(q, labelY + 5);
        ctx.moveTo(p, labelY); ctx.lineTo(q, labelY);
        ctx.stroke();
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        // dark halo, so the mark stays readable over the circles
        ctx.strokeStyle = 'rgba(10,18,36,0.9)';
        ctx.lineWidth = 3;
        ctx.strokeText('λ', (p + q) / 2, labelY - 9);
        ctx.fillStyle = 'rgba(245,247,255,0.85)';
        ctx.fillText('λ', (p + q) / 2, labelY - 9);
        ctx.textAlign = 'left';
      };
      bracket(a.x0 + ra, b.x0 + rb, midY + 56);
      bracket(a.x0 - ra, b.x0 - rb, midY + 56);
    }

    // the source, with a glow
    const glow = ctx.createRadialGradient(sourceX, midY, 2, sourceX, midY, 22);
    glow.addColorStop(0, 'rgba(245,197,66,1)');
    glow.addColorStop(1, 'rgba(245,197,66,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sourceX, midY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.arc(sourceX, midY, 8, 0, Math.PI * 2); ctx.fill();

    // velocity arrow
    if (controls.sourceSpeed > 0) {
      ctx.strokeStyle = '#ef5ca8';
      ctx.fillStyle = '#ef5ca8';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(sourceX + 14, midY); ctx.lineTo(sourceX + 54, midY); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sourceX + 64, midY);
      ctx.lineTo(sourceX + 50, midY - 7);
      ctx.lineTo(sourceX + 50, midY + 7);
      ctx.fill();
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`${controls.sourceSpeed} m/s`, sourceX + 16, midY - 12);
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
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', () => {
    sourceX = 110;
    fronts = [];
    draw();
  });
  buttons.append(playPause(loop), again);

  card.append(
    canvas,
    buttons,
    controlsRow([
      slider({
        label: t('lab.doppler.frequency'), min: 200, max: 800, step: 10, value: controls.sourceFrequency, unit: 'Hz',
        onInput: (value) => { controls.sourceFrequency = value; draw(); }
      }),
      slider({
        label: t('lab.doppler.sourceSpeed'), min: 0, max: 300, step: 5, value: controls.sourceSpeed, unit: 'm/s',
        onInput: (value) => { controls.sourceSpeed = value; draw(); }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.doppler.assumptions'))
  );

  draw();
  return card;
}
