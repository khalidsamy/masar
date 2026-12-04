import { useEffect, useState } from 'react';
import { C, tr } from '../lib/store';
import { GOALS, loadGoal, saveGoal, weekMinutes } from '../lib/goal';
import { PASS_RATIO, quizPassed } from '../lib/review';
import type { Lang, Progress } from '../types';

interface Props {
  lang: Lang;
  prog: Progress;
}

/** Optional weekly study goal. Counts the last 7 days of study time already tracked. */
export function WeeklyGoal({ lang, prog }: Props) {
  const [goal, setGoal] = useState(0);
  useEffect(() => setGoal(loadGoal()), []);
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const mins = weekMinutes(prog);
  const pick = (value: number): void => {
    setGoal(value);
    saveGoal(value);
  };
  const reached = goal > 0 && mins >= goal;
  return (
    <section className="goalbox" aria-labelledby="goalh">
      <h2 className="sh" id="goalh">{bi('هدفك الأسبوعي', 'Weekly goal')}</h2>
      <p className="exp">
        {bi(
          'اختياري. بيحسب وقت مذاكرتك في آخر 7 أيام. الهدف محفوظ على الجهاز ده بس.',
          'Optional. It counts your study time over the last 7 days. The goal is saved on this device only.',
        )}
      </p>
      <div className="goalopts" role="group" aria-label={bi('اختار هدف بالدقايق', 'Pick a goal in minutes')}>
        {GOALS.map((value) => (
          <button
            key={value}
            type="button"
            className={'btn ' + (goal === value ? '' : 'ghost')}
            aria-pressed={goal === value}
            onClick={() => pick(value)}
          >
            <span className="num-run">{value}</span> {bi('دقيقة', 'min')}
          </button>
        ))}
        {goal > 0 && (
          <button type="button" className="btn ghost" onClick={() => pick(0)}>{bi('من غير هدف', 'No goal')}</button>
        )}
      </div>
      {goal > 0 && (
        <>
          <div className="skb" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(mins, goal)}>
            <span style={{ width: Math.min(100, Math.round((100 * mins) / goal)) + '%' }} />
          </div>
          <p className="exp">
            <span className="num-run">{mins}</span> {bi('من', 'of')} <span className="num-run">{goal}</span> {bi('دقيقة آخر 7 أيام.', 'min in the last 7 days.')}{' '}
            {reached ? bi('وصلت للهدف. برافو.', 'You reached it. Well done.') : ''}
          </p>
        </>
      )}
    </section>
  );
}

/** Plain checklist of what the completion certificate needs. */
export function CertReadiness({ lang, prog }: Props) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const lessons = C.lessons.filter((l) => l.ready);
  const done = lessons.filter((l) => prog.done[l.id]).length;
  const passed = lessons.filter((l) => quizPassed(prog, l.id)).length;
  const ready = lessons.length > 0 && done === lessons.length;
  const pass = Math.round(PASS_RATIO * 100);
  return (
    <section className="certready" aria-labelledby="crh">
      <h2 className="sh" id="crh">{bi('جاهز للشهادة؟', 'Ready for the certificate?')}</h2>
      <p className="exp">
        {bi(
          'الشهادة بتنزل لما تخلّص كل الدروس المتاحة دلوقتي. نجاح الاختبارات مش شرط، بس بيساعدك تتأكد إنك فاهم. الشهادة من مسار ومش معتمدة من أي جهة.',
          'The certificate unlocks when you finish every lesson that is live now. Passing the quizzes is not required, but it helps you check you understood. It is issued by Masar and is not accredited by any body.',
        )}
      </p>
      <ul className="crlist">
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <b>{tr(lesson.title, lang)}</b>
            <span>{prog.done[lesson.id] ? '✓ ' + bi('خلصان', 'Finished') : bi('لسه', 'Not yet')}</span>
            <span>{quizPassed(prog, lesson.id) ? '✓ ' + bi(`اختبار ${pass}% أو أكتر`, `Quiz ${pass}% or more`) : bi(`اختبار ${pass}% أو أكتر: لسه`, `Quiz ${pass}% or more: not yet`)}</span>
          </li>
        ))}
      </ul>
      <p className="exp">
        <span className="num-run">{done}/{lessons.length}</span> {bi('دروس خلصانة،', 'lessons finished,')}{' '}
        <span className="num-run">{passed}/{lessons.length}</span> {bi('اختبارات عدّيت.', 'quizzes passed.')}
      </p>
      {ready ? (
        <a className="btn" href="/cert/">{bi('افتح شهادتك', 'Open your certificate')}</a>
      ) : (
        <p className="exp">{bi('لسه فاضل دروس. كمّل وهتفتح.', 'Some lessons are left. Finish them and it opens.')}</p>
      )}
    </section>
  );
}
