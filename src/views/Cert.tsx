import { useEffect, useMemo, useState } from 'react';
import { C, saveProg, tr } from '../lib/store';
import { buildCertHTML, certId } from '../lib/cert';
import { canvasToBlob, renderCertCanvas } from '../lib/certImage';
import type { Lang, Progress, SetProg, TFunc } from '../types';
import { note } from '../lib/ui';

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

  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const [hint, setHint] = useState(false);

  const saveImage = async (): Promise<void> => {
    setBusy(true);
    setFail(false);
    try {
      const canvas = await renderCertCanvas({
        lang,
        name: prog.name || '',
        certDate,
        title: tr(C.title, lang),
        id: certId(prog.name, certDate, C.id),
      });
      const blob = await canvasToBlob(canvas);
      const file = new File([blob], 'masar-certificate.png', { type: 'image/png' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
        } catch {
          /* user closed the share sheet */
        }
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'masar-certificate.png';
      link.target = '_blank';
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setHint(true);
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setFail(true);
    } finally {
      setBusy(false);
    }
  };

  if (!finished) {
    return (
      <>
      <div className="lhead">
        <a className="lback" href="/course/">→ {t('back')}</a>
        <h1>{t('cert')}</h1>
        <p className="lmeta">{t('disc')}</p>
      </div>
        <p className={note}>{t('lock')}</p>
        <a className="btn" href="/course/">{t('back')}</a>
      </>
    );
  }

  return (
    <>
      <div className="lhead">
        <a className="lback" href="/course/">→ {t('back')}</a>
        <h1>{t('cert')}</h1>
        <p className="lmeta">{t('disc')}</p>
      </div>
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
        <button className="btn alt" disabled={busy} onClick={() => void saveImage()}>
          {busy ? (lang === 'ar' ? 'بجهّز الصورة...' : 'Preparing...') : lang === 'ar' ? 'نزّل كصورة PNG' : 'Download as PNG'}
        </button>
        {hint && !fail && <p className="exp">{lang === 'ar' ? 'لو الصورة ما نزلتش، اضغط عليها مطوّلًا واحفظها.' : 'If the image did not download, press and hold it to save it.'}</p>}
        {fail && <p className="exp" role="alert">{lang === 'ar' ? 'معرفتش أجهّز الصورة على المتصفح ده. استخدم اطبع / احفظ PDF.' : 'Could not make the image in this browser. Use Print / Save as PDF.'}</p>}
      </div>
      <div className="certwrap" dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
