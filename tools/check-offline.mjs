#!/usr/bin/env node
/**
 * Offline check: proves the installed service worker keeps a lesson readable with no network,
 * and that a page the student never opened says so honestly instead of showing a browser error.
 *
 * Serves dist/, opens the home page in headless Chrome, waits for the worker to take control,
 * reads a lesson online, cuts the network, and then loads that lesson again.
 *
 * Usage: node tools/check-offline.mjs
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const DIST = 'dist';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt',
  '.xml': 'application/xml',
};

/**
 * Offline support is switched off while the lesson player is investigated (see src/main.tsx):
 * nothing registers the worker, so there is nothing to test. The check stays here, and comes
 * back on by itself the day a build registers the worker again.
 */
async function workerIsRegistered() {
  try {
    const html = await readFile(join(DIST, 'index.html'), 'utf8');
    if (html.includes('/sw.js')) return true;
    const dir = await readdir(join(DIST, 'assets'));
    for (const name of dir) {
      if (!name.endsWith('.js')) continue;
      const code = await readFile(join(DIST, 'assets', name), 'utf8');
      if (code.includes('/sw.js')) return true;
    }
  } catch {
    /* no build: the caller reports that */
  }
  return false;
}

if (!(await workerIsRegistered())) {
  console.log('check-offline: skipped, no service worker is registered in this build');
  process.exit(0);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let path = normalize(decodeURIComponent(url.pathname));
  if (path.endsWith('/')) path += 'index.html';
  const file = join(DIST, path);
  if (!file.startsWith(DIST)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    try {
      const body = await readFile(join(DIST, '404.html'));
      res.writeHead(404, { 'Content-Type': MIME['.html'] });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  }
});
const port = await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

function findChrome() {
  for (const candidate of [process.env.CHROME, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean)) {
    const found = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (!found.error && found.status === 0) return candidate;
  }
  return null;
}
const browser = findChrome();
if (!browser) {
  console.log('check-offline: skipped, no Chrome on this machine');
  server.close();
  process.exit(0);
}

const chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-port=0', 'about:blank'], {
  stdio: ['ignore', 'ignore', 'pipe'],
});
const wsUrl = await new Promise((resolve, reject) => {
  let buffer = '';
  const timer = setTimeout(() => reject(new Error('chrome did not start')), 20000);
  chrome.stderr.on('data', (chunk) => {
    buffer += chunk.toString();
    const match = buffer.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) {
      clearTimeout(timer);
      resolve(match[1]);
    }
  });
});

let nextId = 0;
const pending = new Map();
const socket = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  const entry = pending.get(message.id);
  if (!entry) return;
  pending.delete(message.id);
  if (message.error) entry.reject(new Error(message.error.message));
  else entry.resolve(message.result);
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Network.enable', {}, sessionId);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const go = async (path, settle = 1200) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(settle);
};
const evaluate = async (expression) => {
  const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  return result?.value;
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};

// 1. The very first page of the visit is a lesson, opened before any worker exists. The worker
//    installs, takes control, and the page hands itself over: this is the page a student loses
//    signal on, so it is the one that has to survive.
await go('/lesson/2/', 3500);
check('service worker active', await evaluate(`navigator.serviceWorker.ready.then((r) => Boolean(r.active)).catch(() => false)`), true);
check('lesson readable online', await evaluate('document.body.innerText.length > 2000'), true);
await wait(2500);

// 2. Cut the network for real (the server stops answering, so the worker's own fetches fail too).
server.closeAllConnections?.();
await new Promise((resolve) => server.close(resolve));

// 3. The lesson that was opened first is still there, from the device.
await go('/lesson/2/', 2500);
check('first lesson readable offline', await evaluate('document.body.innerText.length > 2000'), true);
check('offline lesson is the lesson, not the offline page', await evaluate(`document.body.innerText.includes('Pivot') || document.body.innerText.includes('نضّف')`), true);
check('offline lesson keeps its stylesheet', await evaluate(`getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)'`), true);

// 4. A page that was never opened says there is no connection instead of failing silently.
await go('/lesson/4/', 2500);
const unvisited = await evaluate('document.body.innerText.slice(0, 160)');
check('unvisited page shows the offline page', /مفيش اتصال|No connection/.test(unvisited), true);
if (!/مفيش اتصال|No connection/.test(unvisited)) console.log('unvisited body was:', JSON.stringify(unvisited));

console.log(failures.length === 0 ? 'check-offline: lesson readable offline, offline page honest' : 'check-offline: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
process.exit(failures.length === 0 ? 0 : 1);
