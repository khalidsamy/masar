import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installCopyCleanup } from './lib/bidi';
import { loadLessonBody } from './data/lessonBody';
import { resolveView, preloadViews, viewLoaders, viewNameForPath } from './views/loaders';
import './styles/design.css';
import './styles/cert.css';

installCopyCleanup();

const root = document.getElementById('root');
if (!root) throw new Error('#root element is missing from index.html');

/** A lesson page waits for its own body chunk so the prerendered text stays on screen. */
async function boot(): Promise<void> {
  const slug = window.location.pathname.match(/^(?:\/en)?\/lesson\/(\w+)/)?.[1];
  if (slug) {
    const id = slug.startsWith('l') ? slug : 'l' + slug;
    try {
      await loadLessonBody(id);
    } catch {
      // The lesson body is a separate chunk. If it will not load (an old build, a dropped
      // connection) the page still mounts: the player, the tabs and the navigation have to
      // keep working even when one chunk is missing.
    }
  }
  // The page's own view is loaded and handed to React before the first render, so the first
  // render is the real page rather than a suspended boundary that shifts the layout under the
  // reader. Every other view arrives when it is first opened.
  const name = viewNameForPath(window.location.pathname);
  try {
    const module = await viewLoaders[name]();
    resolveView(name, module.default as never);
  } catch {
    /* the page still mounts; the boundary fills in when the chunk arrives */
  }
  createRoot(root!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  // The rest of the site is fetched on the first tap, not before: a visitor who only reads one
  // page never pays for the others, and a visitor who navigates does not wait.
  window.addEventListener('pointerdown', () => void preloadViews(), { once: true });
}

void boot();

/**
 * The offline copy and the home-screen install. Registered after the page has loaded, and only
 * in a production build, so local development never fights a cached page. A browser without
 * service workers simply keeps working as before.
 */
/**
 * No service worker is registered right now.
 *
 * A student reported that pressing play on a lesson did nothing. The worker that shipped
 * earlier answered same-origin requests, and the lesson film under /media/ is one of them, so
 * it is the one thing in this build that could sit between the player and its video. Until
 * playback is proven unaffected on a real device, nothing registers a worker: no caching, no
 * interception, every request goes to the network. public/sw.js stays in the repository,
 * corrected so it never touches media, for the day it is switched back on.
 */
