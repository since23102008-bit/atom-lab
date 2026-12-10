/**
 * Hydrostatic pressure — the pressure at a depth in a liquid.
 *
 * The tank shows where the probe is, the ruler gives the depth, and the graph
 * on the right plots pressure against depth as a straight line, because it is
 * one: P = P₀ + ρ g h.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel } from '../kit.js';
import { absolutePressure, gaugePressure, ATMOSPHERE, G } from '../sims/hydrostatic/model.js';

const MAX_DEPTH = 100; // metres, the bottom of the tank

export function hydrostaticPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.hydrostatic.title'), width: 640, height: 380 });
  const c = { density: 1000, depth: 10 };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const tankX = 96;
    const tankW = 250;
    const top = 54;
    const bottom = H - 46;
    const yOf = (depth) => top + (depth / MAX_DEPTH) * (bottom - top);

    ctx.clearRect(0, 0, W, H);

    // the water, darker the deeper it goes
    const water = ctx.createLinearGradient(0, top, 0, bottom);
    water.addColorStop(0, 'rgba(0,217,255,0.1)');
    water.addColorStop(1, 'rgba(0,120,190,0.42)');
    ctx.fillStyle = water;
    ctx.fillRect(tankX, top, tankW, bottom - top);

    // the tank walls and the surface
    ctx.strokeStyle = 'rgba(245,247,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tankX - 6, top - 12);
    ctx.lineTo(tankX - 6, bottom + 6);
    ctx.lineTo(tankX + tankW + 6, bottom + 6);
    ctx.lineTo(tankX + tankW + 6, top - 12);
    ctx.stroke();
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(tankX, top); ctx.lineTo(tankX + tankW, top); ctx.stroke();

    // depth ruler
    ctx.font = '12px system-ui, sans-serif';
    for (let d = 0; d <= MAX_DEPTH; d += 20) {
      const y = yOf(d);
      ctx.strokeStyle = 'rgba(245,247,255,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tankX - 20, y); ctx.lineTo(tankX - 6, y); ctx.stroke();
      ctx.fillStyle = 'rgba(245,247,255,0.5)';
      ctx.textAlign = 'right';
      ctx.fillText(`${d} m`, tankX - 24, y + 4);
    }
    ctx.textAlign = 'left';

    // the probe: a small plate with pressure pushing on it from every side
    const probeY = yOf(c.depth);
    const probeX = tankX + tankW * 0.55;
    ctx.fillStyle = 'rgba(245,197,66,0.9)';
    ctx.beginPath(); ctx.arc(probeX, probeY, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(239,92,168,0.9)';
    ctx.lineWidth = 2;
    const arrowLen = 16 + (gaugePressure({ density: c.density, depth: c.depth }) / 1e6) * 26;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.beginPath();
      ctx.moveTo(probeX + dx * 12, probeY + dy * 12);
      ctx.lineTo(probeX + dx * arrowLen, probeY + dy * arrowLen);
      ctx.stroke();
      const ang = Math.atan2(dy, dx);
      ctx.fillStyle = 'rgba(239,92,168,0.9)';
      ctx.beginPath();
      ctx.moveTo(probeX + dx * (arrowLen + 6), probeY + dy * (arrowLen + 6));
      ctx.lineTo(probeX + dx * arrowLen + 5 * Math.cos(ang + 2.4), probeY + dy * arrowLen + 5 * Math.sin(ang + 2.4));
      ctx.lineTo(probeX + dx * arrowLen + 5 * Math.cos(ang - 2.4), probeY + dy * arrowLen + 5 * Math.sin(ang - 2.4));
      ctx.fill();
    }

    // depth label next to the probe
    ctx.strokeStyle = 'rgba(245,197,66,0.6)';
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(tankX, probeY); ctx.lineTo(probeX - 12, probeY); ctx.stroke();
    ctx.setLineDash([]);

    // pressure against depth
    const gx = 424;
    const gw = 180;
    const gy = top;
    const gh = bottom - top;
    ctx.strokeStyle = 'rgba(245,247,255,0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();
    const maxP = absolutePressure({ density: c.density, depth: MAX_DEPTH });
    const pX = (depth) => gx + (depth / MAX_DEPTH) * gw;
    const pY = (p) => gy + gh - (p / maxP) * gh;
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pX(0), pY(absolutePressure({ density: c.density, depth: 0 })));
    ctx.lineTo(pX(MAX_DEPTH), pY(maxP));
    ctx.stroke();
    const abs = absolutePressure({ density: c.density, depth: c.depth });
    ctx.fillStyle = '#f5c542';
    ctx.beginPath(); ctx.arc(pX(c.depth), pY(abs), 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(245,197,66,0.45)';
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(pX(c.depth), pY(abs)); ctx.lineTo(gx, pY(abs)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(245,247,255,0.5)';
    ctx.font = '12px system-ui, sans-serif';
    const label = `${(abs / 1000).toFixed(0)} kPa`;
    const lw = ctx.measureText(label).width;
    const lx = Math.min(gx + gw - lw - 4, Math.max(gx + 4, pX(c.depth) + 10));
    const ly = pY(abs) < gy + 26 ? pY(abs) + 20 : pY(abs) - 12;
    ctx.fillStyle = 'rgba(9,15,30,0.82)';
    ctx.fillRect(lx - 4, ly - 11, lw + 8, 16);
    ctx.fillStyle = 'rgba(245,247,255,0.75)';
    ctx.fillText(label, lx, ly);
    ctx.fillText(`${(maxP / ATMOSPHERE).toFixed(0)} atm`, gx + gw - 44, gy + gh + 18);
    ctx.fillText('0', gx - 4, gy + gh + 18);
    void G;

    const gauge = gaugePressure({ density: c.density, depth: c.depth });
    canvas.setAttribute('aria-label', `${t('lab.hydrostatic.title')}: ${c.depth} m gives ${(abs / 1000).toFixed(1)} kPa`);
    readout.textContent =
      `${t('lab.hydrostatic.absolute')}: ${ltr(`${(abs / 1000).toFixed(1)} kPa`)}` +
      ` · ${t('lab.hydrostatic.gauge')}: ${ltr(`${(gauge / 1000).toFixed(1)} kPa`)}` +
      ` · ${ltr(`${(abs / ATMOSPHERE).toFixed(2)} atm`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({ label: t('lab.hydrostatic.density'), min: 700, max: 1400, step: 10, value: c.density, unit: 'kg/m³', onInput: (v) => { c.density = v; draw(); } }),
      slider({ label: t('lab.hydrostatic.depth'), min: 0, max: 100, step: 1, value: c.depth, unit: 'm', onInput: (v) => { c.depth = v; draw(); } })
    ]),
    readout,
    el('p', 'sim__note', t('lab.hydrostatic.assumptions'))
  );

  draw();
  return card;
}
