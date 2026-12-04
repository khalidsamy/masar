import { C, tr } from '../lib/store';
import { pathForLesson } from '../lib/routes';
import type { Lang, Progress } from '../types';

/** True once the learner did anything: finished a lesson, spent time, or answered a quiz. */
export function hasActivity(prog: Progress): boolean {
  return Object.keys(prog.done).length > 0 || Object.keys(prog.act ?? {}).length > 0 || Object.keys(prog.q ?? {}).length > 0;
}

interface ResumeCardProps {
  lang: Lang;
  prog: Progress;
}

/** "Continue where you stopped" bar for returning learners. Shows nothing before the first activity. */
export default function ResumeCard({ lang, prog }: ResumeCardProps) {
  if (!hasActivity(prog)) return null;
  const lessons = C.lessons.filter((l) => l.ready);
  const next = lessons.find((l) => !prog.done[l.id]);
  const href = next ? pathForLesson(next.id) : '/cert/';
  const label = next
    ? (lang === 'ar' ? 'كمّل من حيث وقفت' : 'Continue where you stopped')
    : (lang === 'ar' ? 'خلصت كل الدروس' : 'You finished every lesson');
  const sub = next ? tr(next.title, lang) : (lang === 'ar' ? 'استلم شهادة الإتمام' : 'Get your completion certificate');
  return (
    <a className="resume" href={href}>
      <span>
        <small>{label}</small>
        <b>{sub}</b>
      </span>
      <span className="go" aria-hidden="true">←</span>
    </a>
  );
}
