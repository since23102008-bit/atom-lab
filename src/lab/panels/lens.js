/**
 * Thin lens — ray diagram for a converging or a diverging lens.
 *
 * The physics is in sims/lens/model.js; this file only draws and wires the
 * controls. Two principal rays locate the image: the one that leaves parallel
 * to the axis and refracts through (or away from) the focal point, and the one
 * through the lens centre that carries straight on. A virtual image sits on the
 * object side, where the backward extensions meet, and is drawn dashed.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, chooser, controlsRow, canvasPanel } from '../kit.js';
import { imageOf, lensPower } from '../sims/lens/model.js';

const CM = 100; // model works in metres, the UI in centimetres

export function lensPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.lens.title'), width: 640, height: 380 });
  const controls = { objectDistance: 30, focalLength: 10, kind: 'converging' };
  let view = null;

  const signedFocal = () => (controls.kind === 'diverging' ? -controls.focalLength : controls.focalLength);

  const recompute = () => {
    view = imageOf({
      objectDistance: controls.objectDistance / CM,
      focalLength: signedFocal() / CM
    });
    draw();
  };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const axisY = H * 0.56;
    const lensX = W * 0.5;
    const pad = 26;
    const u = controls.objectDistance;
    const fMag = controls.focalLength;
    const fpx = signedFocal();
    const vCm = Number.isFinite(view.v) ? view.v * CM : Infinity;

    // Keep a runaway image distance on the canvas: anything past three times the
    // drawn object side is clamped, and the readout still carries the real value.
    const cap = Math.max(u, fMag) * 3;
    const vShown = Math.min(Math.abs(vCm), cap);
    const scale = Math.min(
      (lensX - pad) / Math.max(u, fMag * 1.3),
      (W - lensX - pad) / Math.max(vShown, fMag * 1.3)
    );
    const fPx = fpx * scale;

    ctx.clearRect(0, 0, W, H);

    // faint grid, so distances read off the picture
    ctx.strokeStyle = 'rgba(245,247,255,0.055)';
    ctx.lineWidth = 1;
    for (let x = lensX % 40; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, H - 8); ctx.stroke();
    }
    for (let y = axisY % 40; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke();
    }

    // optical axis
    ctx.strokeStyle = 'rgba(245,247,255,0.3)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(0, axisY); ctx.lineTo(W, axisY); ctx.stroke();
    ctx.setLineDash([]);

    // the lens: two arcs, bulging out for converging and curving in for diverging
    const half = H * 0.33;
    const bulge = controls.kind === 'diverging' ? -26 : 26;
    ctx.beginPath();
    ctx.moveTo(lensX, axisY - half);
    ctx.quadraticCurveTo(lensX + bulge, axisY, lensX, axisY + half);
    ctx.quadraticCurveTo(lensX - bulge, axisY, lensX, axisY - half);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,217,255,0.1)';
    ctx.fill();
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // focal points, and the twice-focal marks behind them
    ctx.fillStyle = 'rgba(245,247,255,0.55)';
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.arc(lensX + dir * fPx, axisY, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(lensX + dir * 2 * fPx - 1, axisY - 6, 2, 12);
    }
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(245,247,255,0.6)';
    ctx.fillText('F', lensX - fPx, axisY + 22);
    ctx.fillText("F'", lensX + fPx, axisY + 22);
    ctx.fillStyle = 'rgba(245,247,255,0.3)';
    ctx.fillText('2F', lensX - 2 * fPx, axisY + 22);
    ctx.fillText("2F'", lensX + 2 * fPx, axisY + 22);
    ctx.textAlign = 'left';

    // arrow with a head, used for the object and the image
    const arrow = (x, height, color, dashed) => {
      const tipY = axisY - height;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      if (dashed) ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(x, axisY); ctx.lineTo(x, tipY); ctx.stroke();
      const dir = height >= 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(x - 6, tipY + 11 * dir);
      ctx.lineTo(x, tipY);
      ctx.lineTo(x + 6, tipY + 11 * dir);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // a ray segment with a small arrowhead part way along it
    const ray = (x0, y0, x1, y1, color, dashed, headAt = 0.55) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      if (dashed) ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.setLineDash([]);
      const hx = x0 + (x1 - x0) * headAt;
      const hy = y0 + (y1 - y0) * headAt;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(hx + 6 * Math.cos(ang), hy + 6 * Math.sin(ang));
      ctx.lineTo(hx + 6 * Math.cos(ang + 2.4), hy + 6 * Math.sin(ang + 2.4));
      ctx.lineTo(hx + 6 * Math.cos(ang - 2.4), hy + 6 * Math.sin(ang - 2.4));
      ctx.fill();
    };

    // where a ray from (x0, y0) with slope m leaves the canvas
    const exitX = (x0, y0, m) => {
      let x = W - 6;
      for (const edge of [6, H - 6]) {
        if (Math.abs(m) < 1e-9) continue;
        const xEdge = x0 + (edge - y0) / m;
        if (xEdge > x0 && xEdge < x) x = xEdge;
      }
      return x;
    };

    const objX = lensX - u * scale;
    const objH = Math.min(74, H * 0.3);
    const tipY = axisY - objH;

    // ray 1: parallel to the axis, then through the far focal point
    const slope1 = (axisY - tipY) / fPx;
    ray(objX, tipY, lensX, tipY, 'rgba(0,217,255,0.85)', false, 0.5);
    const e1 = exitX(lensX, tipY, slope1);
    ray(lensX, tipY, e1, tipY + slope1 * (e1 - lensX), 'rgba(0,217,255,0.85)', false, 0.45);

    // ray 2: through the lens centre, undeviated
    const slope2 = (axisY - tipY) / (lensX - objX);
    const e2 = exitX(objX, tipY, slope2);
    ray(objX, tipY, e2, tipY + slope2 * (e2 - objX), 'rgba(239,92,168,0.8)', false, 0.62);

    // the object
    arrow(objX, objH, '#f5c542', false);

    // the image
    const imgX = lensX + vCm * scale;
    const imgH = Math.max(-H * 0.36, Math.min(H * 0.36, objH * view.magnification));
    if (Number.isFinite(view.v) && Math.abs(view.v * CM) <= cap) {
      arrow(imgX, imgH, '#ef5ca8', !view.real);
    }

    // backward extensions for a virtual image
    if (!view.real && Number.isFinite(view.v)) {
      ctx.strokeStyle = 'rgba(245,247,255,0.3)';
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(lensX, tipY);
      ctx.lineTo(6, tipY + slope1 * (6 - lensX));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lensX, axisY);
      ctx.lineTo(6, axisY + slope2 * (6 - lensX));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // distance marks under the axis
    const dim = (x0, x1, y, color, label) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, y); ctx.lineTo(x1, y);
      ctx.moveTo(x0, y - 5); ctx.lineTo(x0, y + 5);
      ctx.moveTo(x1, y - 5); ctx.lineTo(x1, y + 5);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, (x0 + x1) / 2, y - 8);
      ctx.textAlign = 'left';
    };
    dim(objX, lensX, H - 46, 'rgba(245,197,66,0.75)', `u = ${u} cm`);
    if (Number.isFinite(view.v) && Math.abs(view.v * CM) <= cap) {
      dim(lensX, imgX, H - 22, 'rgba(239,92,168,0.75)', `v = ${(view.v * CM).toFixed(1)} cm`);
    }

    const imageKind = view.atInfinity
      ? t('lab.lens.atInfinity')
      : view.real
        ? t('lab.lens.real')
        : t('lab.lens.virtual');
    const orientation = view.atInfinity ? '' : ` · ${view.upright ? t('lab.lens.upright') : t('lab.lens.inverted')}`;

    canvas.setAttribute(
      'aria-label',
      `${t('lab.lens.title')}: u = ${u} cm, f = ${fpx} cm, v = ${Number.isFinite(view.v) ? (view.v * CM).toFixed(1) : '∞'} cm`
    );
    readout.textContent =
      `${t('lab.lens.imageDistance')}: ${ltr(Number.isFinite(view.v) ? `${(view.v * CM).toFixed(1)} cm` : '∞')}` +
      ` · ${t('lab.lens.magnification')}: ${ltr(view.atInfinity ? '∞' : view.magnification.toFixed(2))}` +
      ` · ${imageKind}${orientation}` +
      ` · ${t('lab.lens.power')}: ${ltr(`${lensPower(fpx / CM).toFixed(2)} D`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.lens.objectDistance'), min: 5, max: 60, step: 1, value: controls.objectDistance, unit: 'cm',
        onInput: (value) => { controls.objectDistance = value; recompute(); }
      }),
      slider({
        label: t('lab.lens.focalLength'), min: 5, max: 30, step: 1, value: controls.focalLength, unit: 'cm',
        onInput: (value) => { controls.focalLength = value; recompute(); }
      }),
      chooser({
        label: t('lab.lens.type'),
        value: controls.kind,
        options: [
          { value: 'converging', label: t('lab.lens.converging') },
          { value: 'diverging', label: t('lab.lens.diverging') }
        ],
        onChange: (value) => { controls.kind = value; recompute(); }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.lens.assumptions'))
  );

  recompute();
  return card;
}
