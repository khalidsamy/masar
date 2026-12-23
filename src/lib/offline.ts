/**
 * Hand the page the student is reading to the service worker.
 *
 * The document a student lands on is fetched before any worker exists, and a lesson body is a
 * dynamic import that arrives after the first paint, so neither shows up in the page's own
 * markup. This collects what the current page actually needed (its scripts, its stylesheet, the
 * chunks the router pulled in, the fonts the CSS names) and posts it to the worker, which stores
 * them. That is what makes the lesson a student opened once still readable with no connection.
 */
const KEEP = /^\/(assets|fonts|brand|media)\//;

function toPath(url: string): string {
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.origin !== window.location.origin) return '';
    return KEEP.test(parsed.pathname) ? parsed.pathname : '';
  } catch {
    return '';
  }
}

/** Every same-origin file this page has loaded, as paths. */
export function collectPageAssets(): string[] {
  if (typeof document === 'undefined') return [];
  const urls = new Set<string>();

  document.querySelectorAll<HTMLScriptElement>('script[src]').forEach((el) => urls.add(el.src));
  document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]').forEach((el) => urls.add(el.href));
  document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="script"], link[rel="modulepreload"]').forEach((el) => urls.add(el.href));
  document.querySelectorAll<HTMLImageElement>('img[src]').forEach((el) => urls.add(el.src));

  // The lesson body is a dynamic import: no element names it, but the browser records it.
  if (typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function') {
    for (const entry of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
      if (entry.initiatorType === 'script' || entry.initiatorType === 'link' || entry.initiatorType === 'css' || entry.initiatorType === 'other') {
        urls.add(entry.name);
      }
    }
  }

  return Array.from(urls).map(toPath).filter(Boolean);
}

/** Post this page to a worker. Safe to call when there is no worker or no support: it does nothing. */
export function cacheCurrentPage(worker?: ServiceWorker | null): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const target = worker ?? navigator.serviceWorker.controller;
  if (!target) return;
  target.postMessage({ type: 'cache-page', url: window.location.pathname, assets: collectPageAssets() });
}
