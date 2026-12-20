import { useState } from 'react';
import type { Lang, PracticeWrong, Progress, SetProg } from '../types';
import { C, saveProg, tr } from '../lib/store';
import { tt } from '../lib/i18n';
import { pathForLesson } from '../lib/routes';
import { grade } from '../lib/practice';
import { IDLE_DAYS, buildPlan, daysUntil, hasScores, settle, type DueItem } from '../lib/review';
import PracticeField from './PracticeField';

interface Result {
  due: DueItem;
  right: boolean;
  forgot: boolean;
  why: PracticeWrong | null;
}

function ReviewTask({
  due, lang, onFinish,
}: { due: DueItem; lang: Lang; onFinish: (right: boolean, why: PracticeWrong | null, forgot: boolean) => void }) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [value, setValue] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [notNumber, setNotNumber] = useState(false);

  const check = (): void => {
    const graded = grade(due.item, value, choice);
    if (!graded) return;
    setNotNumber(graded.format);
    if (!graded.format) onFinish(graded.ok, graded.why, false);
  };

  return (
    <div className="drill">
      <b>{tr(due.item.q, lang)}</b>
      <PracticeField item={due.item} lang={lang} value={value} choice={choice} onValue={setValue} onChoice={setChoice} onCheck={check} />
      {notNumber && (
        <p className="fb bad" role="status" aria-live="polite">
          <span className="fbmark" aria-hidden="true">✗</span>
          <b className="fbword">{bi('مش رقم', 'Not a number')}</b>{' '}
          {bi('اكتب الرقم بس، من غير كلام ولا رموز.', 'Type the number only, with no words or symbols.')}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <button type="button" className="plink" onClick={() => onFinish(false, null, true)}>
          {bi('مش فاكر', "I don't remember")}
        </button>
        <a className="plink" href={pathForLesson(due.lesson.id)}>{bi('افتح الدرس', 'Open the lesson')}</a>
      </div>
    </div>
  );
}

function Verdict({
  result, gap, left, lang, onNext,
}: { result: Result; gap: number | null; left: number; lang: Lang; onNext: () => void }) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const { item } = result.due;
  let again: string;
  if (gap === null) again = bi('السؤال ده ثبت معاك ومش هيرجعلك تاني.', 'This one has stuck and will not come back.');
  else if (gap <= 1) again = bi('هيرجعلك بكرة.', 'It comes back tomorrow.');
  else again = bi(`هيرجعلك بعد ${gap} أيام.`, `It comes back in ${gap} days.`);
  const word = result.right ? bi('صح', 'Correct') : result.forgot ? bi('مش فاكر', 'Not remembered') : bi('مش صح', 'Not quite');
  return (
    <div className="drill">
      <p className={'fb ' + (result.right ? 'ok' : 'bad')} role="status" aria-live="polite">
        <span className="fbmark" aria-hidden="true">{result.right ? '✓' : '✗'}</span>
        <b className="fbword">{word}</b>{' '}
        {result.right ? tr(item.right, lang) : tr(result.why ? result.why.why : item.fallback, lang)}{' '}
        {!result.right && <span className="pstep">{bi('راجع', 'Check')}: {tr(item.step, lang)}</span>}
      </p>
      {!result.right && (
        <div className="bbox answers" role="group" aria-label={bi('الإجابة', 'The answer')}>
          <p className="bbox-k">{bi('الإجابة', 'The answer')}</p>
          <p>{tr(item.show, lang)}</p>
        </div>
      )}
      <p className="exp">{again}</p>
      <button type="button" className="btn" onClick={onNext}>
        {left > 0 ? bi('اللي بعده', 'Next') : bi('خلصت', 'Done')}
      </button>
    </div>
  );
}

interface ReviewPlanProps {
  lang: Lang;
  prog: Progress;
  setProg: SetProg;
}

