/**
 * DC circuit — two resistors in series or in parallel.
 *
 * Numbers come from sims/circuit/model.js. The loop is drawn with real symbols
 * (battery plates, resistor boxes), arrows for the conventional current, and
 * dots that drift along the wires at a speed set by the current itself, so a
 * smaller current visibly crawls.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, chooser, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { circuit } from '../sims/circuit/model.js';

export function circuitPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.circuit.title'), width: 640, height: 360 });
  const controls = { emf: 12, r1: 6, r2: 3, mode: 'series' };
  let result = circuit(controls);
  let phase = 0;

  const recompute = () => {
    result = circuit(controls);
    draw();
  };

  const loop = createLoop(
    (dt) => {
      // dots crawl with the current: twice the current, twice the speed
      phase = (phase + dt * Math.min(1.6, 0.12 + result.current * 0.18)) % 1;
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const left = 86;
    const right = W - 70;
    const top = 84;
    const bottom = H - 78;
    const midY = (top + bottom) / 2;

    ctx.clearRect(0, 0, W, H);

    // faint grid
    ctx.strokeStyle = 'rgba(245,247,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = left % 40; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, H - 8); ctx.stroke(); }
    for (let y = top % 40; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke(); }

    // wires
    ctx.strokeStyle = 'rgba(245,247,255,0.6)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(left, midY);
    ctx.lineTo(left, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bottom);
    ctx.lineTo(left, bottom);
    ctx.lineTo(left, midY);
    ctx.stroke();

    // moving charge dots along a straight run
    const flow = (x0, y0, x1, y1, count, offset) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 8) return;
      for (let i = 0; i < count; i += 1) {
        const s = (phase + offset + i / count) % 1;
        const x = x0 + (x1 - x0) * s;
        const y = y0 + (y1 - y0) * s;
        ctx.fillStyle = 'rgba(239,92,168,0.85)';
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    };

    const resistor = (x, y, w, h, label, value) => {
      ctx.fillStyle = 'rgba(15,26,51,0.95)';
      ctx.strokeStyle = '#00d9ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5f7ff';
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + h / 2 + 5);
      ctx.fillStyle = 'rgba(245,247,255,0.75)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(value, x + w / 2, y + h + 20);
      ctx.textAlign = 'left';
    };

    if (controls.mode === 'series') {
      const boxW = 84;
      const boxH = 36;
      resistor(left + 100, top - boxH / 2, boxW, boxH, 'R1', `${controls.r1} Ω`);
      resistor(right - 190, top - boxH / 2, boxW, boxH, 'R2', `${controls.r2} Ω`);
      // voltage across each resistor, under the value
      ctx.fillStyle = 'rgba(245,197,66,0.9)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${result.v1.toFixed(1)} V`, left + 100 + boxW / 2, top + 62);
      ctx.fillText(`${result.v2.toFixed(1)} V`, right - 190 + boxW / 2, top + 62);
      ctx.textAlign = 'left';
      flow(left, top, right, top, 16, 0);
      flow(right, top, right, bottom, 6, 0.25);
      flow(right, bottom, left, bottom, 16, 0.5);
      flow(left, bottom, left, top, 6, 0.75);
    } else {
      const boxW = 40;
      const boxH = 76;
      const branchA = left + (right - left) * 0.34;
      const branchB = left + (right - left) * 0.68;
      ctx.strokeStyle = 'rgba(245,247,255,0.6)';
      ctx.lineWidth = 2.4;
      for (const x of [branchA, branchB]) {
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
      }
      const vertical = (x, label, value) => {
        ctx.fillStyle = 'rgba(15,26,51,0.95)';
        ctx.strokeStyle = '#00d9ff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.rect(x - boxW / 2, midY - boxH / 2, boxW, boxH); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f5f7ff';
        ctx.font = '14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, midY - 4);
        ctx.fillStyle = 'rgba(245,247,255,0.75)';
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(value, x, midY + 16);
        ctx.textAlign = 'left';
      };
      vertical(branchA, 'R1', `${controls.r1} Ω`);
      vertical(branchB, 'R2', `${controls.r2} Ω`);
      flow(left, top, branchA, top, 6, 0);
      flow(branchA, top, branchA, bottom, Math.max(3, Math.round(result.i1 * 4)), 0.1);
      flow(branchB, top, branchB, bottom, Math.max(3, Math.round(result.i2 * 4)), 0.3);
      flow(branchB, top, right, top, 4, 0.55);
      flow(right, top, right, bottom, 3, 0.6);
      flow(right, bottom, branchB, bottom, 4, 0.7);
      flow(branchB, bottom, left, bottom, 8, 0.8);
      flow(left, bottom, left, top, 4, 0.9);
      // the two branch currents
      ctx.fillStyle = 'rgba(239,92,168,0.95)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${result.i1.toFixed(2)} A`, branchA, bottom + 22);
      ctx.fillText(`${result.i2.toFixed(2)} A`, branchB, bottom + 22);
      ctx.textAlign = 'left';
    }

    // battery on the left wire: long plate is the positive terminal
    ctx.fillStyle = '#0f1a33';
    ctx.fillRect(left - 9, midY - 26, 18, 52);
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(left, midY - 26); ctx.lineTo(left, midY - 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(left, midY + 7); ctx.lineTo(left, midY + 26); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(left - 14, midY - 7); ctx.lineTo(left + 14, midY - 7); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(left - 8, midY + 7); ctx.lineTo(left + 8, midY + 7); ctx.stroke();
    ctx.fillStyle = '#f5f7ff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${controls.emf} V`, left - 22, midY - 16);
    ctx.textAlign = 'left';

    // conventional current direction on the top wire
    const arrowX = (left + right) / 2;
    ctx.strokeStyle = '#ef5ca8';
    ctx.fillStyle = '#ef5ca8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(arrowX - 18, top - 24); ctx.lineTo(arrowX + 12, top - 24); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowX + 22, top - 24);
    ctx.lineTo(arrowX + 8, top - 31);
    ctx.lineTo(arrowX + 8, top - 17);
    ctx.fill();
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${result.current.toFixed(2)} A`, arrowX + 30, top - 19);

    canvas.setAttribute(
      'aria-label',
      `${t('lab.circuit.title')}: ${controls.emf} V, ${controls.mode === 'series' ? t('lab.circuit.series') : t('lab.circuit.parallel')}, I = ${result.current.toFixed(2)} A`
    );
    readout.textContent =
      `${t('lab.circuit.equivalent')}: ${ltr(`${result.equivalent.toFixed(2)} Ω`)}` +
      ` · ${t('lab.circuit.current')}: ${ltr(`${result.current.toFixed(2)} A`)}` +
      ` · ${t('lab.circuit.drop1')}: ${ltr(`${result.v1.toFixed(2)} V`)}` +
      ` · ${t('lab.circuit.drop2')}: ${ltr(`${result.v2.toFixed(2)} V`)}` +
      (controls.mode === 'parallel'
        ? ` · ${t('lab.circuit.branch1')}: ${ltr(`${result.i1.toFixed(2)} A`)}` +
          ` · ${t('lab.circuit.branch2')}: ${ltr(`${result.i2.toFixed(2)} A`)}`
        : '') +
      ` · ${t('lab.circuit.power')}: ${ltr(`${result.power.toFixed(1)} W`)}`;
  }

  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop));

  card.append(
    canvas,
    buttons,
    controlsRow([
      slider({
        label: t('lab.circuit.voltage'), min: 1, max: 24, step: 1, value: controls.emf, unit: 'V',
        onInput: (value) => { controls.emf = value; recompute(); }
      }),
      slider({
        label: t('lab.circuit.r1'), min: 1, max: 20, step: 1, value: controls.r1, unit: 'Ω',
        onInput: (value) => { controls.r1 = value; recompute(); }
      }),
      slider({
        label: t('lab.circuit.r2'), min: 1, max: 20, step: 1, value: controls.r2, unit: 'Ω',
        onInput: (value) => { controls.r2 = value; recompute(); }
      }),
      chooser({
        label: t('lab.circuit.mode'),
        options: [
          { value: 'series', label: t('lab.circuit.series') },
          { value: 'parallel', label: t('lab.circuit.parallel') }
        ],
        value: controls.mode,
        onChange: (value) => { controls.mode = value; recompute(); }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.circuit.assumptions'))
  );

  recompute();
  return card;
}
