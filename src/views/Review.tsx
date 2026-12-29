import { useEffect, useMemo, useState } from 'react';
import { tr, trList } from '../lib/store';
import { pathForLesson } from '../lib/routes';
import { REVIEW_SIZE, reviewSet, reviewSources, titleOf } from '../lib/review-set';
import { loadReviewLog, saveReviewLog } from '../lib/review-log';
import type { Lang, Progress } from '../types';

interface ReviewProps {
  lang: Lang;
  prog: Progress;
}

/**
 * A quick mixed review: ten questions from the lessons the student has met, in a different order
 * every time, with the same feedback and explanation the lesson quiz gives. It is the one thing a
 * finished student can do that the lesson pages cannot offer, because a lesson quiz only ever asks
 * about that lesson.
 *
 * The set is built when the student starts, never during the prerender: the questions depend on
 * what they have finished, and a page that renders one thing on the server and another in the
 * browser would flicker.
 */
export default function Review({ lang, prog }: ReviewProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [items, setItems] = useState<ReturnType<typeof reviewSet> | null>(null);
  // Saved progress arrives from the browser, so the first paint says the same thing for everyone
  // and the wording that depends on progress waits for the mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    setLast(loadReviewLog());
  }, []);
  /** What the student has confirmed. This is what the score and the feedback are read from. */
  const [answers, setAnswers] = useState<Record<number, number>>({});
  /**
   * What they have selected but not confirmed yet. The radio group has to stay free until the
   * answer is confirmed: arrow keys move and select in a native radio group, so locking on change
   * would lock the second option for a keyboard user on their way to the third.
   */
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [seed, setSeed] = useState(0);
  /** The last review taken on this device, read after the mount for the same reason as progress. */
  const [last, setLast] = useState<ReturnType<typeof loadReviewLog>>(null);

  const started = items !== null;
  const answered = Object.keys(answers).length;
  const right = useMemo(
    () => (items ?? []).reduce((total, item, index) => total + (answers[index] === item.question.a ? 1 : 0), 0),
    [answers, items],
  );
  const allAnswered = started && items.length > 0 && answered === items.length;
  const missed = useMemo(() => {
    const out: { id: string; title: string }[] = [];
    for (const [index, item] of (items ?? []).entries()) {
      if (answers[index] === undefined || answers[index] === item.question.a) continue;
      if (!out.some((entry) => entry.id === item.lessonId)) {
        out.push({ id: item.lessonId, title: titleOf(item, lang) });
      }
    }
    return out;
  }, [answers, items, lang]);

  function start(): void {
    setAnswers({});
    setPicks({});
    setItems(reviewSet(prog, REVIEW_SIZE));
    setSeed((value) => value + 1);
  }

  // One note per finished set: the score is written when the tenth answer is confirmed, and the
  // next set overwrites it.
  const finished = started && items.length > 0 && answered === items.length;
  useEffect(() => {
    if (!finished) return;
    const log = { ok: right, n: items.length, ts: Date.now() };
    saveReviewLog(log);
    setLast(log);
  }, [finished, right, items]);

  const sources = reviewSources();
  // Arabic counts the plural by the number: three to ten take دروس, eleven and up take درس.
  const sourcesWord = lang === 'ar' ? (sources <= 10 ? 'دروس' : 'درس') : '';

  return (
    <>
      <section className="chead">
        <h1>{bi('مراجعة سريعة', 'Quick review')}</h1>
        <p>
          {lang === 'ar'
            ? `عشرة أسئلة من ${sources} ${sourcesWord}، بترتيب مختلف كل مرة، عشان تتأكد إن اللي اتعلمته فضل معاك. الأسئلة هي نفس أسئلة الدروس، بس مختلطة ومش مرتبة.`
            : `Ten questions drawn from ${sources} lessons, in a different order every time, to check that what you learned stayed with you. They are the same questions the lessons ask, mixed up and out of order.`}
        </p>
      </section>

      {!started && (
        <section className="lsec" id="review-start">
          <h2>{bi('جاهز؟', 'Ready?')}</h2>
          <p className="exp">
            {!mounted
              ? bi('هيبدأ بالدروس اللي خلصتها الأول. لو غلطت في سؤال، هتلاقي تحته اسم الدرس اللي تراجعه.',
                'It starts with the lessons you have finished. Get one wrong and the lesson to review is named under the question.')
              : Object.keys(prog.done ?? {}).length > 0
              ? bi(
                'هيبدأ بالدروس اللي خلصتها الأول. لو غلطت في سؤال، هتلاقي تحته اسم الدرس اللي تراجعه.',
                'It starts with the lessons you have finished. Get one wrong and the lesson to review is named under the question.',
              )
              : bi(
                `لسه مخلصتش درس. الأسئلة هتكون من الدروس المتاحة (${sources})، وده برضو تمرين مفيد قبل ما تبدأ.`,
                `You have not finished a lesson yet. The questions come from the available lessons (${sources}), which is a useful warm-up before you start.`,
              )}
          </p>
          <p className="exp">
            {bi('الإجابة بتتقفل أول ما تأكدها، عشان النتيجة تبقى حقيقية.',
              'Your answer locks once you confirm it, so the score means something.')}
          </p>
          {mounted && last && (
            <p className="exp">
              {bi(
                `آخر مرة: ${last.ok}/${last.n}.`,
                `Last time: ${last.ok}/${last.n}.`,
              )}
            </p>
          )}
          <div className="lnext">
            <button type="button" className="btn next" onClick={start}>
              {bi('ابدأ المراجعة', 'Start the review')}
            </button>
          </div>
        </section>
      )}

      {started && items.length > 0 && (
        <section className="lsec" id="review-questions">
          <h2>{bi('الأسئلة', 'The questions')}</h2>
          {items.map((item, index) => {
            const choice = answers[index];
            const pick = choice ?? picks[index];
            return (
              <div className="q" key={seed + '-' + index + '-' + item.lessonId}>
                <b>{tr(item.question.q, lang)}</b>
                <small className="qsrc">{titleOf(item, lang)}</small>
                {trList(item.question.o, lang).map((option, optionIndex) => (
                  <label key={option} className={'opt' + (pick === optionIndex ? ' sel' : '')}>
                    <input
                      type="radio"
                      name={'r' + index}
                      checked={pick === optionIndex}
                      disabled={choice !== undefined}
                      onChange={() => setPicks((prev) => ({ ...prev, [index]: optionIndex }))}
                    />{' '}{option}
                  </label>
                ))}
                {choice === undefined && (
                  <button
                    type="button"
                    className="btn"
                    disabled={pick === undefined}
                    onClick={() => setAnswers((prev) => ({ ...prev, [index]: pick ?? 0 }))}
                  >
                    {bi('تأكيد الإجابة', 'Check answer')}
                  </button>
                )}
                {choice !== undefined && (
                  <p className={'fb ' + (choice === item.question.a ? 'ok' : 'bad')} role="status" aria-live="polite">
                    <span className="fbmark" aria-hidden="true">{choice === item.question.a ? '✓' : '✗'}</span>
                    <b className="fbword">{choice === item.question.a ? bi('صح', 'Correct') : bi('مش صح', 'Not quite')}</b>
                    {' '}{tr(item.question.e, lang)}
                  </p>
                )}
              </div>
            );
          })}

          {allAnswered && (
            <div className="rsum" id="review-score">
              <p className="lscore">
                <b>{bi('النتيجة', 'Score')}: <span className="num-run">{right}/{items.length}</span></b>
              </p>
              {missed.length > 0 ? (
                <>
                  <p className="exp">{bi('أرجع للدروس دي قبل ما تكمل:', 'Go back to these lessons before moving on:')}</p>
                  <ul className="rlist">
                    {missed.map((entry) => (
                      <li key={entry.id}><a href={pathForLesson(entry.id)}>{entry.title}</a></li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="exp">{bi('كل حاجة صح. جرّب مجموعة تانية، الأسئلة بتتغيّر.', 'All correct. Try another set, the questions change.')}</p>
              )}
              <div className="lnext">
                <button type="button" className="btn next" onClick={start}>
                  {bi('مجموعة جديدة', 'A new set')}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
