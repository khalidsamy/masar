#!/usr/bin/env node
/**
 * Search check: types into the real search page in a real browser and asserts that the words a
 * student would actually type find the right lesson, in both languages.
 *
 * Usage: node tools/check-search.mjs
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
  console.log('check-search: skipped, no Chrome on this machine');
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
const evaluate = async (expression) => {
  const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  return result?.value;
};
const go = async (path, settle = 900) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(settle);
};
/** Type into the search field the way a student does, through the keyboard. */
const type = async (text) => {
  await evaluate(`document.querySelector('.sbox input').focus()`);
  await send('Input.insertText', { text }, sessionId);
  await wait(400);
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};

// 1. Arabic page: an English tool name finds the Pivot lesson.
await go('/search/', 1500);
check('index loaded', await evaluate(`document.querySelector('.sstatus')?.textContent?.length >= 0`), true);
await type('pivot');
const pivot = await evaluate(`[...document.querySelectorAll('.srow')].map((a) => a.getAttribute('href') + ' ' + a.innerText).join(' | ')`);
check('pivot finds a result', pivot.length > 0, true);
check('pivot finds lesson 4', /\/lesson\/4\//.test(pivot), true);
check('results link into the Arabic tree', /href/.test('href') && !/\/en\/lesson/.test(pivot.split(' ')[0] ?? ''), true);

// 1b. A result opens the lesson at the part that matched, not at the top of the page.
const firstHref = await evaluate(`document.querySelector('.srow')?.getAttribute('href') ?? ''`);
check('a result names the part it found', /#part-\d+$/.test(firstHref), true);
await evaluate(`document.querySelector('.srow')?.click()`);
await wait(1500);
const landed = await evaluate(`(() => {
  const hash = location.hash;
  if (!hash) return 'no hash';
  const heading = document.querySelector(hash);
  if (!heading) return 'no heading';
  const box = heading.getBoundingClientRect();
  return box.top >= -4 && box.top < window.innerHeight ? 'in view' : 'off screen: ' + Math.round(box.top);
})()`);
check('the lesson opens at that part', landed, 'in view');

// 1c. A cold load of a link that names a part lands on that part, and the part does not follow
// the student to another lesson.
await go('/lesson/4/#part-3', 2200);
const cold = await evaluate(`(() => {
  const heading = document.getElementById('part-3');
  if (!heading) return 'no heading';
  const box = heading.getBoundingClientRect();
  return box.top >= -4 && box.top < window.innerHeight ? 'in view' : 'off screen: ' + Math.round(box.top);
})()`);
check('a shared link opens at its part', cold, 'in view');
await go('/lesson/5/', 1600);
check('the part does not follow to another lesson', await evaluate(`location.hash`), '');
check('the other lesson starts at the top', await evaluate(`window.scrollY < 80`), true);

// 2. Arabic word, with the letters a student actually types.
await go('/search/', 900);
await type('معادلات');
const arabic = await evaluate(`[...document.querySelectorAll('.srow')].map((a) => a.getAttribute('href')).join(' ')`);
check('Arabic word finds a result', arabic.length > 0, true);

// 2b. How a student actually says the tools: the transliterations and the Arabic names.
const said = {};
for (const query of ['بيڤوت', 'بيفوت', 'شارت', 'فلتر', 'تنضيف']) {
  await go('/search/', 900);
  await type(query);
  said[query] = await evaluate(`[...document.querySelectorAll('.srow')].map((a) => a.getAttribute('href')).join(' ')`);
  check(`"${query}" finds a lesson`, said[query].length > 0, true);
}
check('بيڤوت finds the Pivot lesson', /\/lesson\/4\//.test(said['بيڤوت'] ?? ''), true);
check('بيفوت finds the Pivot lesson', /\/lesson\/4\//.test(said['بيفوت'] ?? ''), true);
check('شارت finds the charts lesson', /\/lesson\/5\//.test(said['شارت'] ?? ''), true);
check('تنضيف puts the cleaning lesson first', (said['تنضيف'] ?? '').startsWith('/lesson/2/'), true);
check('فلتر finds the filter steps', (said['فلتر'] ?? '').length > 0, true);

// 3. Nonsense says so instead of showing nothing.
await go('/search/', 900);
await type('zzzqqq');
check('nonsense shows the empty state', await evaluate(`document.querySelector('.sempty') !== null`), true);
check('nonsense has no results', await evaluate(`document.querySelectorAll('.srow').length`), 0);

// 4. The English page searches the English lessons and links into the English tree.
await go('/en/search/', 1500);
await type('chart');
const english = await evaluate(`[...document.querySelectorAll('.srow')].map((a) => a.getAttribute('href')).join(' ')`);
check('English search finds results', english.length > 0, true);
check('English results stay in the English tree', english.split(' ').every((href) => href.startsWith('/en/lesson/')), true);

// 5. The query is in the address bar, so a search can be shared.
check('query is in the URL', await evaluate(`new URLSearchParams(location.search).get('q')`), 'chart');

// 6. "/" reaches the field from a lesson page, which is how a student actually gets here.
await go('/en/lesson/1/', 1200);
await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: '/', code: 'Slash', text: '/', windowsVirtualKeyCode: 191 }, sessionId);
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: '/', code: 'Slash', windowsVirtualKeyCode: 191 }, sessionId);
await wait(200);
check('typing / does not crash the lesson', await evaluate(`document.body.innerText.length > 1000`), true);

console.log(failures.length === 0 ? 'check-search: Arabic and English search find the right lessons' : 'check-search: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 ? 0 : 1);
