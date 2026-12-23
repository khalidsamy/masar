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
  subscribed: () => import('./Subscribed'),
  search: () => import('./Search'),
  notFound: () => import('./NotFound'),
  profile: () => import('../components/Profile'),
  lesson: () => import('../components/Lesson'),
  helper: () => import('../components/Helper'),
};

/** Every view, for the prerender pass (which renders every route in one process). */
export const preloadViews = (): Promise<unknown[]> =>
  Promise.all(Object.values(viewLoaders).map((load) => load()));

/** The single view a path needs, so the page mounts with its real markup and no fallback. */
export function loaderForPath(path: string): (() => Promise<unknown>) | null {
  const base = path.replace(/\/+$/, '') || '/';
  if (/^(\/en)?\/lesson\//.test(base)) return viewLoaders.lesson;
  switch (base.replace(/^\/en/, '') || '/') {
    case '/':
      return viewLoaders.home;
    case '/course':
      return viewLoaders.course;
    case '/plan':
      return viewLoaders.plan;
    case '/cert':
      return viewLoaders.cert;
    case '/privacy':
      return viewLoaders.privacy;
    case '/about':
      return viewLoaders.about;
    case '/corrections':
      return viewLoaders.corrections;
    case '/contact':
      return viewLoaders.contact;
    case '/subscribed':
      return viewLoaders.subscribed;
    case '/search':
      return viewLoaders.search;
    case '/me':
      return viewLoaders.profile;
    default:
      return viewLoaders.notFound;
  }
}
