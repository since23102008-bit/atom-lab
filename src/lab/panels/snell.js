/**
 * Snell's law — a ray crossing a flat boundary between two media.
 *
 * Angles are measured from the normal, as the model and the readout say. Light
 * pulses travel the rays, slower in the denser medium, and past the critical
 * angle the panel draws only the reflected ray and says so.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel, createLoop, playPause } from '../kit.js';
import { refraction } from '../sims/snell/model.js';

export function snellPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.snell.title'), width: 640, height: 380 });
  const controls = { n1: 1, n2: 1.5, angle: 40 };
  let result = refraction({ n1: controls.n1, n2: controls.n2, angleDeg: controls.angle });
  let phaseIn = 0;
  let phaseOut = 0;

  const recompute = () => {
    result = refraction({ n1: controls.n1, n2: controls.n2, angleDeg: controls.angle });
    draw();
  };

  const loop = createLoop(
    (dt) => {
      phaseIn = (phaseIn + dt * 0.55) % 1;
      // Light is slower in the denser medium: v = c/n, so the outgoing pulses
      // crawl when n2 > n1 and hurry along when the ray speeds up.
      const ratio = result.totalInternal ? 1 : Math.min(1.8, controls.n1 / controls.n2);
      phaseOut = (phaseOut + dt * 0.55 * ratio) % 1;
    },
    () => draw()
  );

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H * 0.52;
    const reach = Math.min(W, H) * 0.4;

    ctx.clearRect(0, 0, W, H);

    // the two media
    const air = ctx.createLinearGradient(0, 0, 0, cy);
    air.addColorStop(0, 'rgba(0,217,255,0.02)');
    air.addColorStop(1, 'rgba(0,217,255,0.11)');
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, W, cy);
    const glass = ctx.createLinearGradient(0, cy, 0, H);
    glass.addColorStop(0, 'rgba(239,92,168,0.12)');
    glass.addColorStop(1, 'rgba(239,92,168,0.02)');
    ctx.fillStyle = glass;
    ctx.fillRect(0, cy, W, H - cy);

    ctx.strokeStyle = 'rgba(245,247,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();

    // normal
    ctx.strokeStyle = 'rgba(245,247,255,0.25)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(cx, cy - reach - 18); ctx.lineTo(cx, cy + reach + 18); ctx.stroke();
    ctx.setLineDash([]);

    const theta1 = result.theta1;
    const startX = cx - Math.sin(theta1) * reach;
    const startY = cy - Math.cos(theta1) * reach;
    // Trapped light leaves along the reflected ray, back up into medium 1.
    const outX = cx + Math.sin(result.totalInternal ? theta1 : result.theta2) * reach;
    const outY = cy + (result.totalInternal ? -1 : 1) * Math.cos(result.totalInternal ? theta1 : result.theta2) * reach;

    // angle arcs, with each label riding alongside its own ray so the numbers
    // never sit under a line
    const arc = (from, to, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, 56, from, to); ctx.stroke();
    };
    const beside = (x0, y0, x1, y1, label, color, side, at = 0.62) => {
      const px = x0 + (x1 - x0) * at;
      const py = y0 + (y1 - y0) * at;
      // step off the ray on its empty side, then let the text run away from it
      const ang = Math.atan2(y1 - y0, x1 - x0) + (side * Math.PI) / 2;
      const ox = Math.cos(ang) * 16;
      const oy = Math.sin(ang) * 16;
      ctx.fillStyle = color;
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = ox >= 0 ? 'left' : 'right';
      ctx.fillText(label, px + ox, py + oy + 5);
      ctx.textAlign = 'left';
    };
    if (theta1 > 0.02) {
      arc(-Math.PI / 2 - theta1, -Math.PI / 2, 'rgba(245,197,66,0.7)');
      beside(startX, startY, cx, cy, 'θ1', 'rgba(245,197,66,0.95)', 1);
    }
    if (!result.totalInternal && result.theta2 > 0.02) {
      arc(Math.PI / 2 - result.theta2, Math.PI / 2, 'rgba(0,217,255,0.7)');
      beside(cx, cy, outX, outY, 'θ2', 'rgba(0,217,255,0.95)', -1, 0.5);
    }

    // critical angle, when the light can be trapped
    if (result.criticalAngleDeg !== null) {
      const tc = (result.criticalAngleDeg * Math.PI) / 180;
      ctx.strokeStyle = 'rgba(239,92,168,0.45)';
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - Math.sin(tc) * reach * 0.95, cy - Math.cos(tc) * reach * 0.95);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(239,92,168,0.75)';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`θc = ${result.criticalAngleDeg.toFixed(1)}°`, cx - Math.sin(tc) * reach - 8, cy - Math.cos(tc) * reach * 0.95 - 6);
    }

    // incident ray
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(cx, cy); ctx.stroke();

    // reflected ray
    ctx.strokeStyle = 'rgba(245,247,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(theta1) * reach, cy - Math.cos(theta1) * reach); ctx.stroke();
    ctx.setLineDash([]);

    // refracted ray (nothing at all when the light is trapped)
    if (!result.totalInternal) {
      ctx.strokeStyle = '#00d9ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(outX, outY); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(245,247,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(theta1) * reach, cy - Math.cos(theta1) * reach); ctx.stroke();
    }

    // arrow heads showing the direction the light travels
    const head = (x, y, ang, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x + 9 * Math.cos(ang), y + 9 * Math.sin(ang));
      ctx.lineTo(x + 9 * Math.cos(ang + 2.5), y + 9 * Math.sin(ang + 2.5));
      ctx.lineTo(x + 9 * Math.cos(ang - 2.5), y + 9 * Math.sin(ang - 2.5));
      ctx.fill();
    };
    const inAng = Math.atan2(cy - startY, cx - startX);
    head(startX + (cx - startX) * 0.72, startY + (cy - startY) * 0.72, inAng, '#f5c542');
    const outAng = Math.atan2(outY - cy, outX - cx);
    head(cx + (outX - cx) * 0.55, cy + (outY - cy) * 0.55, outAng, result.totalInternal ? 'rgba(245,247,255,0.85)' : '#00d9ff');

    // light pulses
    const dot = (x, y, color) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
    };
    for (let i = 0; i < 4; i += 1) {
      const s = (phaseIn + i / 4) % 1;
      dot(startX + (cx - startX) * s, startY + (cy - startY) * s, 'rgba(245,197,66,0.95)');
      const s2 = (phaseOut + i / 4) % 1;
      dot(cx + (outX - cx) * s2, cy + (outY - cy) * s2, result.totalInternal ? 'rgba(245,247,255,0.85)' : 'rgba(0,217,255,0.95)');
    }

    // medium labels
    ctx.fillStyle = 'rgba(245,247,255,0.6)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`n1 = ${controls.n1.toFixed(2)}`, 14, 24);
    ctx.fillText(`n2 = ${controls.n2.toFixed(2)}`, 14, H - 14);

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

  const buttons = el('div', 'sim__buttons');
  buttons.append(playPause(loop));

  card.append(
    canvas,
    buttons,
    controlsRow([
      slider({
        label: t('lab.snell.n1'), min: 1, max: 2.5, step: 0.05, value: controls.n1,
        onInput: (value) => { controls.n1 = value; recompute(); }
      }),
      slider({
        label: t('lab.snell.n2'), min: 1, max: 2.5, step: 0.05, value: controls.n2,
        onInput: (value) => { controls.n2 = value; recompute(); }
      }),
      slider({
        label: t('lab.snell.angle'), min: 0, max: 89, step: 1, value: controls.angle, unit: '°',
        onInput: (value) => { controls.angle = value; recompute(); }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.snell.assumptions'))
  );

  recompute();
  return card;
}
