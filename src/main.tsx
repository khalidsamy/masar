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
async function boot() {
  const slug = window.location.pathname.match(/^(?:\/en)?\/lesson\/(\w+)/)?.[1];
  if (slug) {
    const id = slug.startsWith('l') ? slug : 'l' + slug;
    try {
      await loadLessonBody(id);
    } catch {
      /* the page still renders, just without the body */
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
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register('/sw.js')
      .then(async () => {
        // The page the student landed on was fetched before any worker existed, so it is handed
        // over once the worker controls the page: that first lesson is the one they lose signal
        // on. Scripts and the stylesheet go with it, and the worker takes the fonts from the CSS.
        const ready = await navigator.serviceWorker.ready.catch(() => null);
        const worker = navigator.serviceWorker.controller;
        if (!ready || !worker) return;
        const assets = [
          ...Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]')).map((el) => el.src),
          ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).map((el) => el.href),
        ]
          .map((url) => {
            try {
              const parsed = new URL(url);
              return parsed.origin === window.location.origin ? parsed.pathname : '';
            } catch {
              return '';
            }
          })
          .filter(Boolean);
        worker.postMessage({ type: 'cache-page', url: window.location.pathname, assets });
      })
      .catch(() => {
        /* offline support is an extra, never a requirement for reading a lesson */
      });
  });
}
