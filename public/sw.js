/**
 * Masar service worker.
 *
 * What it is for: a student in Egypt on a phone plan reads a lesson, the connection drops on a
 * bus, and the lesson they were reading has to still be there. So every page the student has
 * opened is kept on the device, the fonts and styles are kept because a lesson without them is
 * unreadable, and a page that is not stored yet says so honestly instead of showing a browser
 * error.
 *
 * Rules:
 * - A page (a navigation) is fetched from the network first and only falls back to the copy on
 *   the device, so a lesson that changed shows the new one as soon as there is a connection.
 * - A hashed file under /assets/ is served from the device first: Vite gives a changed file a
 *   new name, so a file under that name can never go stale.
 * - Everything else that belongs to the site (fonts, brand marks, the lesson film, the icons)
 *   is served from the device and refreshed in the background, because those names do not
 *   change when the file does.
 * - A cache that is full, or a phone that refuses to store anything, must never break a page
 *   that loaded fine: storing is always best effort and the network answer is always returned.
 * - Nothing from another origin is touched: the AI helper, the newsletter form, YouTube and
 *   Kaggle links behave exactly as they do without a service worker. Neither is the practice
 *   data under /data/, so a 220 KB CSV is not stored on a phone unless the student asks for it.
 */
const SHELL = 'masar-shell';
const PAGES = 'masar-pages';
const ASSETS = 'masar-assets';
const OWN_CACHES = [SHELL, PAGES, ASSETS];
const OFFLINE_URL = '/offline.html';
const MAX_PAGES = 40;
const MAX_ASSETS = 80;

/** Stored at install, in a cache that is never trimmed: the first offline visit lands here. */
const SHELL_URLS = [OFFLINE_URL, '/', '/course/', '/manifest.webmanifest', '/favicon.svg', '/brand/mark-light.svg', '/brand/mark-dark.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      // One missing file must not stop the worker from installing.
      await Promise.all(SHELL_URLS.map((url) => cache.add(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !OWN_CACHES.includes(key)).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

/** Store a response without ever letting a full cache or a refused write break the request. */
async function remember(cacheName, request, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
    return cache;
  } catch {
    return null;
  }
}

/** Keep a cache bounded, oldest first: Cache keys come back in insertion order. */
async function trim(cache, max) {
  if (!cache) return;
  try {
    const keys = await cache.keys();
    if (keys.length <= max) return;
    await Promise.all(keys.slice(0, keys.length - max).map((request) => cache.delete(request)));
  } catch {
    /* a cache that cannot be trimmed is still a working cache */
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok && response.status === 200 && response.type === 'basic') {
      await trim(await remember(PAGES, request, response.clone()), MAX_PAGES);
    }
    return response;
  } catch {
    const stored = await caches.match(request);
    if (stored) return stored;
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

async function cacheFirst(request) {
  const stored = await caches.match(request);
  if (stored) return stored;
  const response = await fetch(request);
  if (response && response.ok && response.status === 200 && response.type === 'basic') {
    await trim(await remember(ASSETS, request, response.clone()), MAX_ASSETS);
  }
  return response;
}

async function staleWhileRevalidate(request, event) {
  const stored = await caches.match(request);
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok && response.status === 200 && response.type === 'basic') {
        await trim(await remember(ASSETS, request, response.clone()), MAX_ASSETS);
      }
      return response;
    })
    .catch(() => undefined);
  if (stored) {
    event.waitUntil(network);
    return stored;
  }
  const fresh = await network;
  return fresh ?? new Response('', { status: 504, statusText: 'offline' });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  // A range request (the lesson film being scrubbed) is a partial response: it cannot be stored
  // and must not be answered from a stored full response.
  if (request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/data/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (/^\/(fonts|brand|media)\//.test(url.pathname) || /^\/(favicon|icon-\d+|apple-touch-icon|manifest\.webmanifest|offline\.html)/.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});

/**
 * The page tells the worker about the page it is on once the worker is in control, because the
 * first page of a visit is fetched before any worker exists. Storing the document, its scripts
 * and its stylesheet (and the fonts that stylesheet names) is what makes the very first lesson
 * of a visit readable offline.
 */
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'cache-page' || typeof data.url !== 'string') return;
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      try {
        await pages.add(data.url);
      } catch {
        /* the page may be a client-side route with no document of its own */
      }
      const urls = Array.isArray(data.assets) ? data.assets.filter((url) => typeof url === 'string') : [];
      for (const url of urls) {
        try {
          const response = await fetch(url, { cache: 'reload' });
          if (!response.ok || response.status !== 200) continue;
          const type = response.headers.get('content-type') ?? '';
          const body = await response.clone().text();
          await trim(await remember(ASSETS, new Request(url), response), MAX_ASSETS);
          // A stylesheet names the fonts it needs: keep those too, or the lesson reads in a
          // fallback face the first time the connection is gone.
          if (type.includes('text/css')) {
            const found = body.match(/url\(\s*['"]?(\/[^'")]+)['"]?\s*\)/g) ?? [];
            for (const match of found) {
              const font = match.replace(/^url\(\s*['"]?/, '').replace(/['"]?\s*\)$/, '');
              if (!font.startsWith('/')) continue;
              try {
                const fontResponse = await fetch(font);
                if (fontResponse.ok && fontResponse.status === 200) {
                  await remember(ASSETS, new Request(font), fontResponse);
                }
              } catch {
                /* a font that will not load is not worth failing the page for */
              }
            }
          }
        } catch {
          /* one asset failing must not stop the rest */
        }
      }
    })(),
  );
});
