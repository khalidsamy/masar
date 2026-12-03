import type { Lang } from '../types';
import { T } from './strings';
import type { Loc } from '../types';

export type Key = keyof typeof T;

/** Translate a key for the given language, falling back to the key itself. */
export function tt(key: string, lang: Lang): string {
  const entry: unknown = (T as unknown as Record<string, Loc | undefined>)[key];
  if (entry && typeof entry === 'object' && lang in entry) {
    const value = (entry as Record<string, unknown>)[lang];
    if (typeof value === 'string') return value;
  }
  return String(key);
}
