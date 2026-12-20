import type { Lang, Loc, Progress } from '../types';
import { COURSE } from '../data/content';

export const C = COURSE;
export const AI = 'https://masar-ai.masarlearn.workers.dev/';

/** Pick the value for the active language from a bilingual object. */
export function tr(value: Loc | string | undefined, lang: Lang): string {
  if (value == null) return '';
  return typeof value === 'string' ? value : value[lang];
}

/** Pick the language list from a bilingual list object. */
export function trList(value: Record<Lang, string[]> | undefined, lang: Lang): string[] {
  return value?.[lang] ?? [];
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"]/g, (c) => ESCAPES[c] ?? c);
}

const PROGRESS_KEY = 'm_prog';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function loadProg(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    // A hand-edited or half-written record must not blank the profile or throw later, so each
    // part is kept only when it has the shape the rest of the app expects.
    if (isRecord(parsed) && isRecord(parsed.done)) {
      const p = parsed as unknown as Progress;
      return {
        done: p.done,
        name: typeof p.name === 'string' ? p.name : '',
        ...(isRecord(p.act) ? { act: p.act as Progress['act'] } : {}),
        ...(isRecord(p.q) ? { q: p.q as Progress['q'] } : {}),
        ...(isRecord(p.drills) ? { drills: p.drills as Progress['drills'] } : {}),
        ...(isRecord(p.decl) ? { decl: p.decl as Progress['decl'] } : {}),
        ...(isRecord(p.rv) ? { rv: p.rv as Progress['rv'] } : {}),
        ...(typeof p.certDate === 'string' ? { certDate: p.certDate } : {}),
        ...(typeof p.xpBest === 'number' && Number.isFinite(p.xpBest) ? { xpBest: p.xpBest } : {}),
      };
    }
  } catch {
    /* corrupt or unavailable storage: start fresh */
  }
  return { done: {}, name: '' };
}

export function saveProg(progress: Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    /* storage full or blocked: progress stays in memory */
  }
}

export function todayKey(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addTime(progress: Progress, seconds: number): Progress {
  const key = todayKey();
  const next: Progress = { ...progress, act: { ...(progress.act ?? {}) } };
  next.act![key] = (next.act![key] ?? 0) + seconds;
  saveProg(next);
  return next;
}

export function streakDays(progress: Progress): number {
  const act = progress.act ?? {};
  const cursor = new Date();
  if (!act[todayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
  let days = 0;
  while (act[todayKey(cursor)] && days < 2000) {
    days += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

export function totalMins(progress: Progress): number {
  const act = progress.act ?? {};
  const seconds = Object.values(act).reduce((sum, s) => sum + s, 0);
  return Math.round(seconds / 60);
}

export function quizAcc(progress: Progress): number | null {
  const quiz = progress.q ?? {};
  let ok = 0;
  let total = 0;
  for (const entry of Object.values(quiz)) {
    ok += entry.ok;
    total += entry.n;
  }
  return total ? Math.round((100 * ok) / total) : null;
}

export function ytId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  return match?.[1] ?? null;
}
