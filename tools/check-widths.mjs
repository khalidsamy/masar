#!/usr/bin/env node
/**
 * Fails the build when a screen does not fit the width it is opened at.
 *
 * Every layout rule in this site is meant to follow the content area rather than a hand-picked
 * pixel width, so a narrow phone should never produce a sideways scroll and nothing should be
 * cut off at the edge. This check renders the built site at the seven widths that matter, in a
 * real headless Chrome, and asserts two things per screen:
 *
 *   1. No horizontal overflow: the document is not wider than the viewport.
 *   2. Nothing clipped: no element sticks out past the content box, and no text box is wider
 *      than the space it was given. Elements that are meant to scroll on their own (a wide
 *      table, a horizontally scrolling strip) are skipped, since that is a deliberate choice.
 *
 * Usage: node tools/check-widths.mjs [--soft]
 *   --soft  report the problems and exit 0 (used while a fix is in progress)
 *
 * Needs a build in dist/ and google-chrome on PATH. No network, no accounts.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const WIDTHS = [1280, 1024, 768, 440, 390, 360, 320];
const HEIGHT = 900;
const DIST = 'dist';
const SOFT = process.argv.includes('--soft');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
};

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('check-widths: no build in dist/. Run the build first.');
  process.exit(1);
}

/** Every prerendered page, as a URL path. */
async function routes() {
  const found = [];
  const walk = async (dir, prefix) => {
    for (const entry of await readFileSafe(dir)) {
      if (entry.isDirectory()) {
        await walk(join(dir, entry.name), `${prefix}${entry.name}/`);
      } else if (entry.name === 'index.html') {
        found.push(prefix === '' ? '/' : `/${prefix}`);
      }
    }
  };
  const { readdir } = await import('node:fs/promises');
  async function readFileSafe(dir) {
    return readdir(dir, { withFileTypes: true });
  }
  await walk(DIST, '');
  return found.sort();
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
    // A directory URL without its slash, or a missing asset: fall back to the 404 page.
    try {
      const body = await readFile(join(DIST, '404.html'));
      res.writeHead(404, { 'Content-Type': MIME['.html'] });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  }
});

const port = await new Promise((resolve) => {
  server.listen(0, '127.0.0.1', () => resolve(server.address().port));
});

/** A browser to drive, or null when this machine has none (a deploy builder, for one). */
function findChrome() {
  const candidates = [process.env.CHROME, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean);
  for (const candidate of candidates) {
    const found = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (!found.error && found.status === 0) return candidate;
  }
  return null;
}

const browser = findChrome();
if (!browser) {
  console.log('check-widths: skipped, no Chrome on this machine (run it where a browser exists)');
  server.close();
  process.exit(0);
}

