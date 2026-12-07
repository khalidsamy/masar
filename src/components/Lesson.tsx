import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { addTime, saveProg, tr, trList, ytId } from '../lib/store';
import { navigate, pathForLesson } from '../lib/routes';
import { countLessonDone, countLessonView } from '../lib/count';
import Drills from './Drills';
import { visibleVideos } from '../lib/videos';
import { hasAlt, loadPlatform, platformHintSeen, savePlatform } from '../lib/platform';
import type { AltBlock, Platform } from '../lib/platform';
import type { Block, Lang, Lesson as LessonData, Progress, SetProg } from '../types';

interface LessonProps {
  lesson: LessonData;
  lang: Lang;
  prog: Progress;
  setProg: SetProg;
}

type SectionId = 'learn' | 'practice' | 'quiz' | 'videos' | 'sources';

function LessonVideo({ id, note, lang }: { id: string; note: string; lang: Lang }) {
  const [play, setPlay] = useState(false);
  const watch = 'https://www.youtube.com/watch?v=' + id;
  return (
    <figure className="lvid">
      <h3 className="lvid-h">{lang === 'ar' ? 'شوف الدرس بالفيديو' : 'Watch the lesson'}</h3>
      <div className="lvbox">
        {play ? (
          <iframe
            src={'https://www.youtube-nocookie.com/embed/' + id + '?rel=0'}
            title={lang === 'ar' ? 'فيديو الدرس' : 'Lesson video'}
            loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" className="lvplay" onClick={() => setPlay(true)} aria-label={lang === 'ar' ? 'شغّل فيديو الدرس' : 'Play the lesson video'}>
            <img
              src={'/video-' + id + '.jpg'}
              alt=""
              loading="lazy"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <span aria-hidden="true">▶</span>
          </button>
        )}
      </div>
      <figcaption>
        <span className="lvid-note">{note}</span>
        <a href={watch} target="_blank" rel="noopener">{lang === 'ar' ? 'افتحه على YouTube' : 'Open on YouTube'}</a>
      </figcaption>
    </figure>
  );
}

/** A block payload only renders when it is a non-empty string. */
function textOf(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}

