#!/usr/bin/env node
/**
 * Helper check: a student asks the lesson helper a question, with the AI worker answering, failing,
 * and out of quota. In every case the page must answer with something they can act on, and when the
 * answer is about this lesson it must point at the part of the page that covers it and take them
 * there.
 *
 * The AI worker is intercepted, so the check never spends the free quota and never depends on the
 * network. Usage: node tools/check-helper.mjs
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
  console.log('check-helper: skipped, no Chrome on this machine');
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

/** What the AI worker answers next: a real answer, a failure, or the daily cap. */
let mock = { status: 200, body: '{"answer":"ok"}' };
let intercepted = 0;

const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message));
    else entry.resolve(message.result);
    return;
  }
  if (message.method === 'Fetch.requestPaused') {
    const { requestId, request } = message.params;
    intercepted += 1;
    // The browser asks permission before the real request. A preflight must succeed even when the
    // answer under test is a failure, or the page never gets to send anything.
    const isPreflight = request?.method === 'OPTIONS';
    void send('Fetch.fulfillRequest', {
      requestId,
      responseCode: isPreflight ? 204 : mock.status,
      responseHeaders: [
        { name: 'Content-Type', value: 'application/json' },
        { name: 'Access-Control-Allow-Origin', value: '*' },
        { name: 'Access-Control-Allow-Headers', value: 'content-type' },
        { name: 'Access-Control-Allow-Methods', value: 'POST, OPTIONS' },
      ],
      body: Buffer.from(isPreflight ? '' : mock.body, 'utf8').toString('base64'),
    }, sessionId).catch(() => {});
  }
});

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });

await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Fetch.enable', { patterns: [{ urlPattern: '*masar-ai*' }] }, sessionId);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const evaluate = async (expression) => {
  const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  return result?.value;
};
const go = async (path, settle = 1200) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(settle);
};
/** A page with no chat history: a student who has never asked anything on this device. */
const fresh = async (path) => {
  await go(path, 1400);
  await evaluate(`localStorage.clear()`);
  await go(path, 1400);
};

/** Open the helper and ask a question the way a student does: open, type, send. */
const ask = async (question) => {
  await evaluate(`document.querySelector('.aifab')?.click()`);
  await wait(250);
  await evaluate(`(() => {
    const box = document.querySelector('.aiwin textarea');
    if (!box) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(box, ${JSON.stringify(question)});
    box.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await wait(120);
  await evaluate(`document.querySelector('.aiwin .aisend')?.click()`);
  await wait(700);
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};
const lastBot = `(() => {
  const all = [...document.querySelectorAll('.aiwin .aim.bot')];
  return all.length ? all[all.length - 1].innerText : '';
})()`;
const lastSection = `(() => {
  const all = [...document.querySelectorAll('.aiwin .aisec')];
  return all.length ? all[all.length - 1].innerText : '';
})()`;

// 0. Every lesson opens with its own contents, and every line of it lands on a heading.
await fresh('/lesson/1/');
const toc = await evaluate(`(() => {
  const links = [...document.querySelectorAll('.ltoc a')];
  const heads = [...document.querySelectorAll('#sec-learn h2')];
  const missing = links.filter((a) => !document.querySelector(a.getAttribute('href'))).length;
  return JSON.stringify({ links: links.length, heads: heads.length, missing });
})()`);
const tocData = JSON.parse(toc);
check('the lesson has a table of contents', tocData.links > 2, true);
check('every heading is listed', tocData.links, tocData.heads);
check('every line of it lands somewhere', tocData.missing, 0);

// 1. The daily cap: the helper answers from the lesson instead of saying try tomorrow.
mock = { status: 429, body: '{"error":"daily_limit"}' };
await fresh('/lesson/1/');
await ask('إزاي أثبّت الصف الأول؟');
const cappedText = await evaluate(lastBot);
const cappedSection = await evaluate(lastSection);
check('the cap does not leave a dead end', /مش متاح|جرّب بكرة/.test(cappedText), true);
check('the cap answers from the lesson', cappedText.length > 120, true);
check('the cap names the part of the lesson', /ثبّت|جدول/.test(cappedSection), true);

// 2. Clicking that line opens the lesson at that heading.
const landed = await evaluate(`(() => {
  const button = document.querySelector('.aiwin .aisec');
  if (!button) return 'no button';
  button.click();
  return 'clicked';
})()`);
check('the part of the lesson is clickable', landed, 'clicked');
await wait(700);
const shown = await evaluate(`(() => {
  const heading = [...document.querySelectorAll('#sec-learn h2')].find((h) => h.classList.contains('h-flash'));
  if (!heading) return 'none';
  const box = heading.getBoundingClientRect();
  return box.top >= -4 && box.top < window.innerHeight;
})()`);
check('the lesson opens at that heading', shown, true);
check('the helper steps out of the way', await evaluate(`document.querySelector('.aiwin') === null`), true);

// 3. A real answer still names the part of the lesson it is about.
mock = { status: 200, body: JSON.stringify({ answer: 'Freeze the top row from View.', videos: [] }) };
await fresh('/en/lesson/1/');
await ask('how do I freeze the top row');
check('a real answer is shown', /Freeze the top row/.test(await evaluate(lastBot)), true);
check('a real answer points at the lesson', /freeze/i.test(await evaluate(lastSection)), true);

// 3b. How a student writes the words: a prefixed Arabic word and a plural English one.
mock = { status: 200, body: JSON.stringify({ answer: 'ok', videos: [] }) };
await fresh('/lesson/1/');
await ask('بالجدول أعمل إيه؟');
check('a prefixed Arabic word finds its part', (await evaluate(lastSection)).length > 0, true);

await fresh('/en/lesson/1/');
await ask('how many rows are there');
check('a plural English word finds its part', (await evaluate(lastSection)).length > 0, true);

// 3c. The word a student says, not the word the lesson writes: أفلتر must find the Filter step,
// not the Sort step that mentions the filter arrow.
mock = { status: 200, body: JSON.stringify({ answer: 'ok', videos: [] }) };
await fresh('/lesson/1/');
await ask('إزاي أفلتر على نوع معين؟');
const filterPart = await evaluate(lastSection);
check('a said word finds the right step', /filter|فلتر/i.test(filterPart), true);
check('a said word does not land on sort', /sort|ترتيب/i.test(filterPart), false);

// 3d. One passing mention is not an answer: Creed appears only inside the Sort step's result line.
mock = { status: 200, body: JSON.stringify({ answer: 'ok', videos: [] }) };
await fresh('/en/lesson/1/');
await ask('Creed');
check('one passing mention is not a pointer', await evaluate(lastSection), '');

// 4. A question the lesson says nothing about is not answered with a wrong part of the page.
mock = { status: 429, body: '{"error":"daily_limit"}' };
await fresh('/lesson/1/');
await ask('zzzqqq wibble');
check('nothing in the lesson means no pointer', await evaluate(lastSection), '');
check('nothing in the lesson still says why', /جرّب بكرة/.test(await evaluate(lastBot)), true);
check('the worker was actually asked', intercepted > 0, true);

console.log(failures.length === 0
  ? 'check-helper: the helper answers from the lesson and points at it, even when the AI is down'
  : 'check-helper: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 ? 0 : 1);
