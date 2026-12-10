/**
 * Lesson video watch progress.
 *
 * Device only: its own storage key per lesson, never part of the progress code. What it stores is
 * coverage, not effort: one slot per second of the video, filled only when playback actually
 * covered that second, plus the fraction of a second still owed from the last report. Replaying
 * the same stretch does not fill anything new, and jumping ahead fills nothing, because the
 * component only reports the part of a jump that real elapsed time can account for.
 *
 * A record is bound to one YouTube video id: replacing a lesson's video starts the count again.
 */
const VERSION = 2;

export const WATCH_TARGET = 0.5;

export interface WatchState {
  /** Version of this record shape. Older records are ignored rather than trusted. */
  ver: number;
  /** YouTube video id the record belongs to. */
  v: string;
  /** Video length in seconds. */
  d: number;
  /** One character per second: "1" covered, "0" not. */
  b: string;
  /** Seconds of real playback not yet credited to a slot, always under 1. */
  f: number;
}

const key = (id: string): string => 'm_watch_' + id;

const slotsFor = (duration: number): number => Math.max(1, Math.ceil(duration));

function blank(videoId: string, duration: number): WatchState {
  return { ver: VERSION, v: videoId, d: duration, b: '0'.repeat(slotsFor(duration)), f: 0 };
}

/** A stored record is only used when it is well formed and belongs to this video. */
function normalize(raw: unknown, videoId: string): WatchState | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Partial<WatchState>;
  if (record.ver !== VERSION || record.v !== videoId) return null;
  if (typeof record.d !== 'number' || !Number.isFinite(record.d) || record.d <= 0) return null;
  if (typeof record.b !== 'string' || !/^[01]+$/.test(record.b)) return null;
  const slots = slotsFor(record.d);
  if (record.b.length > slots + 60) return null;
  const f = typeof record.f === 'number' && Number.isFinite(record.f) && record.f >= 0 && record.f < 1 ? record.f : 0;
  return { ver: VERSION, v: videoId, d: record.d, b: record.b.slice(0, slots).padEnd(slots, '0'), f };
}

/**
 * The student's own word that they watched on YouTube because the player would not load. It now
 * lives in the progress record itself, so it travels with the progress code and reads as declared
 * wherever progress is shown. This reads the older device-only marker so an unlock given before
 * that change is not lost on the next visit.
 */
export function loadLegacyDeclared(lessonId: string): boolean {
  try {
    return localStorage.getItem('m_selfwatch_' + lessonId) === '1';
  } catch {
    return false;
  }
}

const triesKey = (id: string): string => 'm_watchtry_' + id;
const triesAtKey = (id: string): string => 'm_watchtryat_' + id;
/** A failure from another day says nothing about this one, so the count expires. */
const TRIES_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Failed attempts kept across a reload. A student whose video will not load is exactly the one who
 * reloads, so the retry that earns the escape line has to survive one.
 */
export function loadTries(lessonId: string): number {
  try {
    const raw = Number(localStorage.getItem(triesKey(lessonId)));
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    const at = Number(localStorage.getItem(triesAtKey(lessonId)));
    if (!Number.isFinite(at) || at <= 0 || Date.now() - at > TRIES_TTL_MS) {
      localStorage.removeItem(triesKey(lessonId));
      localStorage.removeItem(triesAtKey(lessonId));
      return 0;
    }
    return Math.min(99, Math.floor(raw));
  } catch {
    return 0;
  }
}

export function saveTries(lessonId: string, count: number): void {
  try {
    const next = Math.min(99, Math.max(0, Math.floor(count)));
    if (next === 0) {
      localStorage.removeItem(triesKey(lessonId));
      localStorage.removeItem(triesAtKey(lessonId));
      return;
    }
    localStorage.setItem(triesKey(lessonId), String(next));
    localStorage.setItem(triesAtKey(lessonId), String(Date.now()));
  } catch {
    /* storage blocked: the count lasts for this visit only */
  }
}

export function loadWatch(lessonId: string, videoId: string): WatchState | null {
  try {
    const raw = localStorage.getItem(key(lessonId));
    if (!raw) return null;
    return normalize(JSON.parse(raw), videoId);
  } catch {
    return null;
  }
}

