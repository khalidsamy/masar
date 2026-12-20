import { useState } from 'react';
import type { Lang, PracticeItem, Progress, SetProg } from '../types';
import { saveProg, tr } from '../lib/store';
import { ENTRY_MAX, grade, itemState, savePractice, summarize, type Grade, type PracticeRecord } from '../lib/practice';
import { troubled } from '../lib/review';
import PracticeField from './PracticeField';

interface PracticeProps {
  lessonId: string;
  lang: Lang;
  items: PracticeItem[];
  record: PracticeRecord;
  broken: boolean;
  legacy: boolean;
  unsavable: boolean;
  setProg: SetProg;
  onRecord: (next: PracticeRecord) => void;
  onUnsaved: () => void;
}

export default function Practice({
  lessonId, lang, items, record, broken, legacy, unsavable, setProg, onRecord, onUnsaved,
}: PracticeProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<Record<string, Grade>>({});
  const [hinted, setHinted] = useState<Record<string, true>>({});
  const [saveFailed, setSaveFailed] = useState(false);

  if (!items.length) return null;

  const write = (id: string, patch: { ok?: boolean; revealed?: boolean; countTry?: boolean; entry?: string }): boolean => {
    const current = record.items[id] ?? { tries: 0, ok: false, revealed: false };
    const next: PracticeRecord = {
      ...record,
      items: {
        ...record.items,
        [id]: {
          tries: current.tries + (patch.countTry ? 1 : 0),
          ok: current.ok || Boolean(patch.ok),
          revealed: current.revealed || Boolean(patch.revealed),
          entry: patch.entry !== undefined ? patch.entry.slice(0, ENTRY_MAX) : current.entry,
        },
      },
    };
    onRecord(next);
    const saved = savePractice(lessonId, next);
    if (!saved) {
      setSaveFailed(true);
      onUnsaved();
    }
    return saved;
  };

  /** A miss, a hint or a reveal puts the item on tomorrow's list. */
  const comeBack = (item: PracticeItem): void => {
    if (item.kind === 'log') return;
    setProg((prev) => {
      const next: Progress = { ...prev, rv: troubled(prev.rv, item.id) };
      saveProg(next);
      return next;
    });
  };

  const check = (item: PracticeItem): void => {
    const result = grade(item, inputs[item.id] ?? '', choices[item.id] ?? null);
    if (!result) return;
    setFeedback((prev) => ({ ...prev, [item.id]: result }));
    if (result.format) return;
    // The verdict is this attempt's, never the sticky record: a solved item re-entered wrong says so.
    write(item.id, { ok: result.ok, countTry: true });
    if (!result.ok) comeBack(item);
  };

  const submitLog = (item: PracticeItem): void => {
    const raw = (inputs[item.id] ?? '').trim().slice(0, ENTRY_MAX);
    if (!raw) return;
    write(item.id, { countTry: true, entry: raw });
  };

  const hint = (item: PracticeItem): void => {
    setHinted((prev) => ({ ...prev, [item.id]: true }));
    comeBack(item);
  };

  const reveal = (item: PracticeItem): void => {
    write(item.id, { revealed: true });
    comeBack(item);
  };

  const summary = summarize(items, record, broken, legacy, unsavable);
  const notSaving = unsavable || saveFailed;

  return (
    <section className="drills practice">
      <p className="exp">
        {bi(
          'اعمل كل خطوة في Excel الأول، وبعدين اكتب اللي طلعلك هنا. مش شرط تجاوب صح عشان تكمل، وفيه تلميح وزرار بيوريك الإجابة في أي وقت. اللي بتغلط فيه أو بتشوف إجابته بيرجعلك بكرة في «تمرين النهارده» على بروفايلي.',
          "Do each step in Excel first, then enter what you got here. You do not have to be right to carry on, and there is a hint and a button that shows you the answer at any time. Anything you miss or reveal comes back tomorrow in Today's practice on your profile.",
        )}
      </p>

      {items.map((item, index) => {
        const state = itemState(item, record);
        const row = record.items[item.id];
        const revealed = Boolean(row?.revealed);
        const shown = feedback[item.id];
        const logValue = inputs[item.id] ?? row?.entry ?? '';
        return (
          <div className={'drill' + (state === 'solved' ? ' ok' : '')} key={item.id}>
            <b>{index + 1}. {tr(item.q, lang)}</b>

            {item.kind !== 'log' && !revealed && (
              <PracticeField
                item={item}
                lang={lang}
                value={inputs[item.id] ?? ''}
                choice={choices[item.id] ?? null}
                onValue={(value) => setInputs((prev) => ({ ...prev, [item.id]: value }))}
                onChoice={(index2) => setChoices((prev) => ({ ...prev, [item.id]: index2 }))}
                onCheck={() => check(item)}
              />
            )}

            {item.kind === 'log' && (
              <div className="pnum">
                <input
                  inputMode="numeric"
                  aria-label={tr(item.q, lang)}
                  placeholder={bi('سجّل الرقم اللي طلعلك', 'Record the number you got')}
                  maxLength={ENTRY_MAX}
                  value={logValue}
                  onChange={(event) =>
                    setInputs((prev) => ({ ...prev, [item.id]: event.target.value.slice(0, ENTRY_MAX) }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitLog(item);
                  }}
                />
                <button type="button" className="btn small" onClick={() => submitLog(item)}>
                  {bi('سجّل', 'Record')}
                </button>
              </div>
            )}

            {shown && item.kind !== 'log' && !revealed && (
              <p className={'fb ' + (shown.ok ? 'ok' : 'bad')} role="status" aria-live="polite">
                <span className="fbmark" aria-hidden="true">{shown.ok ? '✓' : '✗'}</span>
                <b className="fbword">
                  {shown.format ? bi('مش رقم', 'Not a number') : shown.ok ? bi('صح', 'Correct') : bi('مش صح', 'Not quite')}
                </b>{' '}
                {shown.format
                  ? bi('اكتب الرقم بس، من غير كلام ولا رموز.', 'Type the number only, with no words or symbols.')
                  : shown.ok
                    ? tr(item.right, lang)
                    : tr(shown.why ? shown.why.why : item.fallback, lang)}{' '}
                {!shown.ok && !shown.format && <span className="pstep">{bi('راجع', 'Check')}: {tr(item.step, lang)}</span>}
              </p>
            )}

            {item.kind === 'log' && row?.entry !== undefined && (
              <p className="fb ok" role="status" aria-live="polite">
                <span className="fbmark" aria-hidden="true">✓</span>
                <b className="fbword">{bi('اتسجل', 'Recorded')}</b>{' '}
                {bi(
                  'الرقم اللي كتبته محفوظ زي ما هو، ومفيش رقم صح واحد للسؤال ده.',
                  'Your number is kept as you entered it, and there is no single right answer here.',
                )}
              </p>
            )}

            {hinted[item.id] && item.kind !== 'log' && !revealed && (
              <p className="fb">
                <b className="fbword">{bi('تلميح', 'Hint')}</b>{' '}
                <span className="block">{bi('راجع', 'Check')}: {tr(item.step, lang)}</span>
                <span className="block">{tr(item.fallback, lang)}</span>
              </p>
            )}

            {!revealed && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                {item.kind !== 'log' && !hinted[item.id] && (
                  <button type="button" className="plink" onClick={() => hint(item)}>{bi('تلميح', 'Hint')}</button>
                )}
                <button type="button" className="plink" onClick={() => reveal(item)}>
                  {bi('شوف الإجابة', 'Show me the answer')}
                </button>
              </div>
            )}

            {revealed && (
              <div className="bbox answers" role="group" aria-label={bi('الإجابة', 'The answer')}>
                <p className="bbox-k">{bi('الإجابة', 'The answer')}</p>
                <p>{tr(item.show, lang)}</p>
                {item.kind !== 'log' && (
                  <p className="exp">
                    {bi(
                      'السؤال ده هيرجعلك بكرة في «تمرين النهارده»، عشان تتأكد إنه ثبت.',
                      "This one comes back tomorrow in Today's practice, to check it stuck.",
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}

      <p className="psum" role="status" aria-live="polite">
        {broken
          ? bi(
              'مش قادرين نقرا سجل التدريب القديم على الجهاز ده، فبدأنا سجل جديد من دلوقتي. اللي بتحله بيتحفظ في السجل الجديد.',
              'We could not read the old practice record on this device, so a new one starts from here. What you answer now is saved in the new record.',
            )
          : bi(
              `حليت ${summary.solved}، سجلت ${summary.logged}، شفت إجابة ${summary.revealed}، وفاضل ${summary.open} من ${summary.total}. اللي محفوظ على الجهاز ده بس.`,
              `Solved ${summary.solved}, recorded ${summary.logged}, revealed ${summary.revealed}, ${summary.open} left of ${summary.total}. This is saved on this device only.`,
            )}
      </p>

      {notSaving && (
        <p className="psum warn" role="status" aria-live="polite">
          {bi(
            'المتصفح عندك مش بيحفظ على الجهاز ده، فاللي بتحله هنا هيضيع لو عملت تحديث للصفحة، والتدريب مش بيقفل الاختبار.',
            'This browser is not saving on this device, so what you answer here is lost if you reload the page, and the practice does not lock the quiz.',
          )}
        </p>
      )}

      {legacy && !broken && summary.open > 0 && (
        <p className="psum" role="status" aria-live="polite">
          {bi(
            'فيه سجل من النسخة القديمة للتدريب على الجهاز ده، فهو بيفتح الاختبار حتى لو فيه بنود لسه مفتوحة.',
            'An older practice record from the previous version is on this device, so it opens the quiz even with items still open.',
          )}
        </p>
      )}
    </section>
  );
}
