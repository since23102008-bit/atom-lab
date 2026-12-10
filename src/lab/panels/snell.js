/**
 * Snell's law — a ray crossing a flat boundary between two media.
 *
 * Angles are measured from the normal, as the model and the readout say. Past
 * the critical angle the panel draws only the reflected ray and says so.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel } from '../kit.js';
import { refraction } from '../sims/snell/model.js';

export function snellPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.snell.title') });
  const controls = { n1: 1, n2: 1.5, angle: 40 };
  let result = refraction({ n1: controls.n1, n2: controls.n2, angleDeg: controls.angle });

  const recompute = () => {
    result = refraction({ n1: controls.n1, n2: controls.n2, angleDeg: controls.angle });
    draw();
  };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const reach = Math.min(W, H) * 0.42;

    ctx.clearRect(0, 0, W, H);

    // the two media
    ctx.fillStyle = 'rgba(0,217,255,0.06)';
    ctx.fillRect(0, 0, W, cy);
    ctx.fillStyle = 'rgba(239,92,168,0.06)';
    ctx.fillRect(0, cy, W, H - cy);

    ctx.strokeStyle = 'rgba(245,247,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(W, cy);
    ctx.stroke();

    // normal
    ctx.strokeStyle = 'rgba(245,247,255,0.25)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, cy - reach);
    ctx.lineTo(cx, cy + reach);
    ctx.stroke();
    ctx.setLineDash([]);

    const theta1 = result.theta1;
    const startX = cx - Math.sin(theta1) * reach;
    const startY = cy - Math.cos(theta1) * reach;

    // incident ray
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    // reflected ray
    ctx.strokeStyle = 'rgba(245,247,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(theta1) * reach, cy - Math.cos(theta1) * reach);
    ctx.stroke();

    // refracted ray (or nothing at all when the light is trapped)
    if (!result.totalInternal) {
      const theta2 = result.theta2;
      ctx.strokeStyle = '#00d9ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(theta2) * reach, cy + Math.cos(theta2) * reach);
      ctx.stroke();
    }

    ctx.fillStyle = '#f5f7ff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`n1 = ${controls.n1}`, 14, 22);
    ctx.fillText(`n2 = ${controls.n2}`, 14, H - 14);

    const angleText = result.totalInternal
      ? t('lab.snell.totalInternal')
      : `${t('lab.snell.refracted')}: ${ltr(`${result.theta2Deg.toFixed(1)}°`)}`;

    canvas.setAttribute(
      'aria-label',
      `${t('lab.snell.title')}: incident ${controls.angle}°, refracted ${result.totalInternal ? 'none' : `${result.theta2Deg.toFixed(1)}°`}`
    );
    readout.textContent =
      `${t('lab.snell.incident')}: ${ltr(`${controls.angle.toFixed(0)}°`)} · ${angleText}` +
      ` · ${t('lab.snell.critical')}: ${ltr(result.criticalAngleDeg === null ? '—' : `${result.criticalAngleDeg.toFixed(1)}°`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.snell.n1'),
        min: 1,
        max: 2.5,
        step: 0.05,
        value: controls.n1,
        onInput: (value) => {
          controls.n1 = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.snell.n2'),
        min: 1,
        max: 2.5,
        step: 0.05,
        value: controls.n2,
        onInput: (value) => {
          controls.n2 = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.snell.angle'),
        min: 0,
        max: 89,
        step: 1,
        value: controls.angle,
        unit: '°',
        onInput: (value) => {
          controls.angle = value;
          recompute();
        }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.snell.assumptions'))
  );

  recompute();
  return card;
}
