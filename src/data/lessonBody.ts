import type { Block, Lang } from '../types';

type Body = Record<Lang, Block[]>;

/** One dynamic import per lesson, so a lesson body ships only on its own page. */
const loaders: Record<string, () => Promise<{ default: Body }>> = {
  l0: () => import('./lessons/l0'),
  l1: () => import('./lessons/l1'),
  l2: () => import('./lessons/l2'),
  l3: () => import('./lessons/l3'),
  l4: () => import('./lessons/l4'),
  l5: () => import('./lessons/l5'),
  l6: () => import('./lessons/l6'),
};

const cache = new Map<string, Body>();

/** Body already loaded for this lesson, or undefined while its chunk is on the way. */
export function bodyFor(id: string | undefined): Body | undefined {
  return id ? cache.get(id) : undefined;
}

export function loadLessonBody(id: string): Promise<Body | undefined> {
  const hit = cache.get(id);
  if (hit) return Promise.resolve(hit);
  const load = loaders[id];
  if (!load) return Promise.resolve(undefined);
  return load().then((mod) => {
    cache.set(id, mod.default);
    return mod.default;
  });
}

/** Prerender step: fill every body so the server render stays synchronous. */
export async function preloadAllLessonBodies(): Promise<void> {
  await Promise.all(Object.keys(loaders).map((id) => loadLessonBody(id)));
}
