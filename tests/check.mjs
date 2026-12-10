/**
 * ATOM LAB — Stage 1 checks.
 *
 * Drives headless Chrome over the DevTools protocol (no npm dependencies):
 *   - console errors, uncaught exceptions, failed requests and 4xx/5xx assets
 *   - horizontal overflow at 360px and 1280px
 *   - lang/dir applied for ar and en, no untranslated keys left in the DOM
 *   - every internal link resolves (HTTP 200)
 *   - homepage transfer weight against the 500KB budget
 *   - screenshots for visual review
 *
 * Usage: node tests/check.mjs [baseUrl]
 */

import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.argv[2] || 'http://127.0.0.1:8080').replace(/\/$/, '');
const PORT = 9333;
const OUT = path.resolve('tests/out');
const CHROME = process.env.CHROME || 'google-chrome';

const CASES = [
  { name: 'home-ar-360-dark', url: `${BASE}/?lang=ar`, width: 360, height: 800, mobile: true, scheme: 'dark' },
  { name: 'home-ar-1280-dark', url: `${BASE}/?lang=ar`, width: 1280, height: 900, mobile: false, scheme: 'dark' },
  { name: 'home-en-360-dark', url: `${BASE}/?lang=en`, width: 360, height: 800, mobile: true, scheme: 'dark' },
  { name: 'home-en-1280-dark', url: `${BASE}/?lang=en`, width: 1280, height: 900, mobile: false, scheme: 'dark' },
  { name: 'home-ar-360-light', url: `${BASE}/?lang=ar`, width: 360, height: 800, mobile: true, scheme: 'light' },
  { name: 'home-en-1280-light', url: `${BASE}/?lang=en`, width: 1280, height: 900, mobile: false, scheme: 'light' },
  { name: 'games-ar-360', url: `${BASE}/pages/games.html?lang=ar`, width: 360, height: 800, mobile: true },
  { name: 'social-en-360', url: `${BASE}/pages/social.html?lang=en`, width: 360, height: 800, mobile: true },
  { name: 'privacy-ar-360', url: `${BASE}/pages/privacy.html?lang=ar`, width: 360, height: 800, mobile: true },
  { name: 'notfound-360', url: `${BASE}/404.html?lang=ar`, width: 360, height: 800, mobile: true }
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDevtools() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) return (await response.json()).webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint never came up');
}

async function openTarget(url) {
  const response = await fetch(
    `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`,
    { method: 'PUT' }
  );
  if (!response.ok) throw new Error(`Could not open target: ${response.status}`);
  return response.json();
}

class Client {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(`${message.error.message} (${message.error.code})`));
        else resolve(message.result);
      } else if (message.method) {
        this.events.push(message);
      }
    });
  }

  send(method, params = {}) {
    this.id += 1;
    const id = this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`Timeout: ${method}`));
        }
      }, 30000);
    });
  }

  clearEvents() {
    this.events = [];
  }
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.addEventListener('open', () => resolve(new Client(ws)));
    ws.addEventListener('error', () => reject(new Error('DevTools socket failed')));
  });
}

const EVALUATE = `(() => {
  const root = document.documentElement;
  const keyPattern = /^[a-z][a-zA-Z0-9]*(\\.[a-zA-Z0-9]+)+$/;
  const untranslated = [...document.querySelectorAll('[data-i18n]')]
    .filter((el) => el.tagName !== 'TITLE' && keyPattern.test(el.textContent.trim()))
    .map((el) => el.dataset.i18n);
  return {
    lang: root.lang,
    dir: root.dir,
    title: document.title,
    h1: (document.querySelector('h1') || {}).textContent?.trim() || '',
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
    overflow: root.scrollWidth - root.clientWidth,
    untranslated,
    emptyStates: [...document.querySelectorAll('.empty')].filter((el) => !el.hidden).length,
    navLabels: [...document.querySelectorAll('.nav__link')].map((a) => a.textContent.trim()),
    brokenImages: [...document.images]
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.currentSrc || img.src),
    socialLinks: [...document.querySelectorAll('.social-link')].map((a) => a.href),
    ready: Boolean(document.querySelector('.site-header .brand'))
  };
})()`;

