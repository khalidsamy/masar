#!/usr/bin/env node
/**
 * Smoke test for the language switch and the English link tree, in a real headless Chrome.
 * Serves dist/, opens /en/course/, clicks the header language chip, and checks that the
 * visitor really lands on the Arabic twin (and back), plus that internal links on an English
 * page stay in the English tree.
 *
 * Usage: node tools/check-lang.mjs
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
  console.log('check-lang: skipped, no Chrome on this machine');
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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const go = async (path) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(900);
};
const evaluate = async (expression) => {
  const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  return result?.value;
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};

// 1. An English page opens in English, and its internal links point into the English tree.
await go('/en/course/');
check('EN page lang', await evaluate('document.documentElement.lang'), 'en');
check('EN page dir', await evaluate('document.documentElement.dir'), 'ltr');
check('EN nav link', await evaluate(`document.querySelector('nav a[href^="/en/course"]') !== null`), true);

// 2. The language chip takes the visitor to the Arabic twin, with JavaScript, and the page
//    really becomes Arabic rather than only changing its address.
await evaluate(`document.querySelector('a.chip[hreflang]').click()`);
await wait(700);
check('switch EN -> AR path', await evaluate('location.pathname'), '/course/');
check('switch EN -> AR lang', await evaluate('document.documentElement.lang'), 'ar');
check('switch EN -> AR title', await evaluate(`document.title.includes('مسار')`), true);

// 3. And back again.
await evaluate(`document.querySelector('a.chip[hreflang]').click()`);
await wait(700);
check('switch AR -> EN path', await evaluate('location.pathname'), '/en/course/');
check('switch AR -> EN lang', await evaluate('document.documentElement.lang'), 'en');

// 4. A lesson link from an English page opens the English lesson, with its English body.
await evaluate(`document.querySelector('a[href^="/en/lesson/1"]').click()`);
await wait(1200);
check('EN lesson path', await evaluate('location.pathname'), '/en/lesson/1/');
check('EN lesson body', await evaluate(`document.body.innerText.includes('Open the data') || document.body.innerText.includes('Lesson 1')`), true);
const strays = await evaluate(`[...document.querySelectorAll('a[href^="/"]')].filter(a=>!a.hasAttribute('hreflang')).map(a=>a.getAttribute('href')).filter(h=>!h.startsWith('/en/')&&!/^\\/(data|brand|fonts|media|assets)\\//.test(h))`);
check('EN lesson links stay English', JSON.stringify(strays), '[]');

// 5. A direct load of an English lesson URL also renders English, without a click.
await go('/en/lesson/3/');
check('direct EN lesson lang', await evaluate('document.documentElement.lang'), 'en');
check('direct EN lesson body', await evaluate(`document.body.innerText.length > 2000`), true);

// 6. Keyboard and screen-reader behaviour on a route change: the first Tab reaches the skip
//    link, and a click on a lesson moves the focus to the new page and announces its title.
await go('/en/course/');
await evaluate('document.body.focus()');
await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }, sessionId);
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }, sessionId);
await wait(200);
check('first Tab reaches the skip link', await evaluate(`document.activeElement && document.activeElement.classList.contains('skip')`), true);
await evaluate(`document.querySelector('a[href^="/en/lesson/1"]').click()`);
await wait(1200);
check('focus moves to the new page', await evaluate(`document.activeElement && document.activeElement.id === 'app'`), true);
check('the new page is announced', await evaluate(`(document.querySelector('[role="status"][aria-live]')?.textContent ?? '').length > 3`), true);

// 7. The Arabic site is untouched: an Arabic page stays Arabic and links into Arabic.
await go('/course/');
check('AR page lang', await evaluate('document.documentElement.lang'), 'ar');
check('AR nav link', await evaluate(`document.querySelector('nav a[href="/course/"]') !== null`), true);

console.log(failures.length === 0 ? 'check-lang: switch and English tree clean' : 'check-lang: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 ? 0 : 1);
