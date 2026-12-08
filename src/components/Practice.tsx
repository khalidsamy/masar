import { useState } from 'react';
import type { Lang, PracticeItem, PracticeWrong } from '../types';
import { tr } from '../lib/store';
import {
  checkNumber,
  itemState,
  savePractice,
  summarize,
  wrongReason,
  type PracticeRecord,
} from '../lib/practice';

interface PracticeProps {
  lessonId: string;
  lang: Lang;
  items: PracticeItem[];
  record: PracticeRecord;
  broken: boolean;
  onRecord: (next: PracticeRecord) => void;
}

interface Feedback {
  ok: boolean;
  why: PracticeWrong | null;
}

export default function Practice({ lessonId, lang, items, record, broken, onRecord }: PracticeProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});

  if (!items.length) return null;

  const write = (id: string, patch: { ok?: boolean; revealed?: boolean; countTry?: boolean }): void => {
    const current = record.items[id] ?? { tries: 0, ok: false, revealed: false };
    const next: PracticeRecord = {
      ...record,
      items: {
        ...record.items,
        [id]: {
          tries: current.tries + (patch.countTry ? 1 : 0),
          ok: current.ok || Boolean(patch.ok),
          revealed: current.revealed || Boolean(patch.revealed),
        },
      },
    };
    onRecord(next);
    savePractice(lessonId, next);
  };

  const submitNumber = (item: PracticeItem): void => {
    const raw = inputs[item.id] ?? '';
    if (!raw.trim()) return;
    const ok = checkNumber(item, raw);
    write(item.id, { ok, countTry: true });
    setFeedback((prev) => ({ ...prev, [item.id]: { ok, why: ok ? null : wrongReason(item, raw, null) } }));
  };

  const submitChoice = (item: PracticeItem, index: number): void => {
    setChoices((prev) => ({ ...prev, [item.id]: index }));
    const ok = item.answer === index;
    write(item.id, { ok, countTry: true });
    setFeedback((prev) => ({ ...prev, [item.id]: { ok, why: ok ? null : wrongReason(item, '', index) } }));
  };

  const submitLog = (item: PracticeItem): void => {
    const raw = inputs[item.id] ?? '';
    if (!raw.trim()) return;
    write(item.id, { countTry: true });
    setFeedback((prev) => ({ ...prev, [item.id]: { ok: true, why: null } }));
  };

  const reveal = (item: PracticeItem): void => {
    write(item.id, { revealed: true });
  };

  const summary = summarize(items, record, broken);

  return (
    <section className="drills practice">
      <p className="exp">
        {bi(
          'اعمل كل خطوة في Excel الأول، وبعدين اكتب اللي طلعلك هنا. مش شرط تجاوب صح عشان تكمل، وفيه زرار بيوريك الإجابة في أي وقت.',
          'Do each step in Excel first, then enter what you got here. You do not have to be right to carry on, and there is a button that shows you the answer at any time.',
        )}
      </p>

      {items.map((item, index) => {
        const state = itemState(item, record);
        const shown = feedback[item.id];
        return (
          <div className={'drill' + (state === 'solved' ? ' ok' : '')} key={item.id}>
            <b>{index + 1}. {tr(item.q, lang)}</b>

            {item.kind === 'number' && (
              <div className="pnum">
                <input
                  inputMode="numeric"
                  aria-label={tr(item.q, lang)}
                  placeholder={bi('اكتب الرقم', 'Type the number')}
                  value={inputs[item.id] ?? ''}
                  onChange={(event) => setInputs((prev) => ({ ...prev, [item.id]: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitNumber(item);
                  }}
                />
                {item.unit && <span className="punit">{tr(item.unit, lang)}</span>}
                <button type="button" className="btn small" onClick={() => submitNumber(item)}>
                  {bi('تحقّق', 'Check')}
                </button>
              </div>
            )}

            {item.kind === 'choice' && item.options?.map((option, choice) => (
              <label key={option.ar} className={'opt' + (choices[item.id] === choice ? ' sel' : '')}>
                <input
                  type="radio"
                  name={'p' + item.id}
                  checked={choices[item.id] === choice}
                  onChange={() => submitChoice(item, choice)}
                />{' '}{tr(option, lang)}
              </label>
            ))}

            {item.kind === 'log' && (
              <div className="pnum">
                <input
                  inputMode="numeric"
                  aria-label={tr(item.q, lang)}
                  placeholder={bi('سجّل الرقم اللي طلعلك', 'Record the number you got')}
                  value={inputs[item.id] ?? ''}
                  onChange={(event) => setInputs((prev) => ({ ...prev, [item.id]: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitLog(item);
                  }}
                />
                <button type="button" className="btn small" onClick={() => submitLog(item)}>
                  {bi('سجّل', 'Record')}
                </button>
              </div>
            )}

            {shown && item.kind !== 'log' && (
              <p className={'fb ' + (shown.ok ? 'ok' : 'bad')} role="status" aria-live="polite">
                <span className="fbmark" aria-hidden="true">{shown.ok ? '✓' : '✗'}</span>
                <b className="fbword">{shown.ok ? bi('صح', 'Correct') : bi('مش صح', 'Not quite')}</b>{' '}
                {shown.ok ? tr(item.right, lang) : tr(shown.why ? shown.why.why : item.fallback, lang)}{' '}
                {!shown.ok && <span className="pstep">{bi('راجع', 'Check')}: {tr(item.step, lang)}</span>}
              </p>
            )}

            {item.kind === 'log' && state === 'logged' && (
              <p className="fb ok" role="status" aria-live="polite">
                <span className="fbmark" aria-hidden="true">✓</span>
                <b className="fbword">{bi('اتسجل', 'Recorded')}</b>{' '}
                {bi('الرقم اللي كتبته محفوظ زي ما هو، ومفيش رقم صح واحد للسؤال ده.', 'Your number is kept as you entered it, and there is no single right answer here.')}
              </p>
            )}

            {state !== 'revealed' && (
              <button type="button" className="plink" onClick={() => reveal(item)}>
                {bi('شوف الإجابة', 'Show me the answer')}
              </button>
            )}

            {state === 'revealed' && (
              <div className="bbox answers" role="group" aria-label={bi('الإجابة', 'The answer')}>
                <p className="bbox-k">{bi('الإجابة', 'The answer')}</p>
                <p>{tr(item.show, lang)}</p>
              </div>
            )}
          </div>
        );
      })}

      <p className="psum" role="status" aria-live="polite">
        {broken
          ? bi(
              'مش قادرين نقرا سجل التدريب على الجهاز ده، فالتدريب مفتوح ومش هيتقفل عليك. اللي بتحله مش هيتحفظ.',
              'We could not read your practice record on this device, so the practice is open and will not lock you out. What you answer here is not saved.',
            )
          : bi(
              `حليت ${summary.solved}، سجلت ${summary.logged}، شفت إجابة ${summary.revealed}، وفاضل ${summary.open} من ${summary.total}. اللي محفوظ على الجهاز ده بس.`,
              `Solved ${summary.solved}, recorded ${summary.logged}, revealed ${summary.revealed}, ${summary.open} left of ${summary.total}. This is saved on this device only.`,
            )}
      </p>
    </section>
  );
}