const LINKS = `[...document.querySelectorAll('a[href]')].map((a) => a.href)`;

async function runCase(client, testCase) {
  client.clearEvents();
  await client.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: testCase.scheme || 'dark' }]
  });
  await client.send('Emulation.setDeviceMetricsOverride', {
    width: testCase.width,
    height: testCase.height,
    deviceScaleFactor: 1,
    mobile: testCase.mobile
  });
  await client.send('Page.navigate', { url: testCase.url });
  await sleep(1400);

  const evaluated = await client.send('Runtime.evaluate', {
    expression: EVALUATE,
    returnByValue: true
  });

  const shot = await client.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false
  });
  await writeFile(path.join(OUT, `${testCase.name}.png`), Buffer.from(shot.data, 'base64'));

  const linksResult = await client.send('Runtime.evaluate', {
    expression: LINKS,
    returnByValue: true
  });

  const consoleErrors = [];
  const failedRequests = [];
  const badResponses = [];
  let transferred = 0;

  for (const event of client.events) {
    if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') {
      consoleErrors.push(
        event.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')
      );
    }
    if (event.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(
        event.params.exceptionDetails.exception?.description ||
          event.params.exceptionDetails.text
      );
    }
    if (event.method === 'Log.entryAdded' && event.params.entry.level === 'error') {
      consoleErrors.push(event.params.entry.text);
    }
    if (event.method === 'Network.loadingFailed' && !event.params.canceled) {
      failedRequests.push(`${event.params.errorText} ${event.params.type}`);
    }
    if (event.method === 'Network.responseReceived') {
      const { status, url } = event.params.response;
      if (status >= 400) badResponses.push(`${status} ${url}`);
    }
    if (event.method === 'Network.loadingFinished') {
      transferred += event.params.encodedDataLength || 0;
    }
  }

  return {
    name: testCase.name,
    url: testCase.url,
    width: testCase.width,
    ...evaluated.result.value,
    consoleErrors,
    failedRequests,
    badResponses,
    transferredKB: Math.round(transferred / 1024),
    links: linksResult.result.value || []
  };
}

async function main() {
  await mkdir(OUT, { recursive: true });

  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      '--user-data-dir=/tmp/atomlab-cdp',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  try {
    await waitForDevtools();
    const target = await openTarget('about:blank');
    const client = await connect(target.webSocketDebuggerUrl);

    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Log.enable');
    await client.send('Network.enable');
    await client.send('Network.setCacheDisabled', { cacheDisabled: true });

    const results = [];
    for (const testCase of CASES) {
      results.push(await runCase(client, testCase));
    }

    // Internal link check across every page in the results.
    const origin = new URL(BASE).origin;
    const internal = new Set();
    results.forEach((result) => {
      result.links
        .filter((href) => href.startsWith(origin) || href.startsWith(BASE))
        .forEach((href) => internal.add(href.split('#')[0]));
    });

    const linkChecks = [];
    for (const href of internal) {
      try {
        const response = await fetch(href, { redirect: 'follow' });
        linkChecks.push({ href, status: response.status });
      } catch (error) {
        linkChecks.push({ href, status: 0, error: String(error) });
      }
    }

    const broken = linkChecks.filter((check) => check.status !== 200);
    const summary = {
      cases: results,
      linkChecks: linkChecks.length,
      brokenLinks: broken,
      overflowFailures: results.filter((result) => result.overflow > 0).map((r) => r.name),
      untranslatedFailures: results
        .filter((result) => result.untranslated.length)
        .map((r) => ({ name: r.name, keys: r.untranslated })),
      consoleFailures: results
        .filter((r) => r.consoleErrors.length || r.failedRequests.length || r.badResponses.length)
        .map((r) => ({
          name: r.name,
          consoleErrors: r.consoleErrors,
          failedRequests: r.failedRequests,
          badResponses: r.badResponses
        })),
      homeTransferKB: results.find((r) => r.name === 'home-ar-1280-dark')?.transferredKB
    };

    await writeFile(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    chrome.kill('SIGKILL');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
