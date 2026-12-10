/**
 * Calorimetry — a hot metal block dropped into cooler water.
 *
 * The two reach one temperature because the heat the metal gives up is the heat
 * the water takes in. Press play to drop the block in and watch the two
 * thermometers meet.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { finalTemperature, heatTransferred, SPECIFIC_HEAT } from '../sims/calorimetry/model.js';

export function calorimetryPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.calorimetry.title'), width: 640, height: 380 });
  const c = { metalMass: 0.2, metalTemp: 90, waterMass: 0.5, waterTemp: 20 };
  let progress = 0; // 0 = before the block goes in, 1 = mixed

  const params = () => ({
    m1: c.metalMass, c1: SPECIFIC_HEAT.copper, t1: c.metalTemp,
    m2: c.waterMass, c2: SPECIFIC_HEAT.water, t2: c.waterTemp
  });

  const loop = createLoop(
    (dt) => { progress = Math.min(1, progress + dt * 0.35); },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const p = params();
    const tf = finalTemperature(p);
    const q = heatTransferred(p);
    const metalNow = c.metalTemp + (tf - c.metalTemp) * progress;
    const waterNow = c.waterTemp + (tf - c.waterTemp) * progress;

    ctx.clearRect(0, 0, W, H);

    // the beaker
    const bx = 70;
    const bw = 220;
    const bTop = 120;
    const bBottom = H - 56;
    ctx.strokeStyle = 'rgba(245,247,255,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx, bTop);
    ctx.lineTo(bx, bBottom);
    ctx.lineTo(bx + bw, bBottom);
    ctx.lineTo(bx + bw, bTop);
    ctx.stroke();

    // the water, slightly deeper as the block goes under
    const waterTop = bTop + 34;
    const water = ctx.createLinearGradient(0, waterTop, 0, bBottom);
    water.addColorStop(0, 'rgba(0,217,255,0.18)');
    water.addColorStop(1, 'rgba(0,217,255,0.36)');
    ctx.fillStyle = water;
    ctx.fillRect(bx + 2, waterTop, bw - 4, bBottom - waterTop);
    ctx.strokeStyle = 'rgba(0,217,255,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(bx + 2, waterTop); ctx.lineTo(bx + bw - 2, waterTop); ctx.stroke();

    // the block, dropping in over the first third of the run
    const drop = Math.min(1, progress / 0.33);
    const blockY = (bTop - 56) + drop * (waterTop + 26 - (bTop - 56));
    const blockSize = 34 + Math.min(16, c.metalMass * 40);
    ctx.fillStyle = 'rgba(245,197,66,0.85)';
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2;
    const blockX = bx + bw / 2 - blockSize / 2;
    if (ctx.roundRect) {
      ctx.beginPath(); ctx.roundRect(blockX, blockY, blockSize, blockSize, 6); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillRect(blockX, blockY, blockSize, blockSize);
      ctx.strokeRect(blockX, blockY, blockSize, blockSize);
    }
    ctx.fillStyle = 'rgba(15,26,51,0.9)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Cu', blockX + blockSize / 2, blockY + blockSize / 2 + 4);
    ctx.textAlign = 'left';

    // two thermometers that meet at the final temperature
    const tube = (x, temp, label, color, from) => {
      const tTop = 54;
      const tBottom = H - 70;
      const span = 100; // scale runs 0 to 100 °C
      const yOf = (v) => tBottom - (Math.max(0, Math.min(span, v)) / span) * (tBottom - tTop);
      ctx.strokeStyle = 'rgba(245,247,255,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x - 12, tTop); ctx.lineTo(x - 12, tBottom + 12);
      ctx.arc(x, tBottom + 12, 12, Math.PI, 0, true); ctx.lineTo(x + 12, tTop); ctx.stroke();
      const h = tBottom - yOf(temp);
      ctx.fillStyle = color;
      ctx.fillRect(x - 7, yOf(temp), 14, h + 12);
      ctx.beginPath(); ctx.arc(x, tBottom + 12, 9, 0, Math.PI * 2); ctx.fill();
      // the starting temperature, kept as a faint tick
      ctx.strokeStyle = 'rgba(245,247,255,0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(x - 18, yOf(from)); ctx.lineTo(x + 18, yOf(from)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f5f7ff';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${temp.toFixed(1)} °C`, x, tTop - 10);
      ctx.fillStyle = color;
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(label, x, H - 30);
      ctx.textAlign = 'left';
    };
    tube(400, metalNow, 'Cu', 'rgba(245,197,66,0.9)', c.metalTemp);
    tube(510, waterNow, 'H2O', 'rgba(0,217,255,0.9)', c.waterTemp);

    // the final temperature, drawn across both
    const tfY = (H - 70) - (Math.max(0, Math.min(100, tf)) / 100) * (H - 70 - 54);
    ctx.strokeStyle = 'rgba(239,92,168,0.6)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(380, tfY); ctx.lineTo(540, tfY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ef5ca8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${t('lab.calorimetry.final')} ${tf.toFixed(1)} °C`, 372, tfY - 7);
    ctx.textAlign = 'left';

    canvas.setAttribute('aria-label', `${t('lab.calorimetry.title')}: final ${tf.toFixed(1)} C`);
    readout.textContent =
      `${t('lab.calorimetry.final')}: ${ltr(`${tf.toFixed(1)} °C`)}` +
      ` · ${t('lab.calorimetry.heat')}: ${ltr(`${(q / 1000).toFixed(2)} kJ`)}` +
      ` · ${t('lab.calorimetry.metalTemp')}: ${ltr(`${metalNow.toFixed(1)} °C`)}` +
      ` · ${t('lab.calorimetry.waterTemp')}: ${ltr(`${waterNow.toFixed(1)} °C`)}`;
  }

  const reset = () => { progress = 0; draw(); };
  const buttons = el('div', 'sim__buttons');
  const again = el('button', 'btn btn--ghost', t('lab.reset'));
  again.type = 'button';
  again.addEventListener('click', reset);
  buttons.append(playPause(loop), again);

  const s = (key, label, min, max, step, unit) =>
    slider({ label: t(`lab.calorimetry.${label}`), min, max, step, value: c[key], unit, onInput: (v) => { c[key] = v; reset(); } });

  card.append(
    canvas,
    buttons,
    controlsRow([
      s('metalMass', 'metalMass', 0.05, 1, 0.05, 'kg'),
      s('metalTemp', 'metalTemp', 30, 100, 1, '°C'),
      s('waterMass', 'waterMass', 0.1, 2, 0.1, 'kg'),
      s('waterTemp', 'waterTemp', 0, 40, 1, '°C')
    ]),
    readout,
    el('p', 'sim__note', t('lab.calorimetry.assumptions'))
  );

  draw();
  return card;
}
