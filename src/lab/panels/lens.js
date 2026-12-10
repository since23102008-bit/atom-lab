/**
 * Thin lens — ray diagram for a converging lens.
 *
 * The physics is in sims/lens/model.js; this file only draws and wires the
 * sliders. Two principal rays locate the image: the ray that leaves parallel to
 * the axis and refracts through the far focal point, and the ray through the
 * lens centre that carries straight on. A virtual image is drawn dashed, on the
 * object side, where the backward extensions meet.
 */

import { t } from '../../core/i18n.js';
import { el, ltr, slider, controlsRow, canvasPanel } from '../kit.js';
import { imageOf, lensPower } from '../sims/lens/model.js';

const CM = 100; // model works in metres, the UI in centimetres

export function lensPanel() {
  const { card, canvas, readout, ctx } = canvasPanel({ title: t('lab.lens.title') });
  const controls = { objectDistance: 30, focalLength: 10 };
  let view = null;

  const recompute = () => {
    view = imageOf({
      objectDistance: controls.objectDistance / CM,
      focalLength: controls.focalLength / CM
    });
    draw();
  };

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    const axisY = H * 0.6;
    const lensX = W * 0.5;
    const pad = 18;

    const u = controls.objectDistance;
    const f = controls.focalLength;
    const vCm = Number.isFinite(view.v) ? view.v * CM : Infinity;
    // Keep a runaway image distance on the canvas: anything past four times the
    // drawn object side is clamped and labelled at the edge.
    const cap = Math.max(u, 2 * f) * 2.4;
    const vShown = Math.min(Math.abs(vCm), cap);

    const scale = Math.min(
      (lensX - pad) / Math.max(u, 2 * f),
      (W - lensX - pad) / Math.max(vShown, 2 * f)
    );

    ctx.clearRect(0, 0, W, H);

    // optical axis
    ctx.strokeStyle = 'rgba(245,247,255,0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, axisY);
    ctx.lineTo(W, axisY);
    ctx.stroke();
    ctx.setLineDash([]);

    // the lens, drawn as a lens shape
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(lensX, axisY, 12, H * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // focal points
    const fpx = f * scale;
    ctx.fillStyle = 'rgba(245,247,255,0.65)';
    for (const x of [lensX - fpx, lensX + fpx]) {
      ctx.beginPath();
      ctx.arc(x, axisY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(245,247,255,0.45)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('F', lensX - fpx - 4, axisY + 18);
    ctx.fillText('F′', lensX + fpx - 6, axisY + 18);

    // arrow with a head, used for the object and the image
    const arrow = (x, baseY, height, color, dashed) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      if (dashed) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - height);
      ctx.stroke();
      const tipY = baseY - height;
      const dir = height >= 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(x - 6, tipY + 10 * dir);
      ctx.lineTo(x, tipY);
      ctx.lineTo(x + 6, tipY + 10 * dir);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // object
    const objX = lensX - u * scale;
    const objH = Math.min(64, H * 0.3);
    arrow(objX, axisY, objH, '#f5c542', false);

    // principal rays
    const tipY = axisY - objH;
    const far = W - 6;

    // where a straight ray from (x0, y0) with slope m leaves the canvas
    const exitX = (x0, y0, m) => {
      let x = far;
      for (const edge of [6, H - 6]) {
        if (Math.abs(m) < 1e-9) continue;
        const xEdge = x0 + (edge - y0) / m;
        if (xEdge > x0 && xEdge < x) x = xEdge;
      }
      return x;
    };

    // ray 1: parallel to the axis, then through the far focal point
    ctx.strokeStyle = 'rgba(0,217,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(objX, tipY);
    ctx.lineTo(lensX, tipY);
    const slope1 = (axisY - tipY) / fpx;
    ctx.lineTo(exitX(lensX, tipY, slope1), tipY + slope1 * (exitX(lensX, tipY, slope1) - lensX));
    ctx.stroke();

    // ray 2: through the lens centre, undeviated
    ctx.beginPath();
    ctx.moveTo(objX, tipY);
    const slope2 = (axisY - tipY) / (lensX - objX);
    ctx.lineTo(exitX(objX, tipY, slope2), tipY + slope2 * (exitX(objX, tipY, slope2) - objX));
    ctx.stroke();

    // image
    const imgX = lensX + view.v * scale;
    const imgH = Math.max(-H * 0.36, Math.min(H * 0.36, objH * view.magnification));
    if (Number.isFinite(view.v) && Math.abs(view.v * CM) <= cap) {
      arrow(imgX, axisY, imgH, view.real ? '#ef5ca8' : 'rgba(239,92,168,0.8)', !view.real);
    }

    // backward extensions for a virtual image
    if (!view.real && Number.isFinite(view.v)) {
      ctx.strokeStyle = 'rgba(245,247,255,0.35)';
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(lensX, tipY);
      const backY = tipY - slope1 * (lensX - 6);
      ctx.lineTo(6, backY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lensX, axisY);
      ctx.lineTo(6, axisY + slope2 * (6 - lensX));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const imageKind = view.atInfinity
      ? t('lab.lens.atInfinity')
      : view.real
        ? t('lab.lens.real')
        : t('lab.lens.virtual');
    const orientation = view.atInfinity
      ? ''
      : view.upright
        ? ` · ${t('lab.lens.upright')}`
        : ` · ${t('lab.lens.inverted')}`;

    canvas.setAttribute(
      'aria-label',
      `${t('lab.lens.title')}: u = ${u} cm, f = ${f} cm, v = ${Number.isFinite(view.v) ? (view.v * CM).toFixed(1) : '∞'} cm`
    );
    readout.textContent =
      `${t('lab.lens.imageDistance')}: ${ltr(Number.isFinite(view.v) ? `${(view.v * CM).toFixed(1)} cm` : '∞')}` +
      ` · ${t('lab.lens.magnification')}: ${ltr(view.atInfinity ? '∞' : view.magnification.toFixed(2))}` +
      ` · ${imageKind}${orientation}` +
      ` · ${t('lab.lens.power')}: ${ltr(`${lensPower(controls.focalLength / CM).toFixed(2)} D`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({
        label: t('lab.lens.objectDistance'),
        min: 5,
        max: 60,
        step: 1,
        value: controls.objectDistance,
        unit: 'cm',
        onInput: (value) => {
          controls.objectDistance = value;
          recompute();
        }
      }),
      slider({
        label: t('lab.lens.focalLength'),
        min: 5,
        max: 30,
        step: 1,
        value: controls.focalLength,
        unit: 'cm',
        onInput: (value) => {
          controls.focalLength = value;
          recompute();
        }
      })
    ]),
    readout,
    el('p', 'sim__note', t('lab.lens.assumptions'))
  );

  recompute();
  return card;
}
