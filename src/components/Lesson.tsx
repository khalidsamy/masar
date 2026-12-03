import { useEffect, useState } from 'react';
import { addTime, saveProg, tr, trList, ytId } from '../lib/store';
import Drills from './Drills';
import { visibleVideos } from '../lib/videos';
import type { Lang, Lesson as LessonData, Progress, SetProg } from '../types';

interface LessonProps {
  lesson: LessonData;
  lang: Lang;
  prog: Progress;
  setProg: SetProg;
}

export default function Lesson({ lesson, lang, prog, setProg }: LessonProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const blocks = lesson.body?.[lang] ?? [];
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const quiz = lesson.quiz ?? [];

  useEffect(() => {
    setAnswers({});
    setGraded(false);
    const timer = setInterval(() => setProg((prev) => addTime(prev, 15)), 15000);
    return () => clearInterval(timer);
  }, [lesson.id, setProg]);

  const answered = Object.keys(answers).length;
  const right = quiz.reduce((total, question, index) => total + (answers[index] === question.a ? 1 : 0), 0);
  const allAnswered = answered === quiz.length;

  useEffect(() => {
    if (!allAnswered || graded) return;
    setGraded(true);
    setProg((prev) => {
      const next: Progress = { ...prev, q: { ...(prev.q ?? {}), [lesson.id]: { ok: right, n: quiz.length } } };
      saveProg(next);
      return next;
    });
  }, [allAnswered, graded, right, lesson.id, quiz.length, setProg]);

  const videos = visibleVideos(lesson.videos ?? []);
  const sources = lesson.sources ?? [];

  return (
    <article className="lesson">
      <h1>{tr(lesson.title, lang)}</h1>
      <p className="lmeta">{lesson.mins} {bi('دقيقة', 'min')}</p>
      {blocks.map((block, index) => {
        const [kind, value] = block;
        if (kind === 'h') return <h2 key={index}>{String(value)}</h2>;
        if (kind === 'p') return <p key={index}>{String(value)}</p>;
        if (kind === 'note') return <p key={index} className="note">{String(value)}</p>;
        if (kind === 'ol' || kind === 'ul') {
          const items = Array.isArray(value) ? value.map((item) => String(item)) : [];
          const List = kind === 'ol' ? 'ol' : 'ul';
          return <List key={index}>{items.map((item) => <li key={item}>{item}</li>)}</List>;
        }
        return null;
      })}

      {videos.length > 0 && (
        <>
          <h2>{bi('فيديوهات الدرس', 'Lesson videos')}</h2>
          <div className="vids">
            {videos.map((video) => {
              const id = ytId(video.url);
              return (
                <a key={video.url} className="vid" href={video.url} target="_blank" rel="noopener">
                  <img src={'https://i.ytimg.com/vi/' + (id ?? '') + '/hqdefault.jpg'} alt="" loading="lazy" />
                  <span><b>{video.title}</b><small>{tr(video.note, lang)}</small></span>
                  <em>{video.lang === 'ar' ? 'عربي' : 'EN'}</em>
                </a>
              );
            })}
          </div>
        </>
      )}

      {sources.length > 0 && (
        <>
          <h2>{bi('المصدر الرسمي', 'Official source')}</h2>
          <ul className="srcs">
            {sources.map((source) => (
              <li key={source.url}><a href={source.url} target="_blank" rel="noopener">{tr(source.t, lang)}</a></li>
            ))}
          </ul>
        </>
      )}

      {lesson.exercise && <div className="ex"><b>{bi('تمرين', 'Exercise')}:</b> {tr(lesson.exercise, lang)}</div>}

      <Drills lessonId={lesson.id} lang={lang} setProg={setProg} />

      <h2>{bi('اختبر نفسك', 'Quick quiz')}</h2>
      <div>
        {quiz.map((question, index) => (
          <div className="q" key={question.q.ar}>
            <b>{tr(question.q, lang)}</b>
            {trList(question.o, lang).map((option, choice) => (
              <label key={option} className={'opt' + (answers[index] === choice ? ' sel' : '')}>
                <input
                  type="radio"
                  name={'q' + index}
                  checked={answers[index] === choice}
                  onChange={() => setAnswers((prev) => ({ ...prev, [index]: choice }))}
                />{' '}{option}
              </label>
            ))}
            {answers[index] !== undefined && (
              <p className="fb">{answers[index] === question.a ? '✓' : '✗'} {tr(question.e, lang)}</p>
            )}
          </div>
        ))}
        {allAnswered && (
          <p><b>{bi('النتيجة', 'Score')}: <span className="num-run">{right}/{quiz.length}</span></b></p>
        )}
      </div>

      <div className="nav noprint">
        <a className="btn alt" href="#/course">{bi('كل الدروس', 'All lessons')}</a>
        <button
          className="btn"
          onClick={() => {
            setProg((prev) => {
              const next: Progress = { ...prev, done: { ...prev.done, [lesson.id]: true } };
              saveProg(next);
              return next;
            });
            window.location.hash = '#/course';
          }}
        >
          {prog.done[lesson.id] ? '✓ ' : ''}{bi('خلصت الدرس', 'Mark as done')}
        </button>
      </div>
    </article>
  );
}
