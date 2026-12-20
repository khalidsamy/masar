import type { PracticeItem, PracticeWrong } from '../types';

export const PRACTICE_VERSION = 1;
const PREFIX = 'm_practice_';
/** The flag the previous build used: one press of the button at the end of practice. */
const LEGACY_PREFIX = 'm_pdone_';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export interface ItemRecord {
  tries: number;
  ok: boolean;
  revealed: boolean;
  /** What the student typed for a log item, kept so it survives a reload. Capped at ENTRY_MAX. */
  entry?: string;
}

export interface PracticeRecord {
  v: number;
  items: Record<string, ItemRecord>;
}

export type ItemState = 'solved' | 'logged' | 'revealed' | 'open';

export interface PracticeSummary {
  solved: number;
  logged: number;
  revealed: number;
  open: number;
  total: number;
  /** True when the practice step may open the quiz. Fail-open on a broken or missing record. */
  done: boolean;
  /** The stored record exists but cannot be read, so the gate passes and the page says so. */
  broken: boolean;
  /** An old build's "pressed the button" flag is set for this lesson. */
  legacy: boolean;
  /** This browser refuses to store anything, so nothing here can lock the quiz. */
  unsavable: boolean;
}

/** Longest log entry kept: a number never needs more, and a stray paste must not fill the quota. */
export const ENTRY_MAX = 40;

export const emptyRecord = (): PracticeRecord => ({ v: PRACTICE_VERSION, items: {} });

const isValidRow = (row: unknown): row is ItemRecord => {
  if (!row || typeof row !== 'object') return false;
  const candidate = row as Record<string, unknown>;
  return (
    typeof candidate.tries === 'number' &&
    Number.isFinite(candidate.tries) &&
    typeof candidate.ok === 'boolean' &&
    typeof candidate.revealed === 'boolean' &&
    (candidate.entry === undefined || typeof candidate.entry === 'string')
  );
};

/** Writes and removes a throwaway key: false when this browser will not store anything at all. */
export function canSave(lessonId: string): boolean {
  const probe = PREFIX + lessonId + '_probe';
  try {
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function loadPractice(lessonId: string): {
  record: PracticeRecord;
  broken: boolean;
  legacy: boolean;
  unsavable: boolean;
} {
  const unsavable = !canSave(lessonId);
  let legacy = false;
  try {
    legacy = localStorage.getItem(LEGACY_PREFIX + lessonId) === '1';
  } catch {
    legacy = false;
  }
  try {
    const raw = localStorage.getItem(PREFIX + lessonId);
    if (!raw) return { record: emptyRecord(), broken: false, legacy, unsavable };
    const parsed = JSON.parse(raw) as PracticeRecord;
    if (!parsed || parsed.v !== PRACTICE_VERSION || !parsed.items || typeof parsed.items !== 'object') {
      return { record: emptyRecord(), broken: true, legacy, unsavable };
    }
    for (const key of Object.keys(parsed.items)) {
      if (!isValidRow(parsed.items[key])) return { record: emptyRecord(), broken: true, legacy, unsavable };
    }
    return { record: parsed, broken: false, legacy, unsavable };
  } catch {
    return { record: emptyRecord(), broken: true, legacy, unsavable };
  }
}

export function savePractice(lessonId: string, record: PracticeRecord): boolean {
  try {
    localStorage.setItem(PREFIX + lessonId, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function itemState(item: PracticeItem, record: PracticeRecord): ItemState {
  const row = record.items[item.id];
  if (!row) return 'open';
  // A revealed item is never reported as solved, even if the student then types the answer in.
  if (row.revealed) return 'revealed';
  if (row.ok) return 'solved';
  if (item.kind === 'log' && (row.entry !== undefined || row.tries > 0)) return 'logged';
  return 'open';
}

export function summarize(
  items: PracticeItem[],
  record: PracticeRecord,
  broken: boolean,
  legacy = false,
  unsavable = false,
): PracticeSummary {
  const counts = { solved: 0, logged: 0, revealed: 0, open: 0 };
  for (const item of items) counts[itemState(item, record)] += 1;
  const total = items.length;
  // Fail-open: a record we cannot read, an old flag, or a browser that cannot store anything
  // never holds the quiz shut.
  const done = total === 0 || broken || legacy || unsavable || counts.open === 0;
  return { ...counts, total, done, broken, legacy, unsavable };
}

/** Reads digits typed on any Arabic or Persian keyboard, and Arabic separators. */
export function normalizeNumber(input: string): number | null {
  let text = input.trim();
  text = text.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
  text = text.replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)));
  text = text.replace(/[٬,\u066c]/g, '').replace(/[٫\u066b]/g, '.');
  text = text.replace(/\s+/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  return Number(text);
}

export function checkNumber(item: PracticeItem, input: string): boolean {
  const value = normalizeNumber(input);
  if (value === null || item.value === undefined) return false;
  const tolerance = item.tolerance ?? 0;
  return Math.abs(value - item.value) <= tolerance + 1e-9;
}

/** The reason line for this wrong answer, matched on the number itself so Arabic digits still hit. */
export function wrongReason(item: PracticeItem, input: string, choice: number | null): PracticeWrong | null {
  if (item.kind === 'choice') {
    if (choice === null) return null;
    return item.wrong.find((row) => row.match === String(choice)) ?? null;
  }
  const value = normalizeNumber(input);
  if (value === null) return null;
  return (
    item.wrong.find((row) => {
      const known = normalizeNumber(row.match);
      return known !== null && Math.abs(known - value) < 1e-9;
    }) ?? null
  );
}

/** Days until an item returns, by box. Three right answers, each after its gap, retire it. */
export const LADDER = [1, 3, 7] as const;

export interface Grade {
  ok: boolean;
  /** Not a number at all: nothing is marked and no try is spent. */
  format: boolean;
  why: PracticeWrong | null;
}

/** One marker for lesson and review. Null when nothing was entered. */
export function grade(item: PracticeItem, raw: string, choice: number | null): Grade | null {
  if (item.kind === 'log') return null;
  if (item.kind === 'choice') {
    if (choice === null) return null;
    const ok = item.answer === choice;
    return { ok, format: false, why: ok ? null : wrongReason(item, '', choice) };
  }
  if (!raw.trim()) return null;
  if (normalizeNumber(raw) === null) return { ok: false, format: true, why: null };
  const ok = checkNumber(item, raw);
  return { ok, format: false, why: ok ? null : wrongReason(item, raw, null) };
}
