/**
 * Two-source interference — the fringe pattern on a screen.
 *
 * The pattern is computed row by row from the path difference, not drawn from a
 * formula for stripes, so a change in separation or wavelength moves the fringes
 * the way the physics says.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel } from '../kit.js';
import { intensity, fringeSpacing } from '../sims/interference/model.js';

export function interferencePanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.interference.title') });
  const controls = { wavelengthNm: 550, separationMm: 0.5, distanceM: 2 };
  let peakIntensity = 0;

  const recompute = () => {
    peakIntensity = intensity({
      separation: controls.separationMm / 1000,
      distance: controls.distanceM,
      y: 0,
      wavelength: controls.wavelengthNm * 1e-9
    });
    draw();
  };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const screenW = 132;
    const screenRight = W - 24;
    const screenX = screenRight - screenW;
    const sourceX = 70;
    const wavelength = controls.wavelengthNm * 1e-9;
    const separation = controls.separationMm / 1000;
    const distance = controls.distanceM;

    ctx.clearRect(0, 0, W, H);

    // the screen: one row per pixel, brightness from the interference intensity.
    // Kept inside a rounded frame so the stripes never run into the card edge.
    const screenHeightMetres = 0.02; // 20 mm of screen shown
    const top = 18;
    const height = H - 36;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(screenX, top, screenW, height, 10);
    else ctx.rect(screenX, top, screenW, height);
    ctx.clip();
    for (let y = top; y < top + height; y += 1) {
      const yMetres = ((top + height / 2 - y) / height) * screenHeightMetres;
      const value = intensity({ separation, distance, y: yMetres, wavelength });
      const level = Math.round(20 + value * 235);
      ctx.fillStyle = `rgb(${level},${level},${Math.min(255, level + 20)})`;
      ctx.fillRect(screenX, y, screenW, 1);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(245,247,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(screenX, top, screenW, height, 10);
    else ctx.rect(screenX, top, screenW, height);
    ctx.stroke();

    // millimetre ticks down the screen, so the fringe spacing can be read off
    ctx.fillStyle = 'rgba(245,247,255,0.5)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    for (const mm of [-9, -5, 0, 5, 9]) {
      const y = top + height / 2 - (mm / 20) * height;
      ctx.strokeStyle = 'rgba(245,247,255,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(screenX - 6, y); ctx.lineTo(screenX, y); ctx.stroke();
      ctx.fillText(`${mm}`, screenX - 9, y + 4);
    }
    ctx.textAlign = 'left';

    // the two sources
    const spread = Math.min(H * 0.45, 40 + separation * 20000);
    ctx.fillStyle = '#f5c542';
    for (const dy of [-spread / 2, spread / 2]) {
      ctx.beginPath();
      ctx.arc(sourceX, top + height / 2 + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // the two paths to the centre of the screen
    ctx.strokeStyle = 'rgba(0,217,255,0.5)';
    ctx.lineWidth = 1.2;
    for (const dy of [-spread / 2, spread / 2]) {
      ctx.beginPath();
      ctx.moveTo(sourceX, H / 2 + dy);
      ctx.lineTo(screenX, top + height / 2);
      ctx.stroke();
    }

    // separation marker
    ctx.strokeStyle = 'rgba(245,247,255,0.45)';
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(sourceX - 24, H / 2 - spread / 2);
    ctx.lineTo(sourceX - 24, H / 2 + spread / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f5f7ff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`d = ${controls.separationMm.toFixed(2)} mm`, 10, H - 12);
    ctx.fillText(`L = ${controls.distanceM.toFixed(1)} m`, sourceX + 10, 18);

    const spacing = fringeSpacing({ separation, distance, wavelength });
    const firstMaxMm = spacing * 1000;

    canvas.setAttribute(
      'aria-label',
      `${t('lab.interference.title')}: fringe spacing ${firstMaxMm.toFixed(2)} mm, centre intensity ${(peakIntensity * 100).toFixed(0)}%`
    );
    readout.textContent =
      `${t('lab.interference.spacing')}: ${ltr(`${firstMaxMm.toFixed(2)} mm`)}` +
      ` · ${t('lab.interference.centre')}: ${ltr(`${(peakIntensity * 100).toFixed(0)}%`)}` +
      ` · ${t('lab.interference.firstMax')}: ${ltr(`${firstMaxMm.toFixed(2)} mm`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.interference.wavelength'),
        min: 380,
        max: 750,
        step: 5,
        value: controls.wavelengthNm,
        unit: 'nm',
        onInput: (value) => {
          controls.wavelengthNm = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.interference.separation'),
        min: 0.1,
        max: 2,
        step: 0.05,
        value: controls.separationMm,
        unit: 'mm',
        onInput: (value) => {
          controls.separationMm = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.interference.distance'),
        min: 0.5,
        max: 5,
        step: 0.1,
        value: controls.distanceM,
        unit: 'm',
        onInput: (value) => {
          controls.distanceM = value;
          recompute();
        }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.interference.assumptions'))
  );

  recompute();
  return card;
}
