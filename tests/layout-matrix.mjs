/**
 * Layout matrix: loads the games page at several phone widths in both
 * languages, measures horizontal overflow, answer-option stacking and footer
 * column overlap, and saves a screenshot per width.
 * Usage: node tests/layout-matrix.mjs [base-url]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9337;
const OUT = path.resolve('tests/out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WIDTHS = [320, 360, 390, 414, 610];
const LANGS = ['ar', 'en'];

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/atomlab-matrix', '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

try {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {}
    await sleep(200);
  }
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (event) => {
    const m = JSON.parse(event.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result ?? m.error); pending.delete(m.id); }
  });
  const send = (method, params = {}) => new Promise((res) => { id += 1; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await mkdir(OUT, { recursive: true });

  const rows = [];
  for (const lang of LANGS) {
    for (const width of WIDTHS) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 2, mobile: true });
      await send('Page.navigate', { url: `${BASE}/pages/games.html?lang=${lang}` });
      await sleep(1400);
      await evaluate("document.querySelector('.game .btn--primary')?.click(); true");
      await sleep(400);
      const metrics = await evaluate(`(() => {
        const doc = document.documentElement;
        const opts = [...document.querySelectorAll('.option')].map((o) => {
          const r = o.getBoundingClientRect();
          return { top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
        });
        const footCols = [...document.querySelectorAll('.footer__grid > *')].map((c) => {
          const r = c.getBoundingClientRect();
          return { cls: c.className, left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) };
        });
        const overlaps = [];
        for (let i = 0; i < footCols.length; i += 1) {
          for (let j = i + 1; j < footCols.length; j += 1) {
            const a = footCols[i], b = footCols[j];
            if (a.left < b.right && b.left < a.right) overlaps.push([a.cls, b.cls]);
          }
        }
        return {
          overflowX: doc.scrollWidth - window.innerWidth,
          optionRows: new Set(opts.map((o) => o.top)).size,
          optionCount: opts.length,
          firstOption: opts[0] || null,
          footerCols: footCols,
          footerOverlaps: overlaps
        };
      })()`);
      const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      const file = `matrix-${lang}-${width}.png`;
      await writeFile(path.join(OUT, file), Buffer.from(shot.data, 'base64'));
      rows.push({ lang, width, ...metrics, file });
    }
  }
  console.log(JSON.stringify(rows, null, 2));
} finally {
  chrome.kill('SIGKILL');
}
