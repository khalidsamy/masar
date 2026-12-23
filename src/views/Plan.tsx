import { useEffect, useMemo, useState } from 'react';
import { C, tr } from '../lib/store';
import { pathForLesson } from '../lib/routes';
import { WATCH_TARGET, isPracticeLocked, loadWatch, watchedFraction } from '../lib/watch';
import {
  PER_WEEK_CHOICES,
  addDays,
  loadPlan,
  planSlots,
  savePlan,
  todayISO,
  weekStart,
  type PlanSettings,
} from '../lib/plan';
import { RELEASES } from '../data/releases';
import type { Lang, Lesson, Progress, TFunc } from '../types';
import { card, cx } from '../lib/ui';

interface PlanProps {
  lang: Lang;
  t: TFunc;
  prog: Progress;
}

/** Saturday first, the way the week is read here. */
const WEEKDAYS: { ar: string; en: string }[] = [
  { ar: 'السبت', en: 'Sat' },
  { ar: 'الأحد', en: 'Sun' },
  { ar: 'الاتنين', en: 'Mon' },
  { ar: 'الثلاثاء', en: 'Tue' },
  { ar: 'الأربعاء', en: 'Wed' },
  { ar: 'الخميس', en: 'Thu' },
  { ar: 'الجمعة', en: 'Fri' },
];

