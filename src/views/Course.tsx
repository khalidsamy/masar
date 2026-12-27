import { C, tr } from '../lib/store';
import { pathForLesson } from '../lib/routes';
import ProgressNotice from '../components/ProgressNotice';
import ResumeCard, { hasActivity } from '../components/ResumeCard';
import type { Lang, Progress, TFunc } from '../types';

interface CourseProps {
  lang: Lang;
  t: TFunc;
  prog: Progress;
}

export default function Course({ lang, t, prog }: CourseProps) {
  const lessons = C.lessons.filter((l) => l.ready);
  const done = lessons.filter((l) => prog.done[l.id]).length;
  const next = lessons.find((l) => !prog.done[l.id]);

  return (
    <>
      <ResumeCard lang={lang} prog={prog} />
      <ProgressNotice lang={lang} prog={prog} />
      <section className="chead">
        <h1>{tr(C.title, lang)}</h1>
        <p>{tr(C.sub, lang)}</p>
        {hasActivity(prog) && <div className="cprog"><span style={{ width: Math.round((100 * done) / lessons.length) + '%' }} /></div>}
        <small>{hasActivity(prog) ? <><span className="num-run">{done}/{lessons.length}</span> {t('lessons')}</> : <>{lessons.length} {t('lessons')}</>}</small>
      </section>
      <div className="list" role="list">
        {C.lessons.map((lesson) => {
          const isNext = lesson.ready && !prog.done[lesson.id] && next === lesson;
          return (
            <a
              key={lesson.id}
              className={'row' + (prog.done[lesson.id] ? ' done' : '') + (lesson.ready ? '' : ' off') + (isNext ? ' next' : '')}
              href={lesson.ready ? pathForLesson(lesson.id) : undefined}
              role="listitem"
              aria-current={isNext ? 'step' : undefined}
              aria-disabled={lesson.ready ? undefined : true}
            >
              <span className="num">{prog.done[lesson.id] ? '✓' : lesson.id.replace('l', '')}</span>
              <span>
                <b>{tr(lesson.title, lang)}</b>
                {lesson.ready && <small>{lesson.mins} {t('min')}</small>}
              </span>
              {lesson.ready ? <span className="go" aria-hidden="true">←</span> : <span className="tag">{t('soon')}</span>}
            </a>
          );
        })}
      </div>
      <section className="certcta">
        <div>
          <b>{lang === 'ar' ? 'مراجعة سريعة' : 'Quick review'}</b>
          <small>
            {lang === 'ar'
              ? 'عشرة أسئلة من الدروس اللي عديت عليها، بترتيب مختلف كل مرة.'
              : 'Ten questions from the lessons you have met, in a different order every time.'}
          </small>
        </div>
        <a className="btn alt" href="/review/">{lang === 'ar' ? 'ابدأ' : 'Start'}</a>
      </section>
      <section className="certcta">
        <div>
          <b>{lang === 'ar' ? 'خلصت الدروس كلها؟' : 'Finished every lesson?'}</b>
          <small>{lang === 'ar' ? 'استلم شهادة إتمام باسمك وجاهزة للطباعة.' : 'Get a printable certificate in your name.'}</small>
          <em className="cdis">{t('disc')}</em>
        </div>
        <a className="btn" href="/cert/">{t('cert')}</a>
      </section>
    </>
  );
}
