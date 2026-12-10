import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel } from '../kit.js';
import { absolutePressure, gaugePressure, ATMOSPHERE } from '../sims/hydrostatic/model.js';

export function hydrostaticPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.hydrostatic.title') });
  const c = { density: 1000, depth: 10 };

  function draw() {
    const W = canvas.width, H = canvas.height;
    const top = 40, bottom = H - 30, maxDepth = 100;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,217,255,0.14)';
    ctx.fillRect(W * 0.1, top, W * 0.5, bottom - top);
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W * 0.1, top); ctx.lineTo(W * 0.6, top); ctx.stroke();
    const y = top + (c.depth / maxDepth) * (bottom - top);
    ctx.strokeStyle = '#f5c542';
    ctx.beginPath(); ctx.moveTo(W * 0.1, y); ctx.lineTo(W * 0.6, y); ctx.stroke();
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.arc(W * 0.35, y, 7, 0, Math.PI * 2); ctx.fill();
    const abs = absolutePressure({ density: c.density, depth: c.depth });
    const gauge = gaugePressure({ density: c.density, depth: c.depth });
    const barW = (abs / (ATMOSPHERE * 12)) * (W * 0.25);
    ctx.fillStyle = 'rgba(239,92,168,0.6)';
    ctx.fillRect(W * 0.68, y - 9, barW, 18);
    ctx.fillStyle = '#f5f7ff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${(abs / ATMOSPHERE).toFixed(2)} atm`, W * 0.68, y - 14);
    canvas.setAttribute('aria-label', `${t('lab.hydrostatic.title')}: ${c.depth} m gives ${(abs / 1000).toFixed(1)} kPa`);
    readout.textContent = `${t('lab.hydrostatic.absolute')}: ${ltr(`${(abs / 1000).toFixed(1)} kPa`)} · ${t('lab.hydrostatic.gauge')}: ${ltr(`${(gauge / 1000).toFixed(1)} kPa`)} · ${ltr(`${(abs / ATMOSPHERE).toFixed(2)} atm`)}`;
  }
  card.append(canvas, controlsRow([
    slider({ label: t('lab.hydrostatic.density'), min: 700, max: 1400, step: 10, value: c.density, unit: 'kg/m³', onInput: (v) => { c.density = v; draw(); } }),
    slider({ label: t('lab.hydrostatic.depth'), min: 0, max: 100, step: 1, value: c.depth, unit: 'm', onInput: (v) => { c.depth = v; draw(); } })
  ]), readout, el('p', 'sim__note', t('lab.hydrostatic.assumptions')));
  draw();
  return card;
}
