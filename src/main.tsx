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