const lockIcon = (
  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
    <path
      d="M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function Plan({ lang, t, prog }: PlanProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [tab, setTab] = useState<'study' | 'publish'>('study');
  const [settings, setSettings] = useState<PlanSettings>(() => loadPlan());
  const [openLock, setOpenLock] = useState<string | null>(null);
  // Today is read after mount, so a page left open overnight, or a pre-rendered page built on
  // another day, still marks the right day.
  const [today, setToday] = useState<string>(() => todayISO());
  useEffect(() => {
    setToday(todayISO());
  }, []);
  // The first visit stores the plan it was given, so a default start date never slides forward
  // day by day behind the student's back.
  useEffect(() => {
    savePlan(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const live = C.lessons.filter((lesson) => lesson.ready);
  const done = live.filter((lesson) => prog.done[lesson.id]).length;
  const targetPct = Math.round(WATCH_TARGET * 100);

  /** The practice gate itself lives in lib/watch so the lesson page and this page cannot disagree. */
  const coverage = (lesson: Lesson): number =>
    lesson.embed ? Math.floor(watchedFraction(loadWatch(lesson.id, lesson.embed.id)) * 100) : lesson.film ? Math.floor(watchedFraction(loadWatch(lesson.id, lesson.film.src)) * 100) : 0;
  const lockedFor = (lesson: Lesson): boolean =>
    isPracticeLocked({
      videoId: lesson.embed?.id ?? lesson.film?.src ?? '',
      done: Boolean(prog.done[lesson.id]),
      declared: Boolean(prog.decl?.[lesson.id]),
      fraction: coverage(lesson) / 100,
    });

  const update = (next: PlanSettings): void => {
    setSettings(next);
    savePlan(next);
  };

  const lessonIds = live.map((lesson) => lesson.id);
  const slots = useMemo(
    () => planSlots(lessonIds, settings),
    // The lesson list is fixed by the course, so only the student's two choices can change it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.start, settings.perWeek, lessonIds.join(',')],
  );
  const byDate = useMemo(() => {
    const map = new Map<string, string>();
    for (const slot of slots) map.set(slot.date, slot.lessonId);
    return map;
  }, [slots]);

  const nextLesson = live.find((lesson) => !prog.done[lesson.id]);
  const nextSlot = nextLesson ? slots.find((slot) => slot.lessonId === nextLesson.id) : undefined;

  const firstWeek = weekStart(settings.start);
  const lastSlot = slots[slots.length - 1];
  const lastWeek = weekStart(lastSlot ? lastSlot.date : settings.start);
  const weeks: string[][] = [];
  for (let week = firstWeek; week <= lastWeek && weeks.length < 12; week = addDays(week, 7)) {
    const row: string[] = [];
    for (let i = 0; i < 7; i += 1) row.push(addDays(week, i));
    weeks.push(row);
  }

  const fmt = (iso: string): string =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
      day: 'numeric',
      month: 'long',
    }).format(new Date(iso + 'T00:00:00Z'));

  const fmtFull = (iso: string): string =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date(iso + 'T00:00:00Z'));

  /** What the next line says, without turning a missed day into a telling-off. */
  const nextLine = (): string => {
    if (!nextLesson) {
      return bi('خلصت الدروس المتاحة كلها. الشهادة جاهزة.', 'You finished every available lesson. Your certificate is ready.');
    }
    if (!nextSlot) return tr(nextLesson.title, lang);
    if (nextSlot.date === today) {
      return bi('الجاي النهارده: ' + tr(nextLesson.title, lang), 'Next today: ' + tr(nextLesson.title, lang));
    }
    if (nextSlot.date < today) {
      return bi(
        'الجاي: ' + tr(nextLesson.title, lang) + '، كان مقرر يوم ' + fmtFull(nextSlot.date),
        'Next: ' + tr(nextLesson.title, lang) + ', planned for ' + fmtFull(nextSlot.date),
      );
    }
    return bi('الجاي: ' + tr(nextLesson.title, lang) + ' يوم ' + fmtFull(nextSlot.date), 'Next: ' + tr(nextLesson.title, lang) + ' on ' + fmtFull(nextSlot.date));
  };

  const openLocked = openLock ? C.lessons.find((lesson) => lesson.id === openLock) : undefined;

  return (
    <>
      <section className="chead">
        <h1>{bi('خطة المذاكرة وخطة النشر', 'Study and publishing plans')}</h1>
        <p>
          {bi(
            'الدروس بترتيب مسار. إنت تختار تبدأ إمتى وتدرس كام يوم في الأسبوع، والخطة تحط الدروس على أيامك بالترتيب.',
            'The lessons keep the Masar order. You pick the start day and how many days a week you study, and the plan lays them on your days in that order.',
          )}
        </p>
      </section>

      <div className="ptabs" role="tablist" aria-label={bi('الخطة', 'Plan')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'study'}
          className={'ptab' + (tab === 'study' ? ' on' : '')}
          onClick={() => setTab('study')}
        >
          {bi('خطة المذاكرة', 'Study plan')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'publish'}
          className={'ptab' + (tab === 'publish' ? ' on' : '')}
          onClick={() => setTab('publish')}
        >
          {bi('خطة النشر', 'Publishing')}
        </button>
      </div>

      {tab === 'study' ? (
        <>
          <section className={card}>
            <label className="pfield">
              <span>{bi('تبدأ يوم', 'Start on')}</span>
              <input
                type="date"
                lang={lang}
                value={settings.start}
                onChange={(event) => {
                  const value = event.target.value;
                  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) update({ ...settings, start: value });
                }}
              />
              {/* The field itself is drawn by the browser in whatever format it likes, so the
                  chosen day is also written out here in words. */}
              <small className="pdate">{fmtFull(settings.start)}</small>
            </label>
            <label className="pfield">
              <span>{bi('تدرس كام يوم في الأسبوع', 'Days a week')}</span>
              <select
                value={settings.perWeek}
                onChange={(event) => update({ ...settings, perWeek: Number(event.target.value) })}
              >
                {PER_WEEK_CHOICES.map((n) => (
                  <option key={n} value={n}>
                    {n === 1
                      ? bi('يوم واحد', '1 day')
                      : n === 2
                        ? bi('يومين', '2 days')
                        : bi(n + ' أيام', n + ' days')}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className={cx(card, 'psum', 'flex-col items-stretch gap-[var(--space-2)] text-[length:var(--text-sm)] text-[color:var(--text-secondary)]')}>
            <div>
              <b>
                <span className="num-run">{done}/{live.length}</span>
              </b>{' '}
              <small>{bi('دروس خلصتها من الدروس المتاحة', 'lessons done of the ones available')}</small>
            </div>
            <div className="cprog" aria-hidden="true">
              <span style={{ width: Math.round((100 * done) / Math.max(1, live.length)) + '%' }} />
            </div>
            <p>{nextLine()}</p>
            {!nextLesson && (
              <a className="btn" href="/cert/">
                {t('cert')}
              </a>
            )}
          </section>

          <div className="pcal" role="grid" aria-label={bi('أيام الخطة', 'Plan days')}>
            <div className="pcal-hr" role="row">
              {WEEKDAYS.map((day) => (
                <div className="pcal-h" key={day.en} role="columnheader">
                  {lang === 'ar' ? day.ar : day.en}
                </div>
              ))}
            </div>
            {weeks.map((week) => (
              <div className="pcal-w" key={week[0]} role="row">
                {week.map((date) => {
                  const lessonId = byDate.get(date);
                  const lesson = lessonId ? C.lessons.find((item) => item.id === lessonId) : undefined;
                  const isDone = lessonId ? Boolean(prog.done[lessonId]) : false;
                  const before = date < settings.start;
                  const locked = lesson ? lockedFor(lesson) : false;
                  return (
                    <div
                      key={date}
                      role="gridcell"
                      className={
                        'pcal-d' +
                        (before ? ' off' : '') +
                        (date === today ? ' today' : '') +
                        (lesson ? ' has' : '') +
                        (isDone ? ' done' : '')
                      }
                    >
                      <span className="pcal-n">{Number(date.slice(8, 10))}</span>
                      {lesson && (
                        <>
                          {/* The cell shows the lesson number on a narrow screen and the title on a
                              wide one, so the name carries both and stays right at either width. */}
                          <a
                            className="pcal-l"
                            href={pathForLesson(lesson.id)}
                            aria-label={`${lesson.id.replace('l', '')}. ${tr(lesson.title, lang)}`}
                          >
                            {isDone && <span aria-hidden="true">✓ </span>}
                            <span className="pcal-k" aria-hidden="true">{lesson.id.replace('l', '')}</span>
                            <span className="pcal-t">{tr(lesson.title, lang)}</span>
                          </a>
                          <span className="pcal-m">
                            {lesson.mins} {t('min')}
                          </span>
                          {locked && (
                            <button
                              type="button"
                              className="pcal-lock"
                              aria-expanded={openLock === lesson.id}
                              aria-label={bi(
                                'التدريب مقفول، اضغط تعرف السبب',
                                'Practice locked, press to see why',
                              )}
                              onClick={() => setOpenLock(openLock === lesson.id ? null : lesson.id)}
                            >
                              {lockIcon}
                              <span>{bi('التدريب مقفول', 'Practice locked')}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {openLocked && (
            <section className="pnote" role="status">
              <b>{tr(openLocked.title, lang)}</b>
              <p>
                {bi(
                  'التدريب بيفتح بعد ما تتفرج على ' +
                    targetPct +
                    '% من فيديو الدرس، والوقت بيتحسب من التشغيل في صفحة الدرس. إنت عند ' +
                    coverage(openLocked) +
                    '%. ولو الفيديو مش شغال عندك، صفحة الدرس هتقولك تعمل إيه.',
                  'The practice opens once you have watched ' +
                    targetPct +
                    '% of the lesson video, and only time that plays on the lesson page counts. You are at ' +
                    coverage(openLocked) +
                    '%. If the video will not play for you, the lesson page will tell you what to do.',
                )}
              </p>
              <a href={pathForLesson(openLocked.id)}>{bi('افتح الدرس', 'Open the lesson')}</a>
            </section>
          )}

          <p className="pfoot">
            {bi('الخطة محفوظة على الجهاز ده بس، زي تقدمك.', 'The plan is saved on this device only, like your progress.')}
          </p>
        </>
      ) : (
        <>
          <section className={cx(card, 'psum', 'flex-col items-stretch gap-[var(--space-2)] text-[length:var(--text-sm)] text-[color:var(--text-secondary)]')}>
            <div>
              <b>
                <span className="num-run">{live.length}/{C.lessons.length}</span>
              </b>
              <small>{bi('دروس نزلت على المنصة', 'lessons live on the platform')}</small>
            </div>
            <p>{bi('اللي نزل واللي لسه.', 'What is out and what is still pending.')}</p>
          </section>

          <div className="plist" role="table" aria-label={bi('خطة النشر', 'Publishing plan')}>
            <div className="prow ph" role="row">
              <span role="columnheader">{bi('الدرس', 'Lesson')}</span>
              <span role="columnheader">{bi('المنصة', 'Platform')}</span>
              <span role="columnheader">{bi('فيديو الشرح', 'Walkthrough video')}</span>
            </div>
            {C.lessons.map((lesson) => {
              const release = RELEASES.find((item) => item.id === lesson.id);
              const liveOn = release?.live ?? null;
              const videoId = lesson.embed?.id ?? lesson.film?.src ?? '';
              return (
                <div className="prow" role="row" key={lesson.id}>
                  <span role="cell" className="pc-l">
                    <b>
                      {lesson.id.replace('l', '')}. {tr(lesson.title, lang)}
                    </b>
                    <small>
                      {lesson.mins} {t('min')}
                    </small>
                  </span>
                  <span role="cell">
                    {liveOn ? (
                      <span className="ptag on">{bi('نزل ' + fmt(liveOn), 'Live ' + fmt(liveOn))}</span>
                    ) : (
                      <span className="ptag">{t('soon')}</span>
                    )}
                  </span>
                  <span role="cell">
                    {lesson.film ? (
                      <span className="ptag on">{bi('متاح', 'Public')}</span>
                    ) : videoId ? (
                      <a
                        className="ptag on"
                        href={'https://www.youtube.com/watch?v=' + videoId}
                        target="_blank"
                        rel="noopener"
                      >
                        {bi('متاح', 'Public')}
                      </a>
                    ) : (
                      <span className="ptag off">{bi('لسه', 'Not yet')}</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="pfoot">
            {bi(
              'التواريخ مكتوبة يدويًا وممكن تتأخر عن الواقع. الجدول ده للمنصة بس، وجدول الشورتس بيتابع بره الموقع.',
              'These dates are written by hand and can lag behind reality. This table covers the platform only; the Shorts schedule is tracked outside the site.',
            )}
          </p>
        </>
      )}
    </>
  );
}
