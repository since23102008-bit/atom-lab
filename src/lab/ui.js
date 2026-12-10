/**
 * ATOM LAB — lab UI.
 *
 * Nineteen simulations: projectile motion, the pendulum, a planetary orbit, a pH
 * titration, a thin lens, a DC circuit, wave superposition and the Doppler
 * effect, refraction, two-source interference, RC charging and an ideal gas.
 * The physics lives in the per-sim model files and is unit-tested there;
 * each panel only draws and wires controls. Fixed timestep for the physics,
 * requestAnimationFrame for the painting, and the loop stops when the tab is
 * hidden.
 */

import { t } from '../core/i18n.js';
import { el, ltr, slider, controlsRow, createLoop, makeReadout, stopAllLoops } from './kit.js';
import { projectilePanel } from './panels/projectile.js';
import { pendulumPanel } from './panels/pendulum.js';
import { orbitPanel } from './panels/orbit.js';
import { titrationCurve, pHOf } from './sims/ph/model.js';
import { lensPanel } from './panels/lens.js';
import { circuitPanel } from './panels/circuit.js';
import { wavesPanel } from './panels/waves.js';
import { dopplerPanel } from './panels/doppler.js';
import { snellPanel } from './panels/snell.js';
import { interferencePanel } from './panels/interference.js';
import { rcPanel } from './panels/rc.js';
import { gasPanel } from './panels/gas.js';
import { calorimetryPanel } from './panels/calorimetry.js';
import { hydrostaticPanel } from './panels/hydrostatic.js';
import { springPanel } from './panels/spring.js';
import { collisionsPanel } from './panels/collisions.js';
import { inclinePanel } from './panels/incline.js';
import { circularPanel } from './panels/circular.js';
import { buoyancyPanel } from './panels/buoyancy.js';

const STEP = 1 / 240; // physics step, seconds

function phPanel() {
  const card = el('section', 'card sim');
  card.append(el('h2', 'card__title', t('lab.ph.title')));

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 320;
  canvas.className = 'sim__canvas';
  canvas.setAttribute('role', 'img');

  const readout = makeReadout();

  const controls = { acidConcentration: 0.1, ka: 1.8e-5, baseConcentration: 0.1 };
  let curve = titrationCurve({ acidConcentration: controls.acidConcentration, ka: controls.ka, baseConcentration: controls.baseConcentration });
  let markerMl = 0;
  const ctx = canvas.getContext('2d');

  const recompute = () => {
    curve = titrationCurve({ acidConcentration: controls.acidConcentration, ka: controls.ka, baseConcentration: controls.baseConcentration });
    markerMl = Math.min(markerMl, curve.equivalenceMl * 1.6);
    draw();
  };

  function draw() {
    const width = canvas.width;
    const height = canvas.height;
    const pad = 34;
    const maxMl = curve.equivalenceMl * 1.6;
    const xOf = (ml) => pad + (ml / maxMl) * (width - pad * 2);
    const yOf = (pH) => height - pad - (pH / 14) * (height - pad * 2);

    ctx.clearRect(0, 0, width, height);

    // axes
    ctx.strokeStyle = 'rgba(245,247,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad, height - pad);
    ctx.lineTo(width - pad, height - pad);
    ctx.stroke();

    // neutral line
    ctx.strokeStyle = 'rgba(245,247,255,0.18)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(pad, yOf(7));
    ctx.lineTo(width - pad, yOf(7));
    ctx.stroke();
    ctx.setLineDash([]);

    // curve
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    curve.points.forEach((point, index) => {
      const x = xOf(point.baseMl);
      const y = yOf(point.pH);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // equivalence marker
    ctx.strokeStyle = 'rgba(239,92,168,0.7)';
    ctx.beginPath();
    ctx.moveTo(xOf(curve.equivalenceMl), pad);
    ctx.lineTo(xOf(curve.equivalenceMl), height - pad);
    ctx.stroke();

    // current reading
    const at = pHOf({
      ca: (0.025 * controls.acidConcentration) / ((0.025 + markerMl / 1000)),
      ka: controls.ka,
      cb: ((markerMl / 1000) * controls.baseConcentration) / (0.025 + markerMl / 1000)
    });
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.arc(xOf(markerMl), yOf(at), 6, 0, Math.PI * 2);
    ctx.fill();

    canvas.setAttribute('aria-label', `${t('lab.ph.title')}: pH ${at.toFixed(2)}`);
    readout.textContent = `${ltr(`pH = ${at.toFixed(2)}`)} · ${t('lab.ph.equivalence')}:\u200F ${ltr(`${curve.equivalenceMl.toFixed(1)} mL`)}`;
  }

  card.append(
    canvas,
    controlsRow([
      slider({ label: t('lab.ph.acid'), min: 0.01, max: 0.5, step: 0.01, value: controls.acidConcentration, unit: 'M', onInput: (value) => { controls.acidConcentration = value; recompute(); } }),
      slider({ label: t('lab.ph.ka'), min: 1.0e-6, max: 1.0e-3, step: 1.0e-6, value: controls.ka, format: (raw) => Number(raw).toExponential(1), onInput: (value) => { controls.ka = value; recompute(); } }),
      slider({ label: t('lab.ph.added'), min: 0, max: 40, step: 0.5, value: 0, unit: 'mL', onInput: (value) => { markerMl = value; draw(); } })
    ]),
    readout,
    el('p', 'sim__note', t('lab.ph.assumptions'))
  );

  recompute();
  return card;
}

export function initLab(root) {
  if (!root) return;
  const build = () => {
    stopAllLoops();
    root.replaceChildren(
      projectilePanel(),
      pendulumPanel(),
      orbitPanel(),
      phPanel(),
      lensPanel(),
      circuitPanel(),
      wavesPanel(),
      dopplerPanel(),
      snellPanel(),
      interferencePanel(),
      rcPanel(),
      gasPanel(),
      calorimetryPanel(),
      hydrostaticPanel(),
      springPanel(),
      collisionsPanel(),
      inclinePanel(),
      circularPanel(),
      buoyancyPanel()
    );
  };

  build();

  // Panel labels are written once at build time, so a language switch has to
  // rebuild them; the old animation loops are stopped first.
  document.addEventListener('atomlab:langchange', build);
}
