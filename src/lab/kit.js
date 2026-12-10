/**
 * ATOM LAB — small DOM kit shared by every lab panel.
 *
 * Drawing and wiring only: the physics lives in the per-sim model files, which
 * are unit-tested on their own. Keeping these helpers in one place lets each
 * simulation sit in its own module.
 */

/** Wrap a number-plus-unit run so RTL text keeps it in reading order. */
export function ltr(text) {
  return `\u2066${text}\u2069`;
}

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function slider({ label, min, max, step, value, unit, format, onInput }) {
  const shown = (raw) => (format ? format(raw) : `${raw}${unit ? ` ${unit}` : ''}`);
  const wrap = el('label', 'sim__field');
  const head = el('span', 'sim__label');
  const name = el('span', '', label);
  const out = el('output', 'sim__value', ltr(shown(value)));
  out.dir = 'ltr';
  head.append(name, out);

  const input = document.createElement('input');
  input.type = 'range';
  input.dir = 'ltr'; // min on the left, like the axes the sims draw
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.addEventListener('input', () => {
    out.textContent = ltr(shown(input.value));
    onInput(Number(input.value));
  });

  wrap.append(head, input);
  return wrap;
}

/** Two-or-more way switch, drawn as pressed buttons. */
export function chooser({ label, options, value, onChange }) {
  const wrap = el('div', 'sim__field sim__choice');
  wrap.append(el('span', 'sim__label', label));
  const row = el('div', 'sim__choice-row');
  const buttons = options.map((option) => {
    const button = el('button', 'btn btn--ghost', option.label);
    button.type = 'button';
    button.setAttribute('aria-pressed', option.value === value ? 'true' : 'false');
    button.addEventListener('click', () => {
      buttons.forEach((other) => other.setAttribute('aria-pressed', 'false'));
      button.setAttribute('aria-pressed', 'true');
      onChange(option.value);
    });
    row.append(button);
    return button;
  });
  wrap.append(row);
  return wrap;
}

export function controlsRow(children) {
  const row = el('div', 'sim__controls');
  children.forEach((child) => row.append(child));
  return row;
}

/** Shared fixed-step loop with pause and tab-visibility handling. */
const liveLoops = new Set();

/** Stop every animation loop a panel started (used when panels are rebuilt). */
export function stopAllLoops() {
  liveLoops.forEach((loop) => loop.stop());
  liveLoops.clear();
}

export function createLoop(onStep, onFrame, step = 1 / 240) {
  let running = true;
  let last = performance.now();
  let accumulator = 0;
  let frame = 0;

  const tick = (now) => {
    const delta = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (running) {
      accumulator += delta;
      let guard = 0;
      while (accumulator >= step && guard < 400) {
        onStep(step);
        accumulator -= step;
        guard += 1;
      }
      onFrame();
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
    } else if (running === false) {
      running = true;
      last = performance.now();
    }
  });

  const handle = {
    setRunning(value) {
      running = value;
      last = performance.now();
    },
    get running() {
      return running;
    },
    stop() {
      cancelAnimationFrame(frame);
      liveLoops.delete(handle);
    }
  };
  liveLoops.add(handle);
  return handle;
}

/**
 * A readout made of separate items. Each "label: value" piece becomes its own
 * box, so right-to-left labels and left-to-right numbers never reorder each
 * other across the line. Panels keep assigning one string joined with " · ".
 */
export function makeReadout() {
  const node = el('div', 'sim__readout');
  node.setAttribute('aria-live', 'polite');
  Object.defineProperty(node, 'textContent', {
    configurable: true,
    set(value) {
      const parts = String(value).split(' · ').filter(Boolean);
      const same = node.children.length === parts.length;
      if (!same) node.replaceChildren(...parts.map(() => el('span', 'sim__item')));
      parts.forEach((part, i) => {
        const item = node.children[i];
        if (item.dataset.v === part) return;
        item.dataset.v = part;
        item.textContent = part;
        // A piece with no Arabic in it is a left-to-right value: force the
        // direction so "r = 1.30 AU" keeps its order inside a right-to-left line.
        item.dir = /[\u0600-\u06FF]/.test(part) ? 'auto' : 'ltr';
      });
    },
    get() {
      return [...node.children].map((c) => c.dataset.v).join(' · ');
    }
  });
  return node;
}

/** Canvas + readout scaffolding every panel shares. */
export function canvasPanel({ title, width = 640, height = 320 }) {
  const card = el('section', 'card sim');
  card.append(el('h2', 'card__title', title));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.className = 'sim__canvas';
  canvas.setAttribute('role', 'img');

  const readout = makeReadout();

  const ctx = canvas.getContext('2d');
  ctx.direction = 'ltr';
  return { card, canvas, readout, ctx };
}

/** Play/pause button pair for a panel with an animated loop. */
export function playPause(loop) {
  const button = el('button', 'btn btn--secondary', '\u23F8');
  button.type = 'button';
  button.addEventListener('click', () => {
    loop.setRunning(!loop.running);
    button.textContent = loop.running ? '\u23F8' : '\u25B6';
  });
  return button;
}
