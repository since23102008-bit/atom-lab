/**
 * DC circuit — two resistors in series or in parallel.
 *
 * Numbers come from sims/circuit/model.js. The drawing is a plain loop: source
 * on the left, resistors on top for a series loop, or split into two branches on
 * the right for a parallel loop.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, chooser, controlsRow, canvasPanel } from '../kit.js';
import { circuit } from '../sims/circuit/model.js';

function resistorBox(ctx, x, y, width, height, label, value) {
  ctx.fillStyle = 'rgba(15,26,51,0.9)';
  ctx.strokeStyle = '#00d9ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5f7ff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(label, x + width / 2 - 8, y + height / 2 + 5);
  ctx.fillStyle = 'rgba(245,247,255,0.7)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(value, x + width / 2 - 18, y + height + 18);
}

export function circuitPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.circuit.title') });
  const controls = { emf: 12, r1: 6, r2: 3, mode: 'series' };
  let result = circuit(controls);

  const recompute = () => {
    result = circuit(controls);
    draw();
  };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const left = 70;
    const right = W - 70;
    const top = 60;
    const bottom = H - 70;

    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(245,247,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.stroke();

    // source on the left edge
    const midY = (top + bottom) / 2;
    ctx.clearRect(left - 4, midY - 22, 8, 44);
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(left, midY - 18);
    ctx.lineTo(left, midY + 18);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left - 12, midY - 8);
    ctx.lineTo(left + 12, midY - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(left - 7, midY + 8);
    ctx.lineTo(left + 7, midY + 8);
    ctx.stroke();
    ctx.fillStyle = '#f5f7ff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${controls.emf} V`, left - 60, midY - 12);

    if (controls.mode === 'series') {
      const boxW = 74;
      const boxH = 34;
      resistorBox(ctx, left + 90, top - boxH / 2, boxW, boxH, 'R1', `${controls.r1} Ω`);
      resistorBox(ctx, right - 170, top - boxH / 2, boxW, boxH, 'R2', `${controls.r2} Ω`);
    } else {
      // parallel: two vertical branches between the top and bottom wires
      const boxW = 34;
      const boxH = 64;
      const branchA = left + (right - left) * 0.42;
      const branchB = left + (right - left) * 0.72;
      const mid = (top + bottom) / 2;

      ctx.strokeStyle = 'rgba(245,247,255,0.55)';
      ctx.lineWidth = 2;
      for (const x of [branchA, branchB]) {
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();
      }

      const verticalResistor = (x, label, value) => {
        ctx.fillStyle = 'rgba(15,26,51,0.95)';
        ctx.strokeStyle = '#00d9ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(x - boxW / 2, mid - boxH / 2, boxW, boxH);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f5f7ff';
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(label, x - 9, mid + 5);
        ctx.fillStyle = 'rgba(245,247,255,0.75)';
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(value, x + boxW / 2 + 8, mid + 5);
      };
      verticalResistor(branchA, 'R1', `${controls.r1} Ω`);
      verticalResistor(branchB, 'R2', `${controls.r2} Ω`);
    }

    // current arrow on the top wire
    const arrowX = (left + right) / 2;
    ctx.strokeStyle = '#ef5ca8';
    ctx.fillStyle = '#ef5ca8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(arrowX - 16, top - 22);
    ctx.lineTo(arrowX + 12, top - 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowX + 20, top - 22);
    ctx.lineTo(arrowX + 8, top - 28);
    ctx.lineTo(arrowX + 8, top - 16);
    ctx.fill();

    const current = result.current;
    canvas.setAttribute(
      'aria-label',
      `${t('lab.circuit.title')}: ${controls.emf} V, ${controls.mode === 'series' ? t('lab.circuit.series') : t('lab.circuit.parallel')}, I = ${current.toFixed(2)} A`
    );
    readout.textContent =
      `${t('lab.circuit.equivalent')}: ${ltr(`${result.equivalent.toFixed(2)} Ω`)}` +
      ` · ${t('lab.circuit.current')}: ${ltr(`${current.toFixed(2)} A`)}` +
      ` · ${t('lab.circuit.drop1')}: ${ltr(`${result.v1.toFixed(2)} V`)}` +
      ` · ${t('lab.circuit.drop2')}: ${ltr(`${result.v2.toFixed(2)} V`)}` +
      ` · ${t('lab.circuit.branch1')}: ${ltr(`${result.i1.toFixed(2)} A`)}` +
      ` · ${t('lab.circuit.branch2')}: ${ltr(`${result.i2.toFixed(2)} A`)}` +
      ` · ${t('lab.circuit.power')}: ${ltr(`${result.power.toFixed(1)} W`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.circuit.voltage'),
        min: 1,
        max: 24,
        step: 1,
        value: controls.emf,
        unit: 'V',
        onInput: (value) => {
          controls.emf = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.circuit.r1'),
        min: 1,
        max: 20,
        step: 1,
        value: controls.r1,
        unit: 'Ω',
        onInput: (value) => {
          controls.r1 = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.circuit.r2'),
        min: 1,
        max: 20,
        step: 1,
        value: controls.r2,
        unit: 'Ω',
        onInput: (value) => {
          controls.r2 = value;
          recompute();
        }
      }),
      chooser({
        label: t('lab.circuit.mode'),
        options: [
          { value: 'series', label: t('lab.circuit.series') },
          { value: 'parallel', label: t('lab.circuit.parallel') }
        ],
        value: controls.mode,
        onChange: (value) => {
          controls.mode = value;
          recompute();
        }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.circuit.assumptions'))
  );

  recompute();
  return card;
}
