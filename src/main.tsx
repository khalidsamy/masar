import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installCopyCleanup } from './lib/bidi';
import { loadLessonBody } from './data/lessonBody';
import { cacheCurrentPage } from './lib/offline';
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

const booted = boot();

/**
 * The offline copy and the home-screen install. Registered after the page has loaded, and only
 * in a production build, so local development never fights a cached page. A browser without
 * service workers simply keeps working as before.
 */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register('/sw.js')
      .then(async (registration) => {
        // The page the student landed on was fetched before any worker existed, so it is handed
        // over once a worker is active: that first lesson is the one they lose signal on. The
        // lesson body chunk is waited for first, or the copy saved would be a lesson with no text.
        const ready = await navigator.serviceWorker.ready;
        await booted;
        cacheCurrentPage(ready.active ?? registration.active);
      })
      .catch(() => {
        /* offline support is an extra, never a requirement for reading a lesson */
      });
  });
}