export default function Lesson({ lesson, lang, prog, setProg }: LessonProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const blocks = lesson.body?.[lang] ?? [];
  const lessonUrl = typeof window === 'undefined' ? '' : window.location.origin + pathForLesson(lesson.id);
  const reportHref =
    'mailto:masarfordata@gmail.com?subject=' +
    encodeURIComponent((lang === 'ar' ? 'خطأ في درس: ' : 'Error in lesson: ') + lesson.title.ar) +
    '&body=' +
    encodeURIComponent(
      (lang === 'ar' ? 'الدرس: ' : 'Lesson: ') + lessonUrl + '\n\n' + (lang === 'ar' ? 'اللي لقيت غلط: ' : 'What is wrong: '),
    );
  const shareLesson = async (): Promise<void> => {
    const url = window.location.origin + pathForLesson(lesson.id);
    const title = tr(lesson.title, lang);
    const text = bi('درس مجاني بالعربي على مسار: ', 'A free Arabic lesson on Masar: ') + title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
      } catch {
        /* user closed the share sheet */
      }
      return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank', 'noopener');
  };
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const [section, setSection] = useState<SectionId>('learn');
  const [platform, setPlatform] = useState<Platform>('web');
  const [hintSeen, setHintSeen] = useState(true);
  const switchRef = useRef<HTMLDivElement>(null);
  const anchorTop = useRef<number | null>(null);
  useEffect(() => {
    setPlatform(loadPlatform());
    setHintSeen(platformHintSeen());
  }, []);
  useLayoutEffect(() => {
    if (anchorTop.current === null || !switchRef.current) return;
    const diff = switchRef.current.getBoundingClientRect().top - anchorTop.current;
    anchorTop.current = null;
    if (diff) window.scrollBy(0, diff);
  }, [platform]);
  const choosePlatform = (next: Platform): void => {
    anchorTop.current = switchRef.current ? switchRef.current.getBoundingClientRect().top : null;
    setPlatform(next);
    setHintSeen(true);
    savePlatform(next);
  };
  const hasPlatforms = hasAlt(blocks);
  const quiz = lesson.quiz ?? [];
  const videos = visibleVideos(lesson.videos ?? []);
  const sources = lesson.sources ?? [];

  useEffect(() => {
    setAnswers({});
    setGraded(false);
    setSection('learn');
    countLessonView(lesson.id);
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

  const sections: { id: SectionId; label: string; count?: number }[] = [
    { id: 'learn', label: bi('الشرح', 'Lesson') },
    { id: 'practice', label: bi('تدريب', 'Practice') },
    { id: 'quiz', label: bi('اختبار', 'Quiz'), count: quiz.length },
    { id: 'videos', label: bi('فيديوهات', 'Videos'), count: videos.length },
    { id: 'sources', label: bi('مصادر', 'Sources'), count: sources.length },
  ];

  const renderBlock = (block: Block, index: number): ReactNode => {
    const [kind, value] = block;
    if (kind === 'alt') {
      const alt = value as AltBlock;
      return (
        <div key={index} className="altbox">
          {alt.web.length > 0 && (
          <div className="alt alt-web" hidden={platform !== 'web'}>
            {alt.web.map((inner, i) => renderBlock(inner, i))}
          </div>
          )}
          {alt.desktop.length > 0 && (
          <div className="alt alt-desk" hidden={platform !== 'desktop'}>
            <p className="altlabel">
              {bi('Excel for Microsoft 365 على Windows. مصدرها Microsoft Support، ومسار ما جرّبتهاش، والنسخ الأقدم ممكن تختلف.', 'Excel for Microsoft 365 on Windows. Sourced from Microsoft Support and not tested by Masar. Older versions may differ.')}
            </p>
            {alt.desktop.map((inner, i) => renderBlock(inner, i))}
          </div>
          )}
          <p className="altsrc">
            {bi('المصدر', 'Source')}: <a href={alt.source.url} target="_blank" rel="noopener">{tr(alt.source.t, lang)}</a>
          </p>
        </div>
      );
    }

    if (kind === 'recap') {
      const recapText = textOf(value);
      if (!recapText) return null;
      return (
        <div key={index} className="bbox recap">
          <p className="bbox-k">{bi('قبل الدرس ده', 'Before this lesson')}</p>
          <p>{recapText}</p>
        </div>
      );
    }
    if (kind === 'steptext') {
      const st = value as { do?: string; steps?: string[]; why?: string; result?: string };
      const stepList = Array.isArray(st.steps) ? st.steps.filter((x) => typeof x === 'string' && x.trim() !== '') : [];
      return (
        <div key={index} className="steptext">
          {st.do ? <p><b>{bi('الفعل', 'Do')}:</b> {st.do}</p> : null}
          {stepList.length > 0 ? (
            <ol className="steplist">{stepList.map((s, i) => <li key={i}>{s}</li>)}</ol>
          ) : null}
          {st.why ? <p><b>{bi('ليه', 'Why')}:</b> {st.why}</p> : null}
          {st.result ? <p><b>{bi('النتيجة المتوقعة', 'Expected result')}:</b> {st.result}</p> : null}
        </div>
      );
    }
    if (kind === 'brief') {
      const b = value as { title: string; desc: string; file: string; cols: string; q: string; expected: string };
      return (
        <div key={index} className="bbox brief">
          <p className="bbox-k">{bi('الداتا بتاعة الدرس ده', 'The data for this lesson')}</p>
          <p className="bbox-t">{b.title}</p>
          <p>{b.desc}</p>
          <p><b>{bi('الملف اللي بنشتغل عليه', 'The file we work on')}:</b> <code dir="ltr">{b.file}</code></p>
          <p>{b.cols}</p>
          <p><b>{bi('السؤال اللي بنجاوب عليه', 'The question we answer')}:</b> {b.q}</p>
          <p><b>{bi('النتيجة اللي متوقعينها', 'The result we expect')}:</b> {b.expected}</p>
        </div>
      );
    }
    if (kind === 'trap') {
      const t = value as { body: string; fix: string; extra: string };
      return (
        <div key={index} className="bbox trap">
          <p className="bbox-k">{bi('الفخ الشائع', 'The common trap')}</p>
          <p>{t.body}</p>
          <p><b>{bi('إزاي تصلحه', 'How to fix it')}:</b> {t.fix}</p>
          <p>{t.extra}</p>
        </div>
      );
    }
    if (kind === 'check') {
      const c = value as { items?: string[] };
      const items = Array.isArray(c.items) ? c.items : [];
      const checkLabel = bi('تأكد إنك صح', 'Check that you are right');
      return (
        <div key={index} className="bbox check" role="group" aria-label={checkLabel}>
          <p className="bbox-k">{checkLabel}</p>
          <ol>{items.map((item, i) => <li key={i}>{item}</li>)}</ol>
        </div>
      );
    }
    const plain = textOf(value);
    if (kind === 'h') return plain ? <h2 key={index}>{plain}</h2> : null;
    if (kind === 'p') return plain ? <p key={index}>{plain}</p> : null;
    if (kind === 'note') return plain ? <p key={index} className="note">{plain}</p> : null;
    if (kind === 'data') {
      const d = value as { title: string; by?: string; pageUrl?: string; license?: string; licenseUrl?: string; files?: string[]; downloadUrl: string; downloadName: string; note: { ar: string; en: string } };
      return (
        <div key={index} className="dcard">
          <div className="dcard-h"><b>{d.title}</b>{d.by && <span className="dcard-by">{bi('بواسطة', 'by')} <bdi>{d.by}</bdi></span>}</div>
          <p className="dcard-note">{lang === 'ar' ? d.note.ar : d.note.en}</p>
          {d.files && d.files.length > 1 ? (
            <div className="dcard-dls">
              {d.files.map((f) => (
                <a key={f} className={f === d.downloadName ? 'dcard-dl' : 'dcard-dl alt'} href={'/data/' + f} download={f}>
                  <span>{bi('حمّل', 'Download')}</span> <code>{f}</code>
                </a>
              ))}
            </div>
          ) : (
            <a className="dcard-dl" href={d.downloadUrl} download={d.downloadName}>{bi('حمّل الملف من هنا', 'Download the file here')}{d.files && d.files.length ? ' · ' + d.downloadName : ''}</a>
          )}
          <p className="dcard-hint">{bi('لو الملف اتفتح كنص بدل ما يتحمّل، افتح الصفحة في متصفح عادي (Chrome أو Safari) وحمّله من هناك.', 'If the file opens as text instead of downloading, open this page in a regular browser (Chrome or Safari) and download it there.')}</p>
          {d.pageUrl && d.licenseUrl && <div className="dcard-links">
            <a href={d.pageUrl} target="_blank" rel="noopener">{bi('صفحة الداتا على Kaggle', 'Dataset page on Kaggle')}</a>
            <a href={d.licenseUrl} target="_blank" rel="noopener">{bi('رخصة ODC-By 1.0', 'ODC-By 1.0 license')}</a>
          </div>}
          {d.pageUrl && d.licenseUrl && <p className="dcard-attr">
            Perfume E-Commerce Dataset 2024 by kanchana1990, Kaggle,{' '}
            <a href={d.licenseUrl} target="_blank" rel="noopener">ODC-By 1.0</a>.{' '}
            {bi('الملفات زي ما هي من غير تعديل.', 'Files are unmodified.')}
          </p>}
        </div>
      );
    }
    if (kind === 'ol' || kind === 'ul') {
      const items = Array.isArray(value) ? value.map((item) => String(item)) : [];
      const List = kind === 'ol' ? 'ol' : 'ul';
      return <List key={index} className="blist">{items.map((item, i) => <li key={i}>{item}</li>)}</List>;
    }
    return null;
  };

  return (
    <article className="lesson">
      <header className="lhead">
        <a className="lback" href="/course/">← {bi('كل الدروس', 'All lessons')}</a>
        <h1>{tr(lesson.title, lang)}</h1>
        <p className="lmeta">{lesson.mins} {bi('دقيقة', 'min')} · {bi('درس', 'Lesson')} {lesson.id.replace('l', '')}</p>
        {lesson.testedOn && (
          <p className="ltested">{bi('اتجرّب على Excel للويب، ', 'Tested in Excel for the web, ')}{lesson.testedOn}</p>
        )}
        {hasPlatforms && (
          <div className="plat" ref={switchRef}>
            <span className="platq" id="platq">{bi('بتستخدم Excel على الكمبيوتر؟', 'Using desktop Excel?')}</span>
            <div className="platseg" role="group" aria-labelledby="platq">
              <button type="button" aria-pressed={platform === 'web'} onClick={() => choosePlatform('web')}>
                {bi('Excel للويب', 'Excel for the web')}
              </button>
              <button type="button" aria-pressed={platform === 'desktop'} onClick={() => choosePlatform('desktop')}>
                {bi('Excel على Windows', 'Excel on Windows')}
              </button>
            </div>
            {!hintSeen && (
              <p className="plathint">{bi('الدرس مكتوب على Excel للويب. اختار Excel على Windows عشان تشوف الخطوات المختلفة.', 'The lesson is written for Excel for the web. Pick Excel on Windows to see the steps that differ.')}</p>
            )}
          </div>
        )}
        {lesson.embed && <LessonVideo id={lesson.embed.id} note={tr(lesson.embed.note, lang)} lang={lang} />}
        <div className="lactions">
          <p className="lrep">
            <a href={reportHref}>{bi('في حاجة غلط في الدرس؟', 'Something wrong in this lesson?')}</a>
          </p>
          <button type="button" className="lshare" onClick={() => void shareLesson()}>
            {bi('شارك الدرس', 'Share lesson')}
          </button>
        </div>
      </header>

      <nav className="ltabs" aria-label={bi('أقسام الدرس', 'Lesson sections')}>
        {sections.map((item) => (
          <button
            key={item.id}
            className={'ltab' + (section === item.id ? ' on' : '')}
            aria-current={section === item.id ? 'page' : undefined}
            onClick={() => setSection(item.id)}
          >
            {item.label}
            {typeof item.count === 'number' && item.count > 0 && <span className="lcount">{item.count}</span>}
          </button>
        ))}
      </nav>

      {section === 'learn' && (
        <section className="lsec" id="sec-learn">
          {blocks.map((block, index) => renderBlock(block, index))}
          <div className="lnext">
            <button type="button" className="btn next" onClick={() => setSection('practice')}>
              {bi('خلصت الشرح، نروح للتدريب', 'Done reading, go to practice')}
            </button>
          </div>
        </section>
      )}

      {section === 'practice' && (
        <section className="lsec" id="sec-practice">
          <h2>{bi('تمرين وتدريب', 'Exercise and practice')}</h2>
          {lesson.exercise && (
            <div className="ex">
              <b>{bi('تمرين الدرس', 'Lesson exercise')}:</b> {tr(lesson.exercise, lang)}
            </div>
          )}
          {lesson.exerciseTasks && lesson.exerciseTasks.length > 0 && (
            <ol className="tasks">
              {lesson.exerciseTasks.map((task, i) => <li key={i}>{tr(task, lang)}</li>)}
            </ol>
          )}
          {lesson.exerciseAnswers && lesson.exerciseAnswers.length > 0 && (
            <div className="bbox answers" role="group" aria-label={bi('الحل النهائي', 'The answers')}>
              <p className="bbox-k">{bi('الحل النهائي', 'The answers')}</p>
              <ol>{lesson.exerciseAnswers.map((item, i) => <li key={i}>{tr(item, lang)}</li>)}</ol>
            </div>
          )}
          <Drills lessonId={lesson.id} lang={lang} setProg={setProg} />
          <div className="lnext">
            <button type="button" className="btn next" onClick={() => setSection('quiz')}>
              {bi('دلوقتي اختبر نفسك', 'Now take the quiz')}
            </button>
          </div>
        </section>
      )}

      {section === 'quiz' && (
        <section className="lsec" id="sec-quiz">
          <h2>{bi('اختبر نفسك', 'Quick quiz')}</h2>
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
                <p className={'fb ' + (answers[index] === question.a ? 'ok' : 'bad')} role="status" aria-live="polite">
                  <span className="fbmark" aria-hidden="true">{answers[index] === question.a ? '✓' : '✗'}</span>
                  <b className="fbword">{answers[index] === question.a ? bi('صح', 'Correct') : bi('مش صح', 'Not quite')}</b>
                  {' '}{tr(question.e, lang)}
                </p>
              )}
            </div>
          ))}
          {allAnswered && (
            <p className="lscore"><b>{bi('النتيجة', 'Score')}: <span className="num-run">{right}/{quiz.length}</span></b></p>
          )}
          <div className="lnext">
            <button type="button" className="btn next" onClick={() => setSection('videos')}>
              {bi('فيديوهات الدرس', 'Lesson videos')}
            </button>
          </div>
        </section>
      )}

      {section === 'videos' && (
        <section className="lsec" id="sec-videos">
          <h2>{bi('فيديوهات الدرس', 'Lesson videos')}</h2>
          <p className="exp">
            {bi('كل فيديو هنا متأكد إنه شغال ومتاح ومطابق للدرس.', 'Every video here is checked to be live, public and on topic.')}
          </p>
          {!videos.length && (
            <p className="exp">{bi('الدرس ده مش محتاج فيديو: الخطوات كلها مكتوبة فوق بالتفصيل.', 'This lesson needs no video: every step is written out above.')}</p>
          )}
          {videos.length ? (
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
          ) : (
            <p className="note">{bi('مفيش فيديوهات متاحة للدرس ده دلوقتي.', 'No videos available for this lesson right now.')}</p>
          )}
          <div className="lnext">
            <button type="button" className="btn next" onClick={() => setSection('sources')}>
              {bi('المصادر الرسمية', 'Official sources')}
            </button>
          </div>
        </section>
      )}

      {section === 'sources' && (
        <section className="lsec" id="sec-sources">
          <h2>{bi('المصادر الرسمية', 'Official sources')}</h2>
          {!sources.length && (
            <p className="exp">{bi('مفيش مصادر خارجية في الدرس ده.', 'No external sources for this lesson.')}</p>
          )}
          <ul className="srcs">
            {sources.map((source) => (
              <li key={source.url}><a href={source.url} target="_blank" rel="noopener">{tr(source.t, lang)}</a></li>
            ))}
          </ul>
          <div className="lnext">
            <a className="btn alt" href="/course/">{bi('كل الدروس', 'All lessons')}</a>
            <button
              className="btn"
              onClick={() => {
                setProg((prev) => {
                  const next: Progress = { ...prev, done: { ...prev.done, [lesson.id]: true } };
                  saveProg(next);
                  return next;
                });
                countLessonDone(lesson.id);
                navigate('/course/');
              }}
            >
              {prog.done[lesson.id] ? '✓ ' : ''}{bi('خلصت الدرس', 'Mark as done')}
            </button>
          </div>
        </section>
      )}
    </article>
  );
}
