import { useEffect, useState } from 'react';
import { tr, ytId, addTime, saveProg } from '../lib/store.js';
import Helper from './Helper.jsx';

export default function Lesson({ lesson, lang, prog, setProg }) {
  const t = (ar, en) => (lang === 'ar' ? ar : en);
  const blocks = (lesson.body && lesson.body[lang]) || [];
  const [ans, setAns] = useState({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    setAns({}); setDone(false);
    const id = setInterval(() => setProg((p) => addTime(p, 15)), 15000);
    return () => clearInterval(id);
  }, [lesson.id, setProg]);

  const answered = Object.keys(ans).length;
  const right = lesson.quiz.reduce((n, q, i) => n + (ans[i] === q.a ? 1 : 0), 0);
  const allAnswered = answered === lesson.quiz.length;

  useEffect(() => {
    if (allAnswered && !done) {
      setDone(true);
      setProg((p) => { const next = { ...p, q: { ...(p.q || {}), [lesson.id]: { ok: right, n: lesson.quiz.length } } }; saveProg(next); return next; });
    }
  }, [allAnswered, done, right, lesson.id, lesson.quiz.length, setProg]);

  const videos = lesson.videos || [];
  const sources = lesson.sources || [];

  return (
    <article className="lesson">
      <h1>{tr(lesson.title, lang)}</h1>
      <p className="lmeta">{lesson.mins} {t('دقيقة', 'min')}</p>
      {blocks.map((b, i) => {
        const [kind, val] = b;
        if (kind === 'h') return <h2 key={i}>{val}</h2>;
        if (kind === 'p') return <p key={i}>{val}</p>;
        if (kind === 'note') return <p key={i} className="note">{val}</p>;
        if (kind === 'ol') return <ol key={i}>{val.map((x, j) => <li key={j}>{x}</li>)}</ol>;
        if (kind === 'ul') return <ul key={i}>{val.map((x, j) => <li key={j}>{x}</li>)}</ul>;
        return null;
      })}

      {videos.length > 0 && (
        <>
          <h2>{t('فيديوهات الدرس', 'Lesson videos')}</h2>
          <div className="vids">
            {videos.map((v, i) => {
              const id = ytId(v.url);
              return (
                <a key={i} className="vid" href={v.url} target="_blank" rel="noopener">
                  <img src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'} alt="" loading="lazy" />
                  <span><b>{v.title}</b><small>{tr(v.note, lang)}</small></span>
                  <em>{v.lang === 'ar' ? 'عربي' : 'EN'}</em>
                </a>
              );
            })}
          </div>
        </>
      )}

      {sources.length > 0 && (
        <>
          <h2>{t('المصدر الرسمي', 'Official source')}</h2>
          <ul className="srcs">{sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noopener">{tr(s.t, lang)}</a></li>)}</ul>
        </>
      )}

      {lesson.exercise && <div className="ex"><b>{t('تمرين', 'Exercise')}:</b> {tr(lesson.exercise, lang)}</div>}

      <h2>{t('اختبر نفسك', 'Quick quiz')}</h2>
      <div>
        {lesson.quiz.map((q, i) => (
          <div className="q" key={i}>
            <b>{tr(q.q, lang)}</b>
            {tr(q.o, lang).map((opt, j) => (
              <label key={j} className={'opt' + (ans[i] === j ? ' sel' : '')}>
                <input type="radio" name={'q' + i} checked={ans[i] === j} onChange={() => setAns((a) => ({ ...a, [i]: j }))} /> {opt}
              </label>
            ))}
            {ans[i] !== undefined && <p className="fb">{ans[i] === q.a ? '✓' : '✗'} {tr(q.e, lang)}</p>}
          </div>
        ))}
        {allAnswered && <p><b>{t('النتيجة', 'Score')}: <span className="num-run">{right}/{lesson.quiz.length}</span></b></p>}
      </div>

      <div className="nav noprint">
        <a className="btn alt" href="#/course">{t('كل الدروس', 'All lessons')}</a>
        <button className="btn" onClick={() => { setProg((p) => { const next = { ...p, done: { ...p.done, [lesson.id]: 1 } }; saveProg(next); return next; }); window.location.hash = '#/course'; }}>
          {prog.done[lesson.id] ? '✓ ' : ''}{t('خلصت الدرس', 'Mark as done')}
        </button>
      </div>
      <Helper lesson={lesson} lang={lang} />
    </article>
  );
}
