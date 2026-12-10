import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel } from '../kit.js';
import { finalTemperature, heatTransferred, SPECIFIC_HEAT } from '../sims/calorimetry/model.js';

/** Hot metal block dropped into cooler water: the two end at one temperature. */
export function calorimetryPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.calorimetry.title') });
  const c = { metalMass: 0.2, metalTemp: 90, waterMass: 0.5, waterTemp: 20 };

  function draw() {
    const W = canvas.width, H = canvas.height;
    const p = { m1: c.metalMass, c1: SPECIFIC_HEAT.copper, t1: c.metalTemp, m2: c.waterMass, c2: SPECIFIC_HEAT.water, t2: c.waterTemp };
    const tf = finalTemperature(p);
    const q = heatTransferred(p);
    ctx.clearRect(0, 0, W, H);
    const bar = (x, temp, label, color) => {
      const h = (temp / 100) * (H - 90);
      ctx.fillStyle = color;
      ctx.fillRect(x, H - 40 - h, 90, h);
      ctx.strokeStyle = 'rgba(245,247,255,0.4)';
      ctx.strokeRect(x, 50, 90, H - 90);
      ctx.fillStyle = '#f5f7ff';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(`${temp.toFixed(1)} °C`, x + 12, H - 40 - h - 8);
      ctx.fillText(label, x + 12, H - 16);
    };
    bar(W * 0.1, c.metalTemp, 'Cu', 'rgba(245,197,66,0.55)');
    bar(W * 0.37, c.waterTemp, 'H2O', 'rgba(0,217,255,0.45)');
    bar(W * 0.7, tf, 'final', 'rgba(239,92,168,0.55)');
    canvas.setAttribute('aria-label', `${t('lab.calorimetry.title')}: final ${tf.toFixed(1)} C`);
    readout.textContent = `${t('lab.calorimetry.final')}: ${ltr(`${tf.toFixed(1)} °C`)} · ${t('lab.calorimetry.heat')}: ${ltr(`${(q / 1000).toFixed(2)} kJ`)}`;
  }
  const s = (key, label, min, max, step, unit) => slider({ label: t(`lab.calorimetry.${label}`), min, max, step, value: c[key], unit, onInput: (v) => { c[key] = v; draw(); } });
  card.append(canvas, controlsRow([s('metalMass', 'metalMass', 0.05, 1, 0.05, 'kg'), s('metalTemp', 'metalTemp', 30, 100, 1, '°C'), s('waterMass', 'waterMass', 0.1, 2, 0.1, 'kg'), s('waterTemp', 'waterTemp', 0, 40, 1, '°C')]), readout, el('p', 'sim__note', t('lab.calorimetry.assumptions')));
  draw();
  return card;
}
