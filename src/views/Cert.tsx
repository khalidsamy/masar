import { useEffect, useMemo } from 'react';
import { C, saveProg, tr } from '../lib/store';
import { buildCertHTML } from '../lib/cert';
import type { Lang, Progress, SetProg, TFunc } from '../types';

interface CertProps {
  lang: Lang;
  t: TFunc;
  prog: Progress;
  setProg: SetProg;
}

export default function Cert({ lang, t, prog, setProg }: CertProps) {
  const lessons = C.lessons.filter((l) => l.ready);
  const finished = lessons.every((l) => prog.done[l.id]);
  const today = new Date().toISOString().slice(0, 10);
  const certDate = prog.certDate || today;

  useEffect(() => {
    if (finished && !prog.certDate) setProg((prev) => ({ ...prev, certDate: today }));
  }, [finished, prog.certDate, setProg, today]);

  const html = useMemo(
    () => buildCertHTML({ lang, name: prog.name, certDate, courseId: C.id, title: tr(C.title, lang), t }),
    [lang, prog.name, certDate, t],
  );

  if (!finished) {
    return (
      <>
        <p className="note">{t('lock')}</p>
        <a className="btn" href="/course/">{t('back')}</a>
      </>
    );
  }

  return (
    <>
      <div className="noprint certbar">
        <label>
          <span>{lang === 'ar' ? 'اسمك على الشهادة' : 'Name on the certificate'}</span>
          <input
            className="nmin"
            placeholder={t('nm')}
            value={prog.name || ''}
            onChange={(event) => {
              const name = event.target.value;
              setProg((prev) => {
                const next = { ...prev, name };
                saveProg(next);
                return next;
              });
            }}
          />
        </label>
        <button className="btn" onClick={() => window.print()}>{t('print')}</button>
      </div>
      <div className="certwrap" dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
