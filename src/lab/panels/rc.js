/**
 * RC charging — the voltage curve and a marker that runs along it.
 *
 * Time is shown in units of the time constant, so the shape stays readable
 * whatever R and C are set to. The 63% line marks one τ, the point every
 * textbook circles.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { charging, timeConstant } from '../sims/rc/model.js';

export function rcPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.rc.title'), width: 640, height: 360 });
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
    const padL = 64;
    const padR = 26;
    const padT = 30;
    const padB = 56;
    const { emf, resistance, capacitance } = params();
    const tau = timeConstant({ resistance, capacitance });
    const window = 5 * tau;
    const xOf = (seconds) => padL + (seconds / window) * (W - padL - padR);
    const yOf = (volts) => H - padB - (volts / emf) * (H - padT - padB);

    ctx.clearRect(0, 0, W, H);

    // grid
    ctx.strokeStyle = 'rgba(245,247,255,0.06)';
    ctx.lineWidth = 1;
    for (let k = 1; k <= 5; k += 1) {
      const x = xOf(k * tau);
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke();
    }

    // axes
    ctx.strokeStyle = 'rgba(245,247,255,0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(padL, padT - 8);
    ctx.lineTo(padL, H - padB);
    ctx.lineTo(W - padR, H - padB);
    ctx.stroke();

    ctx.fillStyle = 'rgba(245,247,255,0.55)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('0', padL - 8, H - padB + 4);
    ctx.fillText(`${emf} V`, padL - 8, padT + 4);
    ctx.textAlign = 'center';
    for (let k = 0; k <= 5; k += 1) {
      ctx.fillText(k === 0 ? '0' : k === 1 ? 'τ' : `${k}τ`, xOf(k * tau), H - padB + 20);
    }
    ctx.textAlign = 'left';

    // the source voltage as a dashed ceiling
    ctx.strokeStyle = 'rgba(245,197,66,0.55)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(padL, yOf(emf)); ctx.lineTo(W - padR, yOf(emf)); ctx.stroke();
    ctx.setLineDash([]);

    // the area under the curve
    const area = ctx.createLinearGradient(0, padT, 0, H - padB);
    area.addColorStop(0, 'rgba(0,217,255,0.22)');
    area.addColorStop(1, 'rgba(0,217,255,0.02)');
    ctx.fillStyle = area;
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(0));
    for (let i = 0; i <= 240; i += 1) {
      const seconds = (i / 240) * window;
      ctx.lineTo(xOf(seconds), yOf(charging({ emf, resistance, capacitance, time: seconds }).vc));
    }
    ctx.lineTo(xOf(window), yOf(0));
    ctx.closePath();
    ctx.fill();

    // the charging curve
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 240; i += 1) {
      const seconds = (i / 240) * window;
      const y = yOf(charging({ emf, resistance, capacitance, time: seconds }).vc);
      if (i === 0) ctx.moveTo(xOf(seconds), y); else ctx.lineTo(xOf(seconds), y);
    }
    ctx.stroke();

    // the 63% point at one time constant
    const atTau = yOf(0.632 * emf);
    ctx.strokeStyle = 'rgba(239,92,168,0.5)';
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(padL, atTau); ctx.lineTo(xOf(tau), atTau);
    ctx.moveTo(xOf(tau), atTau); ctx.lineTo(xOf(tau), H - padB);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ef5ca8';
    ctx.beginPath(); ctx.arc(xOf(tau), atTau, 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('63%', xOf(tau) + 8, atTau - 8);

    // the marker
    const now = charging({ emf, resistance, capacitance, time: elapsed });
    const mx = xOf(elapsed);
    const my = yOf(now.vc);
    ctx.strokeStyle = 'rgba(245,247,255,0.35)';
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, H - padB); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(padL, my); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.fill();

    canvas.setAttribute(
      'aria-label',
      `${t('lab.rc.title')}: τ = ${tau.toFixed(3)} s, Vc = ${now.vc.toFixed(2)} V, I = ${(now.current * 1000).toFixed(2)} mA`
    );
    readout.textContent =
      `${t('lab.rc.tau')}: ${ltr(`${tau.toFixed(3)} s`)}` +
      ` · ${t('lab.rc.voltage')}: ${ltr(`${now.vc.toFixed(2)} V`)}` +
      ` · ${t('lab.rc.current')}: ${ltr(`${(now.current * 1000).toFixed(2)} mA`)}` +
      ` · ${t('lab.rc.charge')}: ${ltr(`${(now.fraction * 100).toFixed(0)}%`)}`;
  }

  const reset = () => { elapsed = 0; draw(); };
  const buttons = el('div', 'sim__buttons');
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  buttons.append(playPause(loop), again);

  card.append(
    canvas,
    buttons,
    controlsRow([
      slider({ label: t('lab.rc.emf'), min: 3, max: 24, step: 1, value: controls.emf, unit: 'V', onInput: (v) => { controls.emf = v; reset(); } }),
      slider({ label: t('lab.rc.resistance'), min: 1, max: 50, step: 1, value: controls.resistanceK, unit: 'kΩ', onInput: (v) => { controls.resistanceK = v; reset(); } }),
      slider({ label: t('lab.rc.capacitance'), min: 10, max: 500, step: 10, value: controls.capacitanceU, unit: 'µF', onInput: (v) => { controls.capacitanceU = v; reset(); } })
    ]),
    readout,
    el('p', 'sim__note', t('lab.rc.assumptions'))
  );

  draw();
  return card;
}
