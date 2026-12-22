import { renderToString } from 'react-dom/server';
import App from './App';
import { ROUTES, canonicalPath, jsonLdFor } from './lib/routes';

/** Render one route's app markup for the prerender step. */
export function render(path: string): string {
  return renderToString(<App ssrPath={path} />);
}

export { ROUTES, canonicalPath, jsonLdFor };
