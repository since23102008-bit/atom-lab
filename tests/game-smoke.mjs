/**
 * Smoke test: loads the games page in headless Chrome, starts a classic game,
 * answers three questions through the real UI and checks the result screen.
 * Usage: node tests/game-smoke.mjs http://127.0.0.1:8099
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9335;
const OUT = path.resolve('tests/out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/atomlab-smoke', '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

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
  await send('Page.navigate', { url: `${BASE}/pages/games.html?lang=ar` });
  await sleep(1800);

  await mkdir(OUT, { recursive: true });
  const shot = async (name) => {
    const s = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(OUT, `${name}.png`), Buffer.from(s.data, 'base64'));
  };
  await shot('game-start');

  const startLabel = await evaluate("document.querySelector('.game .btn--primary')?.textContent");
  await evaluate("document.querySelector('.game .btn--primary').click(); true");
  await sleep(500);
  const q1 = await evaluate("({prompt: document.querySelector('.game__prompt')?.textContent, options: document.querySelectorAll('.option').length, counter: document.querySelector('.game__meta span')?.textContent})");

  const rounds = [];
  for (let i = 0; i < 3; i += 1) {
    const before = await evaluate("document.querySelector('.game__meta span:nth-child(2)')?.textContent");
    await evaluate("document.querySelector('.option').click(); true");
    await sleep(200);
    await evaluate("document.querySelector('.quiz-card__submit').click(); true");
    await sleep(350);
    const feedback = await evaluate("({verdict: document.querySelector('.game__verdict')?.textContent, explanation: document.querySelector('.game__explanation')?.textContent?.slice(0,60), disabled: [...document.querySelectorAll('.option')].every(o=>o.disabled)})");
    rounds.push({ before, feedback });
    if (i === 0) await shot('game-feedback');
    await evaluate("document.querySelector('.game__feedback .btn').click(); true");
    await sleep(400);
  }
  const state = await evaluate("({question: document.querySelector('.game__prompt')?.textContent, counter: document.querySelector('.game__meta span')?.textContent})");
  await shot('game-question4');

  console.log(JSON.stringify({ startLabel, q1, rounds, state, errors }, null, 2));
} finally {
  chrome.kill('SIGKILL');
}
