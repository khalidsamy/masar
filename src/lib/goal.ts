import { todayKey } from './store';
import type { Progress } from '../types';

const KEY = 'm_goal';
/** Weekly study goals offered, in minutes. */
export const GOALS = [60, 120, 180, 240] as const;

/** Saved goal in minutes, or 0 when none is set. Stored on this device only, never in the progress code. */
export function loadGoal(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return (GOALS as readonly number[]).includes(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function saveGoal(minutes: number): void {
  try {
    if (minutes > 0) localStorage.setItem(KEY, String(minutes));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the goal stays in memory for this visit */
  }
}

/** Whole minutes studied over the last 7 days, today included. */
export function weekMinutes(progress: Progress, today: Date = new Date()): number {
  const cursor = new Date(today);
  let seconds = 0;
  for (let i = 0; i < 7; i += 1) {
    seconds += progress.act?.[todayKey(cursor)] ?? 0;
    cursor.setDate(cursor.getDate() - 1);
  }
  return Math.round(seconds / 60);
}