/** True when the record reached storage. False means this device will not remember the progress. */
export function saveWatch(lessonId: string, state: WatchState): boolean {
  try {
    localStorage.setItem(key(lessonId), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Two records for the same video combine by keeping the most covered seconds of each. */
export function mergeWatch(a: WatchState | null, b: WatchState | null): WatchState | null {
  if (!a) return b;
  if (!b) return a;
  if (a.v !== b.v || a.ver !== b.ver) return a.d >= b.d ? a : b;
  const slots = slotsFor(Math.max(a.d, b.d));
  const longer = a.d >= b.d ? a : b;
  const bits = longer.b.padEnd(slots, '0').split('');
  const other = (a.d >= b.d ? b : a).b;
  for (let i = 0; i < other.length && i < bits.length; i += 1) if (other[i] === '1') bits[i] = '1';
  return { ver: VERSION, v: longer.v, d: longer.d, b: bits.join(''), f: Math.max(a.f, b.f) };
}

export function watchedFraction(state: WatchState | null): number {
  if (!state || state.d <= 0) return 0;
  let covered = 0;
  for (let i = 0; i < state.b.length; i += 1) if (state.b[i] === '1') covered += 1;
  return Math.min(1, covered / state.d);
}

/**
 * Credit the stretch of playback between two player positions. Only whole seconds of the reported
 * length are credited, and each second is credited once, so replaying a stretch adds nothing.
 */
export function addPlayed(
  state: WatchState | null,
  videoId: string,
  duration: number,
  from: number,
  to: number,
): { state: WatchState; changed: boolean } {
  const base = state && state.v === videoId && Number.isFinite(state.d) && Math.abs(state.d - duration) < 1
    ? state
    : blank(videoId, Number.isFinite(duration) && duration > 0 ? duration : 0);
  if (base.d <= 0) return { state: base, changed: false };
  const start = Math.max(0, Math.min(base.d, from));
  const end = Math.max(0, Math.min(base.d, to));
  const played = end - start;
  if (!(played > 0)) return { state: base, changed: false };
  const owed = played + base.f;
  let whole = Math.floor(owed);
  const rest = owed - whole;
  if (whole <= 0) return { state: { ...base, f: Math.min(0.999, rest) }, changed: false };
  const bits = base.b.split('');
  // Credit only the seconds this stretch actually covered: replaying a stretch that is already
  // covered fills nothing, and the credit never spills past the end of the stretch.
  let remaining = whole;
  let cursor = Math.floor(start);
  const limit = Math.min(bits.length - 1, Math.max(cursor, Math.ceil(end) - 1));
  let changed = false;
  while (remaining > 0 && cursor <= limit) {
    if (bits[cursor] === '0') {
      bits[cursor] = '1';
      changed = true;
      remaining -= 1;
    }
    cursor += 1;
  }
  return { state: { ...base, b: bits.join(''), f: Math.min(0.999, rest) }, changed };
}

const PRACTICE_PREFIX = 'm_pdone_';

// Practice has no gradable signal: the exercise ships with its own answers on the page. So
// "practice finished" is the student pressing the button at the end of the practice section,
// remembered per device the same way the watch state is.
export const loadPracticeDone = (lessonId: string): boolean => {
  try {
    return localStorage.getItem(PRACTICE_PREFIX + lessonId) === '1';
  } catch {
    return false;
  }
};

export const savePracticeDone = (lessonId: string): void => {
  try {
    localStorage.setItem(PRACTICE_PREFIX + lessonId, '1');
  } catch {
    /* storage blocked: the quiz stays locked until the lesson is marked done */
  }
};

/**
 * The practice gate, in one place.
 *
 * The lesson page and the plan page must agree on this, so both call this function rather than
 * each writing the rule out. A lesson with no video is never gated, a finished lesson is open,
 * the student's own word opens it, and otherwise it takes real coverage of the video.
 */
export function isPracticeLocked(input: {
  videoId: string;
  done: boolean;
  declared: boolean;
  fraction: number;
}): boolean {
  if (!input.videoId) return false;
  if (input.done) return false;
  if (input.declared) return false;
  return input.fraction < WATCH_TARGET;
}
