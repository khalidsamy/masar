#!/usr/bin/env node
/**
 * Terms check: the glossary lists every term pair, and once the page has read the search index each
 * row names the lesson that teaches it and links to that part.
 *
 * Usage: node tools/check-terms.mjs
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
if (!browser) { console.log('check-terms: skipped, no Chrome on this machine'); server.close(); process.exit(0); }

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
const go = async (path, settle = 1600) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` }, sessionId);
  await wait(settle);
};

const failures = [];
const check = (name, actual, expected) => {
  if (actual !== expected) failures.push(`${name}: expected ${expected}, got ${actual}`);
};

/** A row's caption either names the part that teaches the term, says where it comes up, or says it is not there. */
const teaches = { ar: 'الدرس ', en: 'Lesson ' };
const mentions = { ar: 'اتذكر في الدرس', en: 'mentioned in lesson' };
const nowhere = { ar: 'مش لاقيينله درس', en: 'we found no lesson' };

for (const [path, lang] of [['/terms/', 'ar'], ['/en/terms/', 'en']]) {
  await go(path);
  const rows = await evaluate(`document.querySelectorAll('.termrow').length`);
  check(`${path} lists the terms`, rows >= 20, true);

  const pairs = await evaluate(`[...document.querySelectorAll('.termrow')].every((row) => {
    const en = row.querySelector('.termen')?.textContent?.trim() ?? '';
    const ar = row.querySelector('.termar')?.textContent?.trim() ?? '';
    return en.length > 1 && ar.length > 1;
  })`);
  check(`${path} every row has both names`, pairs, true);

  await wait(1500);
  const expr = `(() => {
    const rows = [...document.querySelectorAll('.termrow')];
    const captions = rows.map((row) => row.querySelector('.termwhere')?.textContent?.trim() ?? '');
    const linked = rows.filter((row) => (row.querySelector('.termgo')?.getAttribute('href') ?? '').includes('/lesson/'));
    const withPart = linked.filter((row) => (row.querySelector('.termgo')?.getAttribute('href') ?? '').includes('/#part-'));
    const searched = rows.filter((row) => {
      const href = row.querySelector('.termgo')?.getAttribute('href') ?? '';
      return href.includes('/search/') && href.includes('?q=');
    });
    return JSON.stringify({
      rows: rows.length,
      named: captions.filter((text) => text.startsWith('${teaches[lang]}')).length,
      mentioned: captions.filter((text) => text.startsWith('${mentions[lang]}')).length,
      uncovered: captions.filter((text) => text.startsWith('${nowhere[lang]}')).length,
      blank: captions.filter((text) => text === '').length,
      linked: linked.length,
      searched: searched.length,
      sample: withPart.slice(0, 3).map((row) => row.querySelector('.termgo').getAttribute('href')),
      langOk: [...document.querySelectorAll('.termar')].every((el) => el.getAttribute('lang') === 'ar')
        && [...document.querySelectorAll('.termen')].every((el) => el.getAttribute('lang') === 'en'),
    });
  })()`;
  const summary = await evaluate(expr);
  const data = JSON.parse(summary);
  console.log(`check-terms: ${path} ${data.rows} terms, ${data.named} taught by a part, ${data.mentioned} mentioned in a lesson, ${data.uncovered} not in the lessons`);
  check(`${path} no row is left blank`, data.blank, 0);
  check(`${path} every row is taught, mentioned or said to be absent`, data.named + data.mentioned + data.uncovered, data.rows);
  check(`${path} a taught or mentioned term links to a lesson part`, data.linked, data.named + data.mentioned);
  check(`${path} a term in no lesson opens search`, data.searched, data.uncovered);
  check(`${path} each name carries its own language`, data.langOk, true);
  check(`${path} the search fallback stays in this language`,
    data.searched === 0 || await evaluate(`[...document.querySelectorAll('.termgo')]
      .filter((a) => a.getAttribute('href').includes('/search/'))
      .every((a) => a.getAttribute('href').startsWith('${lang === 'en' ? '/en/search/' : '/search/'}'))`), true);

  // The link is only honest if the page it opens really has that part: open it and look.
  for (const href of data.sample) {
    await go(href, 3000);
    const landed = await evaluate(`(() => {
      const part = location.hash.slice(1);
      return JSON.stringify({ path: location.pathname, found: part !== '' && document.getElementById(part) !== null });
    })()`);
    const { path: landedPath, found } = JSON.parse(landed);
    check(`${path} ${href} opens a page that has that part`, found, true);
    check(`${path} ${href} keeps its language`, landedPath === href.split('#')[0], true);
  }
}

console.log(failures.length === 0
  ? 'check-terms: the glossary lists every term pair and points each one at the part that teaches it'
  : 'check-terms: FAILED\n  ' + failures.join('\n  '));
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 ? 0 : 1);
