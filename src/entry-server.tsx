import { renderToString } from 'react-dom/server';
import App from './App';
import { ROUTES, canonicalPath, jsonLdFor } from './lib/routes';
import { preloadAllLessonBodies } from './data/lessonBody';
import { preloadViews } from './views/loaders';

/** Render one route's app markup for the prerender step. */
export function render(path: string): string {
  return renderToString(<App ssrPath={path} />);
}

/** Prerender step awaits this so every view and every lesson body renders synchronously. */
export async function preload(): Promise<void> {
  await preloadViews();
  await preloadAllLessonBodies();
  // React's lazy wrappers only start their payload when something renders them, and the first
  // render of one suspends. Rendering every route once here settles them, so the real pass below
  // writes the page's own markup instead of an empty boundary.
  for (const meta of ROUTES) {
    renderToString(<App ssrPath={meta.path} />);
  }
  await new Promise((resolve) => setTimeout(resolve, 100));
}

export { ROUTES, canonicalPath, jsonLdFor };
