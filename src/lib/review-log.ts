/**
 * The last quick review a student took, kept on this device.
 *
 * It lives in its own key, like the weekly goal, because it is not part of the progress record and
 * not part of the progress code: a review score is a note to the student, not a lesson finished.
 * Nothing here is sent anywhere.
 */
const KEY = 'm_review_log';

export interface ReviewLog {
  /** How many were right. */
  ok: number;
  /** How many questions the set had. */
  n: number;
  /** When it was taken, in milliseconds. */
  ts: number;
}

/** The last review, or null when there is none or the stored value is not readable. */
export function loadReviewLog(): ReviewLog | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return null;
    const { ok, n, ts } = raw as Partial<ReviewLog>;
    if (typeof ok !== 'number' || typeof n !== 'number' || typeof ts !== 'number') return null;
    if (!Number.isFinite(ok) || !Number.isFinite(n) || n <= 0 || ok < 0 || ok > n) return null;
    return { ok, n, ts };
  } catch {
    return null;
  }
}

export function saveReviewLog(log: ReviewLog): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* storage blocked: the page still shows this set's score, it just will not remember it */
  }
}
