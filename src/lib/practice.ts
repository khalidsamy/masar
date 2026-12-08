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
}

export const emptyRecord = (): PracticeRecord => ({ v: PRACTICE_VERSION, items: {} });

export function loadPractice(lessonId: string): { record: PracticeRecord; broken: boolean; legacy: boolean } {
  let legacy = false;
  try {
    legacy = localStorage.getItem(LEGACY_PREFIX + lessonId) === '1';
  } catch {
    legacy = false;
  }
  try {
    const raw = localStorage.getItem(PREFIX + lessonId);
    if (!raw) return { record: emptyRecord(), broken: false, legacy };
    const parsed = JSON.parse(raw) as PracticeRecord;
    if (!parsed || parsed.v !== PRACTICE_VERSION || !parsed.items || typeof parsed.items !== 'object') {
      return { record: emptyRecord(), broken: true, legacy };
    }
    return { record: parsed, broken: false, legacy };
  } catch {
    return { record: emptyRecord(), broken: true, legacy };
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
  if (row.ok) return 'solved';
  if (row.revealed) return 'revealed';
  if (item.kind === 'log' && row.tries > 0) return 'logged';
  return 'open';
}

export function summarize(items: PracticeItem[], record: PracticeRecord, broken: boolean, legacy = false): PracticeSummary {
  const counts = { solved: 0, logged: 0, revealed: 0, open: 0 };
  for (const item of items) counts[itemState(item, record)] += 1;
  const total = items.length;
  const done = total === 0 || broken || legacy || counts.open === 0;
  return { ...counts, total, done, broken };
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

export function wrongReason(item: PracticeItem, input: string, choice: number | null): PracticeWrong | null {
  const key = item.kind === 'choice' ? (choice === null ? null : String(choice)) : input.trim();
  if (key === null) return null;
  return item.wrong.find((row) => row.match === key) ?? null;
}
