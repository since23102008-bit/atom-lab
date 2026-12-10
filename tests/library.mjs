/**
 * Library check: the list renders three articles, each article opens with its
 * body and sources, both languages work, and nothing overflows at 390px.
 * Usage: node tests/library.mjs [base-url]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9341;
const OUT = path.resolve('tests/out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/atomlab-library', '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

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
  for (const lang of ['ar', 'en']) {
    await send('Page.navigate', { url: `${BASE}/pages/library.html?lang=${lang}` });
    await sleep(1400);
    const list = await evaluate(`({
      cards: document.querySelectorAll('.library__card').length,
      titles: [...document.querySelectorAll('.library__title')].map((n) => n.textContent),
      overflowX: document.documentElement.scrollWidth - window.innerWidth
    })`);
    if (list.cards !== 3) problems.push(`${lang}: expected 3 article cards, found ${list.cards}`);
    if (list.overflowX > 0) problems.push(`${lang}: list overflows by ${list.overflowX}px`);
    const shotList = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(OUT, `library-${lang}.png`), Buffer.from(shotList.data, 'base64'));

    const first = await evaluate("document.querySelector('.library__title a').getAttribute('href')");
    await send('Page.navigate', { url: `${BASE}/pages/library.html?lang=${lang}${first}` });
    await sleep(1400);
    const article = await evaluate(`({
      title: document.querySelector('.article__title')?.textContent,
      sections: document.querySelectorAll('.article__heading').length - 1,
      paragraphs: document.querySelectorAll('.article__para').length,
      sources: [...document.querySelectorAll('.article__sources a')].map((a) => a.href),
      overflowX: document.documentElement.scrollWidth - window.innerWidth
    })`);
    if (!article.title) problems.push(`${lang}: article did not render`);
    if (article.paragraphs < 4) problems.push(`${lang}: article body has only ${article.paragraphs} paragraphs`);
    if (article.sources.length < 1) problems.push(`${lang}: article has no sources`);
    if (article.overflowX > 0) problems.push(`${lang}: article overflows by ${article.overflowX}px`);
    results[lang] = { list, article };
    if (lang === 'ar') {
      const shotArticle = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(path.join(OUT, 'library-article-ar.png'), Buffer.from(shotArticle.data, 'base64'));
    }
  }

  if (problems.length) {
    console.error(JSON.stringify({ problems, results, errors }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, results, errors }, null, 2));
} finally {
  chrome.kill('SIGKILL');
}
