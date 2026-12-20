import { C } from './store';
import { PRACTICE } from '../data/practice';
import type { Progress } from '../types';

const PREFIX = 'MASAR1.';
const MAX_CODE = 20000;
const MAX_DAY_SECONDS = 86400;

type Score = { ok: number; n: number };
type Rv = NonNullable<Progress['rv']>;

interface Payload {
  v: 1;
  done: string[];
  act: Record<string, number>;
  q: Record<string, Score>;
  drills: Record<string, Score>;
  decl: string[];
  rv: Rv;
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(code: string): string {
  const binary = atob(code);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/** Encode progress as a short text code. The name is never included. */
export function exportCode(progress: Progress): string {
  const payload: Payload = {
    v: 1,
    done: Object.keys(progress.done).filter((id) => progress.done[id]),
    act: progress.act ?? {},
    q: progress.q ?? {},
    drills: progress.drills ?? {},
    decl: Object.keys(progress.decl ?? {}).filter((id) => progress.decl?.[id]),
    rv: progress.rv ?? {},
  };
  return PREFIX + toBase64(JSON.stringify(payload));
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1e7;

function cleanScores(input: unknown, ids: Set<string>): Record<string, Score> {
  const out: Record<string, Score> = {};
  if (!input || typeof input !== 'object') return out;
  for (const [key, entry] of Object.entries(input as Record<string, unknown>)) {
    if (!ids.has(key) || !entry || typeof entry !== 'object') continue;
    const { ok, n } = entry as Record<string, unknown>;
    if (isCount(ok) && isCount(n) && ok <= n) out[key] = { ok, n };
  }
  return out;
}

/** Parse a code. Returns null when it is not a valid Masar progress code. */
const ITEM_IDS = new Set(Object.values(PRACTICE).flat().map((item) => item.id));
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The review schedule, kept only for items that exist and days that look like days. */
function cleanRv(input: unknown): Rv {
  const out: Rv = {};
  if (!input || typeof input !== 'object') return out;
  for (const [id, row] of Object.entries(input as Record<string, unknown>)) {
    if (!ITEM_IDS.has(id) || !row || typeof row !== 'object') continue;
    const { b, d } = row as Record<string, unknown>;
    if (typeof b === 'number' && Number.isInteger(b) && b >= 0 && b <= 9 && typeof d === 'string' && DAY.test(d)) {
      out[id] = { b, d };
    }
  }
  return out;
}

export function parseCode(raw: string): Progress | null {
  const code = raw.replace(/\s+/g, '');
  if (!code.startsWith(PREFIX) || code.length > MAX_CODE) return null;
  try {
    const data: unknown = JSON.parse(fromBase64(code.slice(PREFIX.length)));
    if (!data || typeof data !== 'object') return null;
    const obj = data as Record<string, unknown>;
    if (obj.v !== 1 || !Array.isArray(obj.done)) return null;
    const ids = new Set(C.lessons.map((l) => l.id));
    const done: Record<string, true> = {};
    for (const id of obj.done) if (typeof id === 'string' && ids.has(id)) done[id] = true;
    const decl: Record<string, true> = {};
    // A code written before this field existed carries no decl list, so a declared unlock reads as
    // measured there. That is the honest default: the alternative is to claim coverage nobody saw.
    if (Array.isArray(obj.decl)) {
      for (const id of obj.decl) if (typeof id === 'string' && ids.has(id)) decl[id] = true;
    }
    const act: Record<string, number> = {};
    if (obj.act && typeof obj.act === 'object') {
      for (const [day, secs] of Object.entries(obj.act as Record<string, unknown>)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && isCount(secs) && secs <= MAX_DAY_SECONDS) act[day] = secs;
      }
    }
    return { done, decl, name: '', act, q: cleanScores(obj.q, ids), drills: cleanScores(obj.drills, ids), rv: cleanRv(obj.rv) };
  } catch {
    return null;
  }
}

function furthest(a: Score | undefined, b: Score | undefined): Score | undefined {
  if (!a) return b;
  if (!b) return a;
  if (b.n !== a.n) return b.n > a.n ? b : a;
  return b.ok > a.ok ? b : a;
}

function mergeScores(a: Record<string, Score> = {}, b: Record<string, Score> = {}): Record<string, Score> {
  const out: Record<string, Score> = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const pick = furthest(a[key], b[key]);
    if (pick) out[key] = pick;
  }
  return out;
}

/** Earlier due date wins, so merging two devices never quietly postpones an item. */
function mergeRv(a: Rv = {}, b: Rv = {}): Rv {
  const out: Rv = { ...a };
  for (const [id, row] of Object.entries(b)) {
    const mine = out[id];
    if (!mine || row.d < mine.d || (row.d === mine.d && row.b < mine.b)) out[id] = row;
  }
  return out;
}

/** Merge two progress records: per lesson the furthest wins; per day the larger time wins. Keeps the local name. */
export function mergeProgress(local: Progress, incoming: Progress): Progress {
  const done: Record<string, true> = { ...local.done };
  for (const id of Object.keys(incoming.done)) done[id] = true;
  const act: Record<string, number> = { ...(local.act ?? {}) };
  for (const [day, secs] of Object.entries(incoming.act ?? {})) act[day] = Math.max(act[day] ?? 0, secs);
  return {
    ...local,
    done,
    decl: { ...(local.decl ?? {}), ...(incoming.decl ?? {}) },
    act,
    q: mergeScores(local.q, incoming.q),
    drills: mergeScores(local.drills, incoming.drills),
    rv: mergeRv(local.rv, incoming.rv),
  };
}

export function hasProgress(progress: Progress): boolean {
  return (
    Object.keys(progress.done).length > 0 ||
    Object.keys(progress.act ?? {}).length > 0 ||
    Object.keys(progress.q ?? {}).length > 0 ||
    Object.keys(progress.decl ?? {}).length > 0
  );
}
