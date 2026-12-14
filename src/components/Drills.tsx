import { useState } from 'react';
import { DRILLS } from '../data/drills';
import { saveProg, tr, trList } from '../lib/store';
import type { Lang, Progress, SetProg } from '../types';
import { note } from '../lib/ui';

interface DrillsProps {
  lessonId: string;
  lang: Lang;
  setProg: SetProg;
}

const normalize = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s+/g, '')
    .replace(/[=؛;]/g, '');

export default function Drills({ lessonId, lang, setProg }: DrillsProps) {
  const drills = DRILLS[lessonId] ?? [];
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);

  if (!drills.length) return null;

  const isRightWith = (index: number, given: string): boolean => {
    const drill = drills[index];
    if (!drill) return false;
    if (drill.kind === 'choice') return Number(given) === drill.a;
    const accepted = Array.isArray(drill.a) ? drill.a : [];
    return accepted.some((item) => normalize(item) === normalize(given));
  };

  const isRight = (index: number): boolean => isRightWith(index, answers[index] ?? '');

  const check = (index: number): void => {
    const nextChecked = { ...checked, [index]: true };
    setChecked(nextChecked);
    const ok = drills.filter((_, position) => nextChecked[position] && isRight(position)).length;
    const complete = drills.every((_, position) => nextChecked[position]);
    setProg((prev) => {
      const old = prev.drills?.[lessonId];
      // A partial visit never replaces a saved score with a smaller count.
      const score = !old || complete || ok > old.ok ? { ok, n: drills.length } : old;
      const next: Progress = { ...prev, drills: { ...(prev.drills ?? {}), [lessonId]: score } };
      saveProg(next);
      return next;
    });
  };

  const solved = drills.filter((_, index) => checked[index] && isRight(index)).length;

  return (
    <section className="drills">
      <h2>{bi('تدريب سريع', 'Practice')}</h2>
      <p className="exp">{bi('جاوب وبعدين اضغط تحقّق عشان تشوف لو صح.', 'Answer, then press check to see if you got it.')}</p>
      {drills.map((drill, index) => {
        const done = checked[index];
        const right = done && isRight(index);
        return (
          <div className={'drill' + (done ? (right ? ' ok' : ' no') : '')} key={drill.q.ar}>
            <b>{index + 1}. {tr(drill.q, lang)}</b>
            {drill.kind === 'choice' ? (
              trList(drill.options ? { ar: drill.options.map((o) => o.ar), en: drill.options.map((o) => o.en) } : undefined, lang).map((option, choice) => (
                <label key={option} className={'opt' + (answers[index] === String(choice) ? ' sel' : '')}>
                  <input
                    type="radio"
                    name={'drill-' + lessonId + '-' + index}
                    checked={answers[index] === String(choice)}
                    onChange={() => setAnswers((prev) => ({ ...prev, [index]: String(choice) }))}
                  />{' '}{option}
                </label>
              ))
            ) : (
              <input
                className="nmin"
                dir="ltr"
                value={answers[index] ?? ''}
                onChange={(event) => setAnswers((prev) => ({ ...prev, [index]: event.target.value }))}
                placeholder={drill.ph ?? '=SUM(B2:B10)'}
              />
            )}
            <div className="drillbar">
              <button type="button" className="btn alt" onClick={() => check(index)} disabled={!answers[index]}>
                {bi('تحقّق', 'Check')}
              </button>
              {done && <span className={'drillmark' + (right ? ' ok' : ' no')}>{right ? bi('صح', 'Correct') : bi('مش صح، شوف الشرح', 'Not right, read why')}</span>}
            </div>
            {done && <p className="fb">{tr(drill.why, lang)}</p>}
          </div>
        );
      })}
      {/* Built per language, never assembled around a slash: a bare pair with spaces around a slash
          swaps order in a right-to-left line. Revealing a practice answer never counts as solved here
          either, so this counter can never claim more than the student did. */}
      <p className={note}>{bi(`خلصت ${solved} من ${drills.length}`, `Solved ${solved} of ${drills.length}`)}</p>
    </section>
  );
}
