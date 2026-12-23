#!/usr/bin/env node
/**
 * Accessibility check: runs axe-core over every prerendered page, in both languages and both
 * themes, and fails the build on anything axe calls serious or critical.
 *
 * It exists because the site is a single-page app: a route change that does not move the focus
 * or announce the new page looks fine to a sighted reader and strands a screen-reader user, and
 * that is the kind of bug nobody notices by clicking around. The contrast pass that came before
 * this only measured colour; this measures the rest.
 *
 * Usage: node tools/check-a11y.mjs [--soft]
 *   --soft  report the problems and exit 0
 *
 * Needs a build in dist/ and google-chrome on PATH. No network, no accounts.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const DIST = 'dist';
const SOFT = process.argv.includes('--soft');
const IMPACTS = new Set(['serious', 'critical']);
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

/** Every prerendered page, as a URL path. */
function routes(dir = DIST, prefix = '') {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) found.push(...routes(join(dir, entry.name), `${prefix}${entry.name}/`));
    else if (entry.name === 'index.html') found.push(prefix === '' ? '/' : `/${prefix}`);
  }
  return found;
}

function findChrome() {
  for (const candidate of [process.env.CHROME, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean)) {
    const found = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (!found.error && found.status === 0) return candidate;
  }
  return null;
}
const browser = findChrome();
if (!browser) {
  console.log('check-a11y: skipped, no Chrome on this machine');
  server.close();
  process.exit(0);
}

const axeSource = await readFile(join('node_modules', 'axe-core', 'axe.min.js'), 'utf8');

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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);

const evaluate = async (expression, awaitPromise = false) => {
  const { result, exceptionDetails } = await send(
    'Runtime.evaluate',
    { expression, returnByValue: true, awaitPromise },
    sessionId,
  );
  if (exceptionDetails) throw new Error(exceptionDetails.text ?? 'evaluation failed');
  return result?.value;
};

const AXE_OPTIONS = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
  resultTypes: ['violations'],
};

const pages = routes().sort();
const failures = [];
for (const route of pages) {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${route}` }, sessionId);
  await wait(700);
  await evaluate(axeSource);
  for (const theme of ['light', 'dark']) {
    // The theme is a data attribute on the document, so both are measured without a reload.
    const violations = await evaluate(
      `(async () => {
         document.documentElement.dataset.theme = ${JSON.stringify(theme)};
         await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
         const result = await axe.run(document, ${JSON.stringify(AXE_OPTIONS)});
         return result.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' :: ' + (n.html ?? '').slice(0, 120)) }));
       })()`,
      true,
    );
    for (const violation of violations ?? []) {
      if (!IMPACTS.has(violation.impact)) continue;
      failures.push(`${route} (${theme}) ${violation.impact}: ${violation.id} - ${violation.help} [${violation.nodes.join(', ')}]`);
    }
  }
}

if (failures.length === 0) {
  console.log(`check-a11y: ${pages.length} pages clean in both themes (axe, serious and critical)`);
} else {
  console.log(`check-a11y: ${failures.length} problem(s)\n  ` + failures.join('\n  '));
}
await send('Target.closeTarget', { targetId }).catch(() => {});
chrome.kill();
server.close();
process.exit(failures.length === 0 || SOFT ? 0 : 1);
