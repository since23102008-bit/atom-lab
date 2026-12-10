import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { period, displacement, velocity, totalEnergy } from '../sims/spring/model.js';

export function springPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.spring.title') });
  const c = { k: 20, m: 0.5, amplitude: 0.1 };
  let time = 0;
  const loop = createLoop((dt) => { time += dt; }, () => draw());

  function draw() {
    const W = canvas.width, H = canvas.height;
    const midY = H / 2, wall = 30, rest = W * 0.55;
    const x = displacement({ k: c.k, m: c.m, amplitude: c.amplitude, time });
    const v = velocity({ k: c.k, m: c.m, amplitude: c.amplitude, time });
    const px = rest + (x / 0.2) * (W * 0.3);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(245,247,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(wall, midY - 40); ctx.lineTo(wall, midY + 40); ctx.stroke();
    ctx.strokeStyle = '#00d9ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(wall, midY);
    const coils = 14, end = px - 24;
    for (let i = 1; i <= coils; i += 1) ctx.lineTo(wall + ((end - wall) * i) / coils, midY + (i % 2 ? -14 : 14));
    ctx.lineTo(end, midY); ctx.stroke();
    ctx.fillStyle = '#ef5ca8'; ctx.fillRect(px - 24, midY - 24, 48, 48);
    ctx.strokeStyle = 'rgba(245,247,255,0.25)'; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(rest, midY - 50); ctx.lineTo(rest, midY + 50); ctx.stroke(); ctx.setLineDash([]);
    canvas.setAttribute('aria-label', `${t('lab.spring.title')}: x = ${x.toFixed(3)} m`);
    readout.textContent = `${t('lab.spring.period')}: ${ltr(`${period(c).toFixed(3)} s`)} · x = ${ltr(`${x.toFixed(3)} m`)} · v = ${ltr(`${v.toFixed(2)} m/s`)} · ${t('lab.spring.energy')}: ${ltr(`${totalEnergy(c).toFixed(3)} J`)}`;
  }
  const buttons = el('div', 'sim__buttons'); buttons.append(playPause(loop));
  card.append(canvas, controlsRow([
    slider({ label: t('lab.spring.k'), min: 5, max: 100, step: 1, value: c.k, unit: 'N/m', onInput: (v) => { c.k = v; time = 0; draw(); } }),
    slider({ label: t('lab.spring.m'), min: 0.1, max: 2, step: 0.05, value: c.m, unit: 'kg', onInput: (v) => { c.m = v; time = 0; draw(); } }),
    slider({ label: t('lab.spring.amplitude'), min: 0.02, max: 0.2, step: 0.01, value: c.amplitude, unit: 'm', onInput: (v) => { c.amplitude = v; time = 0; draw(); } })
  ]), buttons, readout, el('p', 'sim__note', t('lab.spring.assumptions')));
  draw();
  return card;
}
