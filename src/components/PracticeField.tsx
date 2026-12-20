import type { Lang, PracticeItem } from '../types';
import { tr } from '../lib/store';

interface FieldProps {
  item: PracticeItem;
  lang: Lang;
  value: string;
  choice: number | null;
  onValue: (value: string) => void;
  onChoice: (index: number) => void;
  onCheck: () => void;
}

export default function PracticeField({ item, lang, value, choice, onValue, onChoice, onCheck }: FieldProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  if (item.kind === 'number') {
    const decimal = !Number.isInteger(item.value) || (item.tolerance ?? 0) > 0;
    return (
      <div className="pnum">
        <input
          inputMode={decimal ? 'decimal' : 'numeric'}
          aria-label={tr(item.q, lang)}
          placeholder={bi('اكتب الرقم', 'Type the number')}
          value={value}
          onChange={(event) => onValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') onCheck();
          }}
        />
        {item.unit && <span className="punit">{tr(item.unit, lang)}</span>}
        <button type="button" className="btn small" onClick={onCheck}>{bi('تحقّق', 'Check')}</button>
      </div>
    );
  }
  return (
    <>
      {item.options?.map((option, index) => (
        <label key={option.ar} className={'opt' + (choice === index ? ' sel' : '')}>
          <input type="radio" name={'p' + item.id} checked={choice === index} onChange={() => onChoice(index)} />{' '}
          {tr(option, lang)}
        </label>
      ))}
      <button type="button" className="btn small" disabled={choice === null} onClick={onCheck}>
        {bi('تحقّق', 'Check')}
      </button>
    </>
  );
}
