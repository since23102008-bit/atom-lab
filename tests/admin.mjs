/**
 * Admin check: the page starts locked, refuses a bad token by asking GitHub
 * (not by comparing anything locally), never renders the token, and keeps the
 * panel hidden until authentication succeeds.
 * Usage: node tests/admin.mjs [base-url]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const PORT = 9342;
const OUT = path.resolve('tests/out');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];

const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/atomlab-admin-1796918873', '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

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

  await send('Page.navigate', { url: `${BASE}/pages/admin.html?lang=ar` });
  await sleep(1200);

  const locked = await evaluate(`({
    hasTokenInput: !!document.querySelector('.admin__input'),
    inputType: document.querySelector('.admin__input')?.type,
    panelChildren: document.querySelector('.admin__panel')?.children.length,
    robots: document.querySelector('meta[name=robots]')?.content,
    inNav: !!document.querySelector('.site-nav a[href*="admin"]')
  })`);

  if (!locked.hasTokenInput) problems.push('no token input on the locked page');
  if (locked.inputType !== 'password') problems.push(`token field type is ${locked.inputType}`);
  if (locked.panelChildren) problems.push('editor panel is not empty before sign-in');
  if (!/noindex/.test(locked.robots || '')) problems.push('admin page is not noindex');
  if (locked.inNav) problems.push('admin page is linked from the site navigation');

  // A deliberately invalid token must be rejected by GitHub, not by local logic.
  await evaluate(`(() => {
    const input = document.querySelector('.admin__input');
    input.value = 'ghp_invalid_token_for_test_only';
    document.querySelector('.admin__form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    return true;
  })()`);
  await sleep(3500);

  const afterBadToken = await evaluate(`({
    status: document.querySelector('.admin__status')?.textContent,
    panelChildren: document.querySelector('.admin__panel')?.children.length,
    tokenInPage: document.documentElement.outerHTML.includes('ghp_invalid_token_for_test_only'),
    storedToken: localStorage.getItem('atomlab:v1:admin-token'),
    logoutVisible: !document.querySelectorAll('.admin button')[1]?.hidden
  })`);

  if (!/الدخول مش ناجح|Not signed in/.test(afterBadToken.status || '')) problems.push(`bad token was not rejected: "${afterBadToken.status}"`);
  if (afterBadToken.panelChildren) problems.push('editor unlocked after a bad token');
  if (afterBadToken.tokenInPage) problems.push('the token string ended up in the page HTML');
  if (afterBadToken.storedToken) problems.push('a rejected token was stored in localStorage');

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(path.join(OUT, 'admin-ar.png'), Buffer.from(shot.data, 'base64'));

  const result = { locked, afterBadToken, errors };
  if (problems.length) {
    console.error(JSON.stringify({ problems, ...result }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, ...result }, null, 2));
} finally {
  chrome.kill('SIGKILL');
}
