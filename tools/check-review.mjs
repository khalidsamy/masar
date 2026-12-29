#!/usr/bin/env node
/**
 * Review check: the mixed review page draws its questions from the lessons and scores them.
 *
 * The page builds its set in the browser (it depends on what the student has finished), so the
 * only honest way to check it is to press Start in a real browser and answer the questions.
 * Usage: node tools/check-review.mjs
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
  console.log('check-review: skipped, no Chrome on this machine');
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
const go = async (path, settle = 1200) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(settle);
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};

for (const [path, startLabel, scorePattern] of [
  ['/review/', 'مراجعة', /النتيجة/],
  ['/en/review/', 'review', /Score/],
]) {
  await go(path, 1500);
  const intro = await evaluate(`document.querySelector('#review-start') !== null`);
  check(`${path} shows the intro`, intro, true);

  const started = await evaluate(`(() => {
    const button = [...document.querySelectorAll('#review-start button')][0];
    if (!button) return 'no button';
    button.click();
    return 'clicked';
  })()`);
  check(`${path} starts`, started, 'clicked');
  await wait(500);

  const count = await evaluate(`document.querySelectorAll('#review-questions .q').length`);
  check(`${path} asks ten questions`, count, 10);

  const lessons = await evaluate(`new Set([...document.querySelectorAll('#review-questions .qsrc')].map((el) => el.textContent.trim())).size`);
  check(`${path} draws on several lessons`, lessons >= 3, true);

  const answered = await evaluate(`(() => {
    let n = 0;
    for (const block of document.querySelectorAll('#review-questions .q')) {
      const first = block.querySelector('.opt input');
      const confirm = [...block.querySelectorAll('button')].find((b) => b.textContent && !b.disabled);
      if (!first) continue;
      first.click();
      const check = [...block.querySelectorAll('button')].find((b) => !b.disabled);
      if (check) check.click();
      n += check ? 1 : 0;
    }
    return n;
  })()`);
  check(`${path} every question can be answered`, answered, 10);
  await wait(400);

  const score = await evaluate(`document.querySelector('#review-score .lscore')?.innerText ?? ''`);
  check(`${path} scores the set`, scorePattern.test(score), true);
  const digits = (score.match(/\d+/g) ?? []).map(Number);
  check(`${path} counts out of ten`, digits.includes(10) && digits.some((n) => n <= 10), true);

  const again = await evaluate(`[...document.querySelectorAll('#review-score button')].length > 0`);
  check(`${path} offers a new set`, again, true);
}

// 2a. The score is remembered on this device and the profile shows it.
await go('/review/', 1500);
await evaluate(`[...document.querySelectorAll('#review-start button')][0]?.click()`);
await wait(400);
await evaluate(`(() => {
  for (const block of document.querySelectorAll('#review-questions .q')) {
    const first = block.querySelector('.opt input');
    if (first) first.click();
    const check = [...block.querySelectorAll('button')].find((b) => !b.disabled);
    if (check) check.click();
  }
  return true;
})()`);
await wait(400);
const stored = await evaluate(`localStorage.getItem('m_review_log')`);
check('the score is remembered', /"ok":\d+,"n":10/.test(stored ?? ''), true);
await go('/me/', 1500);
const profile = await evaluate(`document.querySelector('#qrvh') !== null && /آخر مراجعة|Last review/.test(document.body.innerText)`);
check('the profile shows the last review', profile, true);

// 2b. A keyboard user arrows down the options before confirming: nothing locks on the way.
await go('/review/', 1500);
await evaluate(`[...document.querySelectorAll('#review-start button')][0]?.click()`);
await wait(400);
await evaluate(`document.querySelectorAll('#review-questions .q')[0].querySelector('.opt input').focus()`);
for (let i = 0; i < 2; i += 1) {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 }, sessionId);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 }, sessionId);
  await wait(120);
}
const keyboard = await evaluate(`(() => {
  const block = document.querySelectorAll('#review-questions .q')[0];
  const inputs = [...block.querySelectorAll('.opt input')];
  return JSON.stringify({
    thirdSelected: inputs[2] ? inputs[2].checked : false,
    feedbackShown: block.querySelector('.fb') !== null,
    confirmEnabled: [...block.querySelectorAll('button')].some((b) => !b.disabled),
  });
})()`);
const kb = JSON.parse(keyboard);
check('arrow keys reach the third option', kb.thirdSelected, true);
check('arrowing does not lock an answer', kb.feedbackShown, false);
check('the answer is confirmed on purpose', kb.confirmEnabled, true);

// 3. A student who finished two lessons meets those two first.
await go('/en/review/', 1500);
const seeded = await evaluate(`(() => {
  const prog = { done: { l1: true, l2: true }, q: {}, xp: 0, sk: {}, act: {}, rd: {}, dg: {}, dz: {}, dl: {} };
  localStorage.setItem('m_prog', JSON.stringify(prog));
  return 'seeded';
})()`);
check('progress can be seeded', seeded, 'seeded');
await go('/en/review/', 1500);
await evaluate(`[...document.querySelectorAll('#review-start button')][0]?.click()`);
await wait(500);
const firstTwo = await evaluate(`[...document.querySelectorAll('#review-questions .qsrc')].slice(0, 2).map((el) => el.textContent.trim()).join(' | ')`);
check('finished lessons come first', /open the data/i.test(firstTwo) && /clean/i.test(firstTwo), true);
await evaluate(`localStorage.clear()`);

console.log(failures.length === 0
  ? 'check-review: the review page draws ten questions from several lessons and scores them, in both languages'
  : 'check-review: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 ? 0 : 1);
