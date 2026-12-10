/**
 * Study plan maths for the /plan page.
 *
 * The lesson order belongs to the course, so this file never reorders it: it only lays the
 * lessons, in order, on the days a student says they study. The start day and the number of
 * study days per week are the student's; both are kept on this device only, like the rest of
 * the progress.
 *
 * All date arithmetic is calendar arithmetic on a plain YYYY-MM-DD string, never milliseconds:
 * Egypt runs daylight saving again, and a plan that crosses a transition must not drift a day.
 */
export interface PlanSettings {
  /** First day of the plan, as a local calendar date (YYYY-MM-DD). */
  start: string;
  /** Study days per week, 1 to 7. */
  perWeek: number;
}

export const DEFAULT_PER_WEEK = 3;
export const PER_WEEK_CHOICES = [1, 2, 3, 4, 5, 6, 7];

/** A stored start date further out than this from today is treated as corrupt. */
const MAX_DRIFT_DAYS = 400;

const KEY = 'm_plan';

/** Local calendar date as YYYY-MM-DD. Never toISOString(): that answers in UTC, which is yesterday before 02:00 here. */
export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

export function todayISO(): string {
  return isoDate(new Date());
}

export function isISO(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** 0 = Saturday ... 6 = Friday, the week an Arabic reader expects to see first. */
export function weekIndex(iso: string): number {
  const day = new Date(iso + 'T00:00:00Z').getUTCDay();
  return (day + 1) % 7;
}

/** Calendar-day arithmetic on a date string, so a daylight saving change cannot shift a day. */
export function addDays(iso: string, days: number): string {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The Saturday that opens the week containing this date. Display only; the plan is anchored to the student's own day. */
export function weekStart(iso: string): string {
  return addDays(iso, -weekIndex(iso));
}

function clampPerWeek(value: unknown): number {
  return typeof value === 'number' && value >= 1 && value <= 7 ? Math.round(value) : DEFAULT_PER_WEEK;
}

export function loadPlan(): PlanSettings {
  const today = todayISO();
  const fallback: PlanSettings = { start: today, perWeek: DEFAULT_PER_WEEK };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const start = (parsed as { start?: unknown }).start;
    const perWeek = (parsed as { perWeek?: unknown }).perWeek;
    if (typeof start !== 'string' || !isISO(start)) return { start: today, perWeek: clampPerWeek(perWeek) };
    const earliest = addDays(today, -MAX_DRIFT_DAYS);
    const latest = addDays(today, MAX_DRIFT_DAYS);
    const safeStart = start < earliest || start > latest ? today : start;
    return { start: safeStart, perWeek: clampPerWeek(perWeek) };
  } catch {
    /* storage blocked: the plan lasts this visit */
    return fallback;
  }
}

export function savePlan(settings: PlanSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage blocked: the plan lasts this visit */
  }
}

export interface PlanSlot {
  date: string;
  lessonId: string;
}

/**
 * Lay the lessons, in the order given, on the student's study days, starting on the day they
 * picked. Lesson k sits k study days in: each week the study days are spread evenly from the
 * start day, so three days a week means the start day, then two days later, then three days
 * after that, and the pattern repeats every seven days. Nothing is skipped and nothing moves.
 */
export function planSlots(lessonIds: string[], settings: PlanSettings): PlanSlot[] {
  const perWeek = clampPerWeek(settings.perWeek);
  return lessonIds.map((lessonId, k) => {
    const week = Math.floor(k / perWeek);
    const within = k % perWeek;
    const offset = week * 7 + Math.round((within * 7) / perWeek);
    return { date: addDays(settings.start, offset), lessonId };
  });
}
