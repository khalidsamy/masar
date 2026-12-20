import { C, todayKey } from './store';
import { exportCode } from './progcode';
import type { Lang, Lesson, Progress } from '../types';

/** A quiz counts as passed at 75% or better (3 of 4). */
export const PASS_RATIO = 0.75;
/** Days without any study time before the review box nudges. */
export const IDLE_DAYS = 3;

export function quizPassed(progress: Progress, lessonId: string): boolean {
  const score = progress.q?.[lessonId];
  return !!score && score.n > 0 && score.ok / score.n >= PASS_RATIO;
}

/** "I can..." lines unlock only when the lesson is marked done and its quiz was passed. */
export function skillsUnlocked(progress: Progress, lessonId: string): boolean {
  return !!progress.done[lessonId] && quizPassed(progress, lessonId);
}

export interface ReviewItem {
  lesson: Lesson;
  pct: number;
}

/** True once at least one quiz or drill score is saved. */
export function hasScores(progress: Progress): boolean {
  return Object.keys(progress.q ?? {}).length > 0 || Object.keys(progress.drills ?? {}).length > 0;
}

/** Lessons with a saved score below 100%, weakest first (quiz and drills combined). */
export function weakestLessons(progress: Progress, limit = 2): ReviewItem[] {
  const items: ReviewItem[] = [];
  for (const lesson of C.lessons) {
    if (!lesson.ready) continue;
    const q = progress.q?.[lesson.id];
    const d = progress.drills?.[lesson.id];
    const n = (q?.n ?? 0) + (d?.n ?? 0);
    if (!n) continue;
    const pct = Math.round((100 * ((q?.ok ?? 0) + (d?.ok ?? 0))) / n);
    if (pct < 100) items.push({ lesson, pct });
  }
  items.sort((a, b) => a.pct - b.pct);
  return items.slice(0, limit);
}

/** Whole days since the last day with study time, or null when there is none. */
export function idleDays(progress: Progress, today: Date = new Date()): number | null {
  const days = Object.keys(progress.act ?? {}).filter((d) => (progress.act?.[d] ?? 0) > 0).sort();
  const last = days[days.length - 1];
  if (!last) return null;
  const [y, m, d] = last.split('-').map(Number);
  const a = Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1);
  const t = todayKey(today).split('-').map(Number);
  const b = Date.UTC(t[0] ?? 0, (t[1] ?? 1) - 1, t[2] ?? 1);
  return Math.max(0, Math.round((b - a) / 86400000));
}

/**
 * Put an item on tomorrow's list after a miss, a hint or a reveal. An item already due today is
 * left where it is, so a second miss never pushes the return further out.
 */
export function troubled(
  rv: Progress['rv'],
  id: string,
  today: Date = new Date(),
): NonNullable<Progress['rv']> {
  const base = rv ?? {};
  const due = todayKey(today);
  const existing = base[id];
  if (existing && existing.d <= due) return base;
  const [y, m, d] = due.split('-').map(Number);
  const next = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + 1));
  const pad = (n: number): string => String(n).padStart(2, '0');
  const day = `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
  return { ...base, [id]: { b: 0, d: day } };
}

/** Plain-text progress file. It holds the progress code and never the name. */
export function progressText(progress: Progress, lang: Lang): string {
  const lessons = C.lessons.filter((l) => l.ready);
  const done = lessons.filter((l) => progress.done[l.id]).length;
  const code = exportCode(progress);
  const date = todayKey();
  // Say plainly which unlocks were the student's word rather than measured coverage: the file is
  // the record of how the work was earned, so it must not read better than it was.
  const declared = lessons.filter((l) => progress.decl?.[l.id]).map((l) => (typeof l.title === 'string' ? l.title : l.title[lang]));
  if (lang === 'ar') {
    return [
      'مسار: نسخة من تقدمي',
      'تاريخ النسخة: ' + date,
      'الدروس الخالصة: ' + done + ' من ' + lessons.length,
      ...(declared.length ? ['دروس اتفتحت بكلامك إنت مش بقياس من الصفحة: ' + declared.join('، ')] : []),
      '',
      'تقدمك محفوظ على الجهاز اللي بتذاكر عليه بس. لو غيّرت الجهاز أو مسحت بيانات المتصفح هيضيع.',
      'عشان ترجّعه: افتح موقع مسار، ادخل على بروفايلي، الصق الكود اللي تحت في خانة "عندك كود؟" واضغط استورد.',
      'الكود مفيهوش اسمك.',
      '',
      'كود التقدم:',
      code,
      '',
    ].join('\n');
  }
  return [
    'Masar: my progress copy',
    'Copy date: ' + date,
    'Finished lessons: ' + done + ' of ' + lessons.length,
    ...(declared.length ? ['Lessons unlocked by your own word, not measured on the page: ' + declared.join(', ')] : []),
    '',
    'Your progress is saved only on the device you study on. If you change devices or clear browser data it is lost.',
    'To restore it: open Masar, go to My profile, paste the code below into "Have a code?" and press Import.',
    'The code does not include your name.',
    '',
    'Progress code:',
    code,
    '',
  ].join('\n');
}

export function downloadProgress(progress: Progress, lang: Lang): void {
  const blob = new Blob([progressText(progress, lang)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'masar-progress-' + todayKey() + '.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
