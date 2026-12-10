/**
 * ATOM LAB — one-off screenshot helper.
 *
 * Usage: node tests/shot.mjs <url> <width> <height> <outName> [dark|light] [full]
 * Prints console errors and horizontal overflow for the page it shot.
 */

import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [url, width = '360', height = '800', outName = 'shot', scheme = 'dark', full = ''] =
  process.argv.slice(2);
const PORT = 9334;
const OUT = path.resolve('tests/out');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDevtools() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) return true;
    } catch {
      /* not up yet */
    }
    await sleep(200);
  }
  throw new Error('DevTools never came up');
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const chrome = spawn(
    'google-chrome',
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      '--user-data-dir=/tmp/atomlab-shot',
      '--no-first-run',
      '--disable-gpu',
      '--hide-scrollbars',
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  try {
    await waitForDevtools();
    const target = await (
      await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })
    ).json();

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let id = 0;
    const pending = new Map();
    const logs = [];
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message.result ?? message.error);
        pending.delete(message.id);
      } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
        logs.push(message.params.args.map((a) => a.value ?? a.description).join(' '));
      } else if (message.method === 'Runtime.exceptionThrown') {
        logs.push(message.params.exceptionDetails.exception?.description);
      }
    });

    const send = (method, params = {}) =>
      new Promise((resolve) => {
        id += 1;
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-color-scheme', value: scheme }]
    });
    await send('Emulation.setDeviceMetricsOverride', {
      width: Number(width),
      height: Number(height),
      deviceScaleFactor: 2,
      mobile: Number(width) < 800
    });
    await send('Page.navigate', { url });
    await sleep(1600);

    const metrics = await send('Runtime.evaluate', {
      expression:
        '({overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, height: document.documentElement.scrollHeight, dir: document.documentElement.dir})',
      returnByValue: true
    });

    if (full === 'full') {
      // Grow the viewport to the whole document, then shoot: the reliable way
      // to get a full-page PNG without a clip/scale mismatch.
      await send('Emulation.setDeviceMetricsOverride', {
        width: Number(width),
        height: Math.ceil(metrics.result.value.height),
        deviceScaleFactor: 2,
        mobile: Number(width) < 800
      });
      await sleep(400);
    }

    const shot = await send('Page.captureScreenshot', { format: 'png' });

    await writeFile(path.join(OUT, `${outName}.png`), Buffer.from(shot.data, 'base64'));
    console.log(
      JSON.stringify(
        { out: path.join(OUT, `${outName}.png`), ...metrics.result.value, consoleErrors: logs },
        null,
        2
      )
    );
  } finally {
    chrome.kill('SIGKILL');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
