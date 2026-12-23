import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installCopyCleanup } from './lib/bidi';
import { loadLessonBody } from './data/lessonBody';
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
      // connection) the prerendered lesson stays on screen and keeps working as plain HTML,
      // instead of React replacing a readable lesson with an empty one.
      return;
    }
  }
  createRoot(root!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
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
