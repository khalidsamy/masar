import { useEffect, useState } from 'react';
import { C } from '../lib/store';
import { downloadProgress } from '../lib/review';
import type { Lang, Progress } from '../types';

const KEY = 'm_nb';

interface ProgressNoticeProps {
  lang: Lang;
  prog: Progress;
}

/** Gentle reminder, after two finished lessons, that progress lives only on this device. */
export default function ProgressNotice({ lang, prog }: ProgressNoticeProps) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try {
      setHidden(localStorage.getItem(KEY) === '1');
    } catch {
      setHidden(false);
    }
  }, []);
  const done = C.lessons.filter((l) => l.ready && prog.done[l.id]).length;
  if (hidden || done < 2) return null;
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const close = (): void => {
    setHidden(true);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
  };
  return (
    <aside className="pnote" aria-label={bi('تنبيه عن حفظ التقدم', 'Progress reminder')}>
      <p>
        {bi(
          'تقدمك محفوظ على الجهاز ده بس. لو غيّرت الجهاز أو مسحت بيانات المتصفح هيضيع. نزّل نسخة منه تحفظها عندك.',
          'Your progress is saved on this device only. If you change devices or clear browser data it is lost. Download a copy to keep.',
        )}
      </p>
      <div className="lnext">
        <button type="button" className="btn alt" onClick={() => downloadProgress(prog, lang)}>
          {bi('نزّل تقدمي (.txt)', 'Download my progress (.txt)')}
        </button>
        <button type="button" className="btn ghost" onClick={close}>{bi('تمام، فهمت', 'Got it')}</button>
      </div>
    </aside>
  );
}
