#!/usr/bin/env node
/**
 * Player check: pressing play on a lesson must always end with a video on screen.
 *
 * It opens a lesson, presses the play button, and fails the build when no frame appears in the
 * player box. That is the promise the fallback makes: when YouTube's API will not build a player
 * (a blocked script, a widget that never loads), the lesson still shows the video in a plain
 * embed instead of a dead black box.
 *
 * Usage: node tools/check-player.mjs
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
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
  console.log('check-player: skipped, no Chrome on this machine');
  server.close();
  process.exit(0);
}

const chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=0', 'about:blank'], {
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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const evaluate = async (expression) => {
  const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  return result?.value;
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};

// A YouTube lesson, in Arabic and in English.
for (const path of ['/lesson/1/', '/en/lesson/1/']) {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(1200);
  const pressed = await evaluate(`(() => { const b = document.querySelector('.lvplay'); if (!b) return false; b.click(); return true; })()`);
  check(`${path} has a play button`, pressed, true);
  await wait(7000);
  const frame = await evaluate(
    `(() => { const f = document.querySelector('.lvframe iframe, .lvbox iframe'); return f ? f.src : ''; })()`,
  );
  check(`${path} shows a video after play`, /youtube(-nocookie)?\.com\/embed\//.test(frame), true);
  const failedBox = await evaluate(`!!document.querySelector('.lvfail')`);
  check(`${path} is not left on a failure box`, failedBox, false);
}

console.log(failures.length === 0 ? 'check-player: pressing play always ends with a video' : 'check-player: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 ? 0 : 1);
