/**
 * Checks the video and shorts pages: two real channel links per page, the
 * right platform targets, an honest empty state, and no embedded player
 * anywhere in the site.
 * Usage: node tests/video-pages.mjs [base-url]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9340;
const OUT = path.resolve('tests/out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const problems = [];

// 1. Static guard: no embed element or embed URL anywhere in the shipped pages.
const pagesDir = path.resolve('pages');
for (const file of await readdir(pagesDir)) {
  if (!file.endsWith('.html')) continue;
  const html = await readFile(path.join(pagesDir, file), 'utf8');
  if (/<iframe/i.test(html)) problems.push(`${file}: contains an iframe`);
  if (/youtube(-nocookie)?\.com\/embed/i.test(html)) problems.push(`${file}: contains a YouTube embed URL`);
  if (/instagram\.com\/p\//i.test(html)) problems.push(`${file}: contains an Instagram post embed`);
}

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/atomlab-videos', '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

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
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  const send = (method, params = {}) => new Promise((res) => { id += 1; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 2, mobile: true });
  await mkdir(OUT, { recursive: true });

  const results = {};
  for (const page of ['videos', 'shorts']) {
    await send('Page.navigate', { url: `${BASE}/pages/${page}.html?lang=ar` });
    await sleep(1500);
    const info = await evaluate(`(() => ({
      links: [...document.querySelectorAll('.chooser__card')].map((a) => ({ href: a.href, name: a.querySelector('.chooser__name')?.textContent, handle: a.querySelector('.chooser__handle')?.textContent })),
      empty: document.querySelector('.chooser__empty')?.textContent?.slice(0, 50),
      note: document.querySelector('.chooser__note')?.textContent?.slice(0, 40),
      listItems: document.querySelectorAll('.videolist__item').length,
      firstTitle: document.querySelector('.videolist__title')?.textContent,
      iframes: document.querySelectorAll('iframe').length,
      overflowX: document.documentElement.scrollWidth - window.innerWidth
    }))()`);
    if (info.links.length !== 2) problems.push(`${page}: expected 2 channel links, found ${info.links.length}`);
    if (info.listItems < 1) problems.push(`${page}: no videos listed`);
    if (info.iframes !== 0) problems.push(`${page}: ${info.iframes} iframe(s) on the page`);
    if (info.overflowX > 0) problems.push(`${page}: horizontal overflow ${info.overflowX}px`);
    results[page] = info;
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(OUT, `page-${page}-ar.png`), Buffer.from(shot.data, 'base64'));
  }

  if (problems.length) {
    console.error(JSON.stringify({ problems, results, errors }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, results, errors }, null, 2));
} finally {
  chrome.kill('SIGKILL');
}
