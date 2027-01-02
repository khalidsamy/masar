#!/usr/bin/env node
/**
 * Next-lesson check: a student who has marked a lesson done is offered the next lesson at the end of
 * the page and lands on it, and the last lesson offers no next lesson at all.
 *
 * Usage: node tools/check-next.mjs
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const DIST = 'dist';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.mp4': 'video/mp4',
  '.vtt': 'text/vtt', '.xml': 'application/xml',
};
const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let path = normalize(decodeURIComponent(url.pathname));
  if (path.endsWith('/')) path += 'index.html';
  const file = join(DIST, path);
  if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404).end(); }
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
if (!browser) { console.log('check-next: skipped, no Chrome on this machine'); server.close(); process.exit(0); }

const chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((resolve, reject) => {
  let buffer = '';
  const timer = setTimeout(() => reject(new Error('chrome did not start')), 20000);
  chrome.stderr.on('data', (chunk) => {
    buffer += chunk.toString();
    const match = buffer.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) { clearTimeout(timer); resolve(match[1]); }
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
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (exceptionDetails) throw new Error('page script failed: ' + (exceptionDetails.exception?.description ?? exceptionDetails.text));
  return result?.value;
};
const go = async (path, settle = 1800) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(settle);
};

/** Mark a lesson done the way the page does, before the lesson page reads its progress. */
const markDone = async (lessonId) => {
  await go('/');
  await evaluate(`localStorage.setItem('m_prog', JSON.stringify({ done: { ${lessonId}: true } }))`);
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};

for (const [tree, lessonPath, nextPath, lastPath, nextLabel, allLabel] of [
  ['ar', '/lesson/1/', '/lesson/2/', '/lesson/6/', 'الدرس الجاي', 'كل الدروس'],
  ['en', '/en/lesson/1/', '/en/lesson/2/', '/en/lesson/6/', 'Next lesson', 'All lessons'],
]) {
  await markDone('l1');
  await go(lessonPath, 2600);
  const sourcesTab = await evaluate(`(() => {
    const tab = [...document.querySelectorAll('.ltab')].find((el) => el.textContent.trim().startsWith(${JSON.stringify(tree === 'ar' ? 'مصادر' : 'Sources')}));
    if (!tab) return null;
    tab.click();
    return true;
  })()`);
  check(`${tree} the lesson has a sources tab`, sourcesTab, true);
  await wait(900);
  const card = await evaluate(`(() => {
    const buttons = [...document.querySelectorAll('.lnext .btn')];
    const next = buttons.find((el) => el.textContent.includes(${JSON.stringify(nextLabel)}));
    const all = [...document.querySelectorAll('.lnext a.btn')].find((el) => el.textContent.includes(${JSON.stringify(allLabel)}));
    return JSON.stringify({ hasNext: Boolean(next), hasAll: Boolean(all), label: next ? next.textContent.trim().slice(0, 60) : '' });
  })()`);
  const shown = JSON.parse(card);
  check(`${tree} a finished lesson offers the next one`, shown.hasNext, true);
  check(`${tree} the course list stays reachable`, shown.hasAll, true);
  const landed = await evaluate(`(() => {
    const next = [...document.querySelectorAll('.lnext .btn')].find((el) => el.textContent.includes(${JSON.stringify(nextLabel)}));
    if (!next) return '';
    next.click();
    return 'clicked';
  })()`);
  check(`${tree} the next-lesson button is clickable`, landed, 'clicked');
  await wait(1800);
  const after = JSON.parse(await evaluate(`(() => {
    const open = document.querySelector('.ltab.on');
    return JSON.stringify({
      path: location.pathname,
      tab: open ? open.textContent.trim().slice(0, 20) : '',
      scrollY: Math.round(window.scrollY),
      saved: JSON.parse(localStorage.getItem('m_prog') || '{}').done || {},
    });
  })()`));
  check(`${tree} it opens the next lesson`, after.path, nextPath);
  check(`${tree} the next lesson opens on its first tab`, after.tab.startsWith(tree === 'ar' ? 'الشرح' : 'Lesson'), true);
  check(`${tree} the lesson just finished is saved as done`, after.saved.l1, true);
  check(`${tree} the page starts at the top`, after.scrollY < 40, true);

  await markDone('l6');
  await go(lastPath, 2600);
  await evaluate(`(() => {
    const tab = [...document.querySelectorAll('.ltab')].find((el) => el.textContent.trim().startsWith(${JSON.stringify(tree === 'ar' ? 'مصادر' : 'Sources')}));
    if (tab) tab.click();
    return true;
  })()`);
  await wait(900);
  const lastCard = await evaluate(`(() => {
    const buttons = [...document.querySelectorAll('.lnext .btn')];
    return JSON.stringify({ hasNext: buttons.some((el) => el.textContent.includes(${JSON.stringify(nextLabel)})), labels: buttons.map((el) => el.textContent.trim().slice(0, 40)) });
  })()`);
  check(`${tree} the last lesson offers no next lesson`, JSON.parse(lastCard).hasNext, false);
}

console.log(failures.length === 0
  ? 'check-next: a finished lesson opens the next one, and the last lesson does not pretend to have one'
  : 'check-next: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 ? 0 : 1);