const chrome = spawn(
  browser,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--remote-debugging-port=0',
    `--window-size=${WIDTHS[0]},${HEIGHT}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

/** The devtools websocket URL chrome prints on stderr. */
const wsUrl = await new Promise((resolve, reject) => {
  let buffer = '';
  const timer = setTimeout(() => reject(new Error('chrome did not start in 20s')), 20000);
  chrome.stderr.on('data', (chunk) => {
    buffer += chunk.toString();
    const match = buffer.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) {
      clearTimeout(timer);
      resolve(match[1]);
    }
  });
  chrome.on('exit', (code) => reject(new Error(`chrome exited with ${code}`)));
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

/** One target per page load, torn down after, so no page keeps state for the next width. */
/**
 * Some screens hold more than one view behind a tab that only exists in the page's state, so a
 * plain load would check the first one and skip the rest. Each entry clicks the tab after load.
 */
const TABS = {
  '/plan/': [{ name: 'publishing tab', click: 1 }],
};

// The practice step only shows a verdict, a hint and a "show me the answer" panel after the
// student acts, so the widest strings in the product were never measured at 320px. These views
// unlock the step, answer one item wrong and ask for a hint.
const PRACTICE_ACT = `new Promise((resolve) => {
  const tabs = [...document.querySelectorAll('.ltabs .ltab')];
  const practice = tabs.find((b) => /تدريب|Practice/.test(b.textContent));
  if (!practice) return resolve('no practice tab');
  practice.click();
  setTimeout(() => {
    const input = document.querySelector('#sec-practice .drill .pnum input');
    if (input) {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, '999999');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    setTimeout(() => {
      const check = [...document.querySelectorAll('#sec-practice .drill .btn')].find((b) => /تحقّق|Check/.test(b.textContent));
      if (check) check.click();
      setTimeout(() => {
        const hint = [...document.querySelectorAll('#sec-practice .plink')].find((b) => /تلميح|Hint/.test(b.textContent));
        if (hint) hint.click();
        resolve('done');
      }, 300);
    }, 300);
  }, 500);
})`;

const VIEWS = {
  '/lesson/1/': [
    { name: ' (practice, wrong answer and hint)', seed: { m_selfwatch_l1: '1', m_pdone_l1: '1' }, act: PRACTICE_ACT },
  ],
  '/en/lesson/1/': [
    { name: ' (practice, wrong answer and hint)', seed: { m_selfwatch_l1: '1', m_pdone_l1: '1' }, act: PRACTICE_ACT },
  ],
};

async function openTab(sessionId, index) {
  await send('Runtime.evaluate', {
    expression: `(() => { const tabs = document.querySelectorAll('[role=tab]'); const tab = tabs[${index}]; if (!tab) return 'no tab'; tab.click(); return 'clicked'; })()`,
  }, sessionId);
  await new Promise((resolve) => setTimeout(resolve, 400));
}

async function measure(url, width, tab, extra = {}) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  try {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: width < 768,
    }, sessionId);
    await send('Page.enable', {}, sessionId);
    const loaded = new Promise((resolve) => {
      const onMessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.method === 'Page.loadEventFired' && message.sessionId === sessionId) {
          socket.removeEventListener('message', onMessage);
          resolve();
        }
      };
      socket.addEventListener('message', onMessage);
    });
    await send('Page.navigate', { url }, sessionId);
    await Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, 8000))]);
    await new Promise((resolve) => setTimeout(resolve, 250));
    // A panel that only exists after the student acts is never measured by loading a page, so a
    // view can seed device state and then drive the page before anything is measured.
    if (extra.seed) {
      const pairs = Object.entries(extra.seed)
        .map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)});`)
        .join('');
      await send('Runtime.evaluate', { expression: `(() => { ${pairs} return true; })()` }, sessionId);
      const reloaded = new Promise((resolve) => {
        const onMessage = (event) => {
          const message = JSON.parse(event.data);
          if (message.method === 'Page.loadEventFired' && message.sessionId === sessionId) {
            socket.removeEventListener('message', onMessage);
            resolve();
          }
        };
        socket.addEventListener('message', onMessage);
      });
      await send('Page.navigate', { url }, sessionId);
      await Promise.race([reloaded, new Promise((resolve) => setTimeout(resolve, 8000))]);
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (tab) await openTab(sessionId, tab.click);
    if (extra.act) {
      await send('Runtime.evaluate', { expression: extra.act, awaitPromise: true, returnByValue: true }, sessionId);
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    const { result } = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const vw = document.documentElement.clientWidth;
        const problems = [];
        if (document.documentElement.scrollWidth > vw + 1) {
          problems.push('page scrolls sideways: ' + document.documentElement.scrollWidth + 'px wide in a ' + vw + 'px viewport');
        }
        const label = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
        // Text cut off inside a box that is too small is the other half of "nothing clipped".
        for (const el of document.querySelectorAll('body *')) {
          const style = getComputedStyle(el);
          if (style.overflowX !== 'hidden' && style.overflowY !== 'hidden') continue;
          if (el.closest('details:not([open])') || el.closest('[hidden]') || el.closest('[data-widths-skip]')) continue;
          if (!el.textContent || !el.textContent.trim()) continue;
          // A 1px box with clipped text is the screen-reader-only pattern, not a layout bug.
          if (el.clientWidth <= 2 || el.clientHeight <= 2) continue;
          if (el.scrollWidth > el.clientWidth + 1) {
            problems.push(label(el) + ' clips text sideways: ' + el.scrollWidth + ' in ' + el.clientWidth);
            if (problems.length > 12) break;
          }
        }
        const skip = (el) => {
          if (el.closest('[data-widths-skip]')) return true;
          // Content inside a closed <details> or a hidden ancestor is not on screen, and Chrome
          // still reports a layout box for it, so it would be a false alarm.
          if (el.closest('details:not([open])') || el.closest('[hidden]')) return true;
          for (let node = el; node && node !== document.body; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (['auto', 'scroll'].includes(style.overflowX)) return true;
            if (style.position === 'fixed') return true;
          }
          return false;
        };
        for (const el of document.querySelectorAll('body *')) {
          const rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) continue;
          if (skip(el)) continue;
          const right = rect.right;
          const left = rect.left;
          if (right > vw + 1 || left < -1) {
            const name = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
            problems.push(name + ' sticks out: left ' + Math.round(left) + ' right ' + Math.round(right) + ' in ' + vw);
            if (problems.length > 12) break;
          }
        }
        return problems;
      })()`,
    }, sessionId);
    return result?.value ?? [];
  } finally {
    await send('Target.closeTarget', { targetId }).catch(() => {});
  }
}

// The site is now twice as many pages, so a check of one language at a time is useful
// while working: --only=/en checks the English pages, --skip-en checks the Arabic ones.
const ONLY = process.argv.find((arg) => arg.startsWith('--only='))?.slice('--only='.length) ?? null;
const SKIP_EN = process.argv.includes('--skip-en');
const pages = (await routes()).filter(
  (route) => (!ONLY || route.startsWith(ONLY)) && (!SKIP_EN || !route.startsWith('/en')),
);
const failures = [];
for (const width of WIDTHS) {
  for (const route of pages) {
    const url = `http://127.0.0.1:${port}${route}`;
    const views = [
      { name: '', tab: null },
      ...(TABS[route] ?? []).map((tab) => ({ name: ` (${tab.name})`, tab })),
      ...(VIEWS[route] ?? []).map((view) => ({ ...view, tab: null })),
    ];
    for (const view of views) {
      let problems = [];
      try {
        problems = await measure(url, width, view.tab, { seed: view.seed, act: view.act });
      } catch (error) {
        problems = [`could not measure: ${error.message}`];
      }
      for (const problem of problems) failures.push(`${width}px ${route}${view.name} ${problem}`);
    }
  }
}

socket.close();
chrome.kill();
server.close();

if (failures.length) {
  console.error(`check-widths: ${failures.length} problem(s)`);
  for (const failure of failures) console.error('  ' + failure);
  process.exit(SOFT ? 0 : 1);
}
console.log(`check-widths: ${pages.length} screens clean at ${WIDTHS.join(', ')}px`);
