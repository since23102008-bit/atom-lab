/**
 * Smoke test: loads the lab page in headless Chrome, checks that both
 * simulations render, that moving a slider changes the physics readout, and
 * that the canvas keeps drawing. Usage: node tests/lab-smoke.mjs [base-url]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9336;
const OUT = path.resolve('tests/out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/atomlab-lab-smoke', '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

try {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {}
    await sleep(200);
  }
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });

  let id = 0; const pending = new Map(); const errors = [];
  ws.addEventListener('message', (event) => {
    const m = JSON.parse(event.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result ?? m.error); pending.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  const send = (method, params = {}) => new Promise((res) => { id += 1; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: `${BASE}/pages/lab.html?lang=ar` });
  await sleep(2000);

  await mkdir(OUT, { recursive: true });
  const shot = async (name) => {
    const s = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(OUT, `${name}.png`), Buffer.from(s.data, 'base64'));
  };

  const start = await evaluate(`({
    panels: document.querySelectorAll('.sim').length,
    canvases: [...document.querySelectorAll('canvas.sim__canvas')].map((c) => ({ w: c.width, h: c.height, painted: (() => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4000) if (d[i] > 0) n += 1; return n; })() })),
    readouts: [...document.querySelectorAll('.sim__readout')].map((r) => r.textContent),
    labels: [...document.querySelectorAll('.sim__field input[type=range]')].length,
    notice: document.querySelector('.notice')?.textContent
  })`);

  const before = await evaluate("document.querySelectorAll('.sim__readout')[0].textContent");
  await evaluate(`(() => {
    const input = document.querySelectorAll('.sim__field input[type=range]')[1];
    input.value = '70';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await sleep(600);
  const after = await evaluate("document.querySelectorAll('.sim__readout')[0].textContent");

  // pendulum: read the measured period after a couple of seconds of swinging
  const pendulumBefore = await evaluate("document.querySelectorAll('.sim__readout')[1].textContent");
  await sleep(2500);
  const pendulumAfter = await evaluate("document.querySelectorAll('.sim__readout')[1].textContent");

  // play/pause on the projectile panel
  await evaluate("document.querySelectorAll('.sim__buttons .btn')[0].click(); true");
  const paused = await evaluate("document.querySelectorAll('.sim__buttons .btn')[0].textContent");

  await shot('lab-page');
  await evaluate("window.scrollTo(0, document.body.scrollHeight); true");
  await sleep(400);
  await shot('lab-pendulum');

  console.log(JSON.stringify({ start, angleBefore: before, angleAfter: after, pendulumBefore, pendulumAfter, paused, errors }, null, 2));
} finally {
  chrome.kill('SIGKILL');
}
