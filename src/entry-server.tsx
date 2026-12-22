import { renderToString } from 'react-dom/server';
import App from './App';
import { ROUTES, canonicalPath, jsonLdFor } from './lib/routes';
import { preloadAllLessonBodies } from './data/lessonBody';

/** Render one route's app markup for the prerender step. */
export function render(path: string): string {
  return renderToString(<App ssrPath={path} />);
}

/** Prerender step awaits this so every lesson page renders its body synchronously. */
export function preload(): Promise<void> {
  return preloadAllLessonBodies();
}

export { ROUTES, canonicalPath, jsonLdFor };
