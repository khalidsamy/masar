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
 * - Fonts, styles, brand marks, icons and the offline page are served from the device and
 *   refreshed in the background, because those names do not change when the file does.
 * - A cache that is full, or a phone that refuses to store anything, must never break a page
 *   that loaded fine: storing is always best effort and the network answer is always returned.
 * - A stored page is preferred over a stored shell, so a student who visited the home page
 *   yesterday gets yesterday's copy and not the one frozen at install time.
 * - Nothing from another origin is touched: the AI helper, the newsletter form, YouTube and
 *   Kaggle links behave exactly as they do without a service worker. Neither is the practice
 *   data under /data/, so a 220 KB CSV is not stored on a phone unless the student asks for it.
 *
 * The caches:
 * - `masar-pages`  the documents the student opened, capped, newest first.
 * - `masar-static` fonts, styles, brand marks, icons, the manifest and the offline page. Small,
 *   stable and never trimmed, because a saved lesson is unreadable without its font and CSS.
 * - `masar-assets` hashed JavaScript chunks, posters and the lesson film, capped.
 */
const PAGES = 'masar-pages';
const STATIC = 'masar-static';
const ASSETS = 'masar-assets';
const OWN_CACHES = [PAGES, STATIC, ASSETS];
const OFFLINE_URL = '/offline.html';
const MAX_PAGES = 40;
const MAX_ASSETS = 200;

/** Stored at install: the first offline visit has to land somewhere real. */
const STATIC_URLS = [OFFLINE_URL, '/manifest.webmanifest', '/favicon.svg', '/favicon.ico', '/apple-touch-icon.png', '/brand/mark-light.svg', '/brand/mark-dark.svg'];

/** A response the browser will accept for a navigation: a redirect cannot be replayed offline. */
async function clean(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) return null;
  const body = await response.arrayBuffer();
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC);
      // One missing file must not stop the worker from installing.
      await Promise.all(
        STATIC_URLS.map(async (url) => {
          try {
            const response = await clean(url);
            if (response) await cache.put(url, response);
          } catch {
            /* a file that will not store is fetched again on the first visit that needs it */
          }
        }),
      );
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

/** The stored copy of a request, looking in the page cache before the shell caches. */
async function stored(request) {
  const pages = await caches.open(PAGES);
  const page = await pages.match(request);
  if (page) return page;
  return (await caches.match(request)) ?? undefined;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok && response.status === 200 && response.type === 'basic') {
      await trim(await remember(PAGES, request, response.clone()), MAX_PAGES);
    }
    return response;
  } catch {
    const page = await stored(request);
    if (page) return page;
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

async function cacheFirst(request) {
  const hit = await stored(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response && response.ok && response.status === 200 && response.type === 'basic') {
    await trim(await remember(ASSETS, request, response.clone()), MAX_ASSETS);
  }
  return response;
}

async function staleWhileRevalidate(request, event) {
  const hit = await stored(request);
  const network = fetch(request)
    .then(async (response) => {
      if (response && response.ok && response.status === 200 && response.type === 'basic') {
        await remember(STATIC, request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);
  if (hit) {
    event.waitUntil(network);
    return hit;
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
  // Video and audio never go through a worker: a media element needs a byte stream it can
  // seek in, and a cached copy cannot give it that. The lesson film is served by the network.
  if (url.pathname.startsWith('/data/') || url.pathname.startsWith('/media/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (url.pathname === '/search-index.json') {
    event.respondWith(staleWhileRevalidate(request, event));
    return;
  }
  if (/^\/(fonts|brand|media)\//.test(url.pathname) || /^\/(favicon|icon-\d+|apple-touch-icon|manifest\.webmanifest|offline\.html)/.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});

/**
 * The page hands over what it is reading, because the first page of a visit is fetched before
 * any worker exists and a lesson body arrives as a separate chunk. The message names the page
 * and the files it used; the worker stores them, and takes the fonts out of any stylesheet it
 * sees, since a lesson with no Arabic font is not readable.
 */
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'cache-page' || typeof data.url !== 'string') return;
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      try {
        const response = await clean(data.url);
        if (response) {
          await pages.put(data.url, response);
          await trim(pages, MAX_PAGES);
        }
      } catch {
        /* the page may be a client-side route with no document of its own */
      }

      const urls = Array.isArray(data.assets) ? data.assets.filter((url) => typeof url === 'string') : [];
      for (const url of urls) {
        try {
          // Already stored means already readable offline: do not spend a phone's data again.
          if (await caches.match(url)) continue;
          const response = await fetch(url);
          if (!response.ok || response.status !== 200) continue;
          const type = response.headers.get('content-type') ?? '';
          const isFont = url.startsWith('/fonts/') || type.includes('font');
          const isStyle = url.endsWith('.css') || type.includes('text/css');
          const body = isStyle ? await response.clone().text() : '';
          await remember(isFont || isStyle ? STATIC : ASSETS, new Request(url), response);
          if (isStyle) {
            const found = body.match(/url\(\s*['"]?(\/[^'")]+)['"]?\s*\)/g) ?? [];
            for (const match of found) {
              const font = match.replace(/^url\(\s*['"]?/, '').replace(/['"]?\s*\)$/, '');
              if (!font.startsWith('/')) continue;
              try {
                if (await caches.match(font)) continue;
                const fontResponse = await fetch(font);
                if (fontResponse.ok && fontResponse.status === 200) {
                  await remember(STATIC, new Request(font), fontResponse);
                }
              } catch {
                /* a font that will not load is not worth failing the page for */
              }
            }
          }
        } catch {
          /* one file failing must not stop the rest */
        }
      }
      await trim(await caches.open(ASSETS), MAX_ASSETS);
    })(),
  );
});