export default function ReviewPlan({ lang, prog, setProg }: ReviewPlanProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const t = (key: string): string => tt(key, lang);
  const plan = buildPlan(prog);
  const [result, setResult] = useState<Result | null>(null);
  const [answered, setAnswered] = useState(0);

  const finish = (due: DueItem, right: boolean, why: PracticeWrong | null, forgot: boolean): void => {
    setProg((prev) => {
      const next: Progress = { ...prev, rv: settle(prev.rv, due.item.id, right) };
      saveProg(next);
      return next;
    });
    setAnswered((count) => count + 1);
    setResult({ due, right, forgot, why });
  };

  const current = plan.due[0];
  const left = plan.due.length;
  const row = result ? prog.rv?.[result.due.item.id] : undefined;
  const fresh =
    answered === 0 && !hasScores(prog) && Object.keys(prog.done).length === 0 && Object.keys(prog.rv ?? {}).length === 0;
  const first = C.lessons.find((lesson) => lesson.ready);
  const idle = plan.idle;

  return (
    <section className="rvbox pcard" aria-labelledby="rvh">
      <h2 className="sh" id="rvh">{bi('تمرين النهارده', "Today's practice")}</h2>

      {fresh && (
        <div className="empty">
          <p className="exp">
            {bi(
              'لسه مفيش حاجة تتراجع. خد الدرس الأول، واللي بتغلط فيه هيرجعلك هنا.',
              'Nothing to review yet. Take Lesson 1, and what you miss comes back here.',
            )}
          </p>
          {first && <a className="btn alt" href={pathForLesson(first.id)}>{bi('افتح الدرس الأول', 'Open Lesson 1')}</a>}
        </div>
      )}

      {!fresh && !result && answered === 0 && idle !== null && idle >= IDLE_DAYS && (
        <p className="rvnudge">
          {bi(
            `بقالك ${idle} ${idle <= 10 ? 'أيام' : 'يوم'} من غير مذاكرة. هنبدأ بحاجة صغيرة.`,
            `It has been ${idle} days since you last studied. We start small.`,
          )}
        </p>
      )}

      {!fresh && result && (
        <Verdict result={result} gap={row ? daysUntil(row.d) : null} left={left} lang={lang} onNext={() => setResult(null)} />
      )}

      {!fresh && !result && current && (
        <>
          <p className="exp">
            {bi(`النهارده: ${left}`, `Today: ${left}`)} · {left * 2} {t('min')} · {tr(current.lesson.title, lang)}
          </p>
          <ReviewTask
            key={current.item.id}
            due={current}
            lang={lang}
            onFinish={(right, why, forgot) => finish(current, right, why, forgot)}
          />
          {left > 1 && (
            <p className="exp">
              {bi('بعد ده', 'After this')}: {plan.due.slice(1, 3).map((d) => tr(d.item.step, lang)).join(' · ')}
            </p>
          )}
        </>
      )}

      {!fresh && !result && !current && (
        <>
          <p className="exp">
            {answered > 0
              ? bi('خلصت تمرين النهارده.', "That is today's practice done.")
              : bi('مفيش حاجة مستنياك النهارده.', 'Nothing is waiting for you today.')}
          </p>
          {plan.weak ? (
            <a className="ccard" href={pathForLesson(plan.weak.lesson.id)}>
              <div>
                <b>{tr(plan.weak.lesson.title, lang)}</b>
                <small>{bi('نتيجتك', 'Your score')}: <span className="num-run">{plan.weak.pct}%</span></small>
              </div>
              <span className="btn">{bi('راجع الدرس', 'Review lesson')}</span>
            </a>
          ) : plan.next ? (
            <a className="ccard" href={pathForLesson(plan.next.id)}>
              <div><b>{tr(plan.next.title, lang)}</b><small>{plan.next.mins} {t('min')}</small></div>
              <span className="btn">{t('me_go')}</span>
            </a>
          ) : null}
        </>
      )}
    </section>
  );
}
