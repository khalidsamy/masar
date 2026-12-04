import type { Block, Loc } from '../types';

export type Platform = 'web' | 'desktop';

const KEY = 'm_plat';
const SEEN = 'm_plat_seen';

/** Saved platform choice. Defaults to the web version. Stored on this device only. */
export function loadPlatform(): Platform {
  try {
    return localStorage.getItem(KEY) === 'desktop' ? 'desktop' : 'web';
  } catch {
    return 'web';
  }
}

export function savePlatform(platform: Platform): void {
  try {
    localStorage.setItem(KEY, platform);
    localStorage.setItem(SEEN, '1');
  } catch {
    /* storage blocked: the choice stays in memory for this visit */
  }
}

export function platformHintSeen(): boolean {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
}

/** A step that differs between Excel for the web and Excel on Windows. Holds plain blocks only (p, ol, ul, note). */
export interface AltBlock {
  web: Block[];
  desktop: Block[];
  /** Microsoft Support page the desktop wording was read from. */
  source: { t: Loc; url: string };
}

export function hasAlt(blocks: Block[] | undefined): boolean {
  return !!blocks?.some((block) => block[0] === 'alt');
}
