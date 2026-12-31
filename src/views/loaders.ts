import { lazy } from 'react';
import type { ComponentType } from 'react';

/**
 * Every page lives in its own chunk.
 *
 * The site used to ship every view in one file, so a student reading the home page downloaded
 * the plan, the certificate, the profile and the search page as well: about half the JavaScript
 * never ran. Each view now loads when it is needed, and the page a visitor lands on is loaded
 * before React mounts, so the prerendered markup is never replaced by a fallback.
 */
export const viewLoaders = {
  home: () => import('./Home'),
  course: () => import('./Course'),
  plan: () => import('./Plan'),
  cert: () => import('./Cert'),
  privacy: () => import('./Privacy'),
  about: () => import('./About'),
  corrections: () => import('./Corrections'),
  contact: () => import('./Contact'),
  search: () => import('./Search'),
  review: () => import('./Review'),
  terms: () => import('./Terms'),
  notFound: () => import('./NotFound'),
  profile: () => import('../components/Profile'),
  lesson: () => import('../components/Lesson'),
  helper: () => import('../components/Helper'),
};

/**
 * The view for the page a visitor landed on is resolved before React mounts and handed over
 * here, so the first render is the real page: a lazy component suspends once even when its
 * module is already downloaded, and that suspension is a layout shift under the reader.
 */
const resolved = new Map<string, ComponentType<Record<string, unknown>>>();

export function resolveView(name: string, Component: ComponentType<Record<string, unknown>>): void {
  resolved.set(name, Component);
}

const lazyViews = Object.fromEntries(
  Object.entries(viewLoaders).map(([name, load]) => [
    name,
    lazy(load as unknown as () => Promise<{ default: ComponentType<Record<string, unknown>> }>),
  ]),
) as Record<string, ComponentType<Record<string, unknown>>>;

/** The component for a view: the resolved module when the page has one, the lazy wrapper otherwise. */
export function viewFor(name: string): ComponentType<Record<string, unknown>> {
  return resolved.get(name) ?? lazyViews[name] ?? lazyViews.notFound!;
}

/** Every view, for the prerender pass (which renders every route in one process). */
export const preloadViews = (): Promise<unknown[]> =>
  Promise.all(Object.values(viewLoaders).map((load) => load()));

/** The view a path needs, by name, so the page mounts with its real markup and no fallback. */
export function viewNameForPath(path: string): keyof typeof viewLoaders {
  const base = path.replace(/\/+$/, '') || '/';
  if (/^(\/en)?\/lesson\//.test(base)) return 'lesson';
  switch (base.replace(/^\/en/, '') || '/') {
    case '/':
      return 'home';
    case '/course':
      return 'course';
    case '/plan':
      return 'plan';
    case '/cert':
      return 'cert';
    case '/privacy':
      return 'privacy';
    case '/about':
      return 'about';
    case '/corrections':
      return 'corrections';
    case '/contact':
      return 'contact';
    case '/search':
      return 'search';
    case '/review':
      return 'review';
    case '/terms':
      return 'terms';
    case '/me':
      return 'profile';
    default:
      return 'notFound';
  }
}
