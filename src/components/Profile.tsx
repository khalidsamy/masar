import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { exportCode, hasProgress, mergeProgress, parseCode } from '../lib/progcode';
import { C, quizAcc, saveProg, streakDays, todayKey, totalMins, tr } from '../lib/store';
import { tt } from '../lib/i18n';
import { pathForLesson } from '../lib/routes';
import { downloadProgress, skillsUnlocked, PASS_RATIO } from '../lib/review';
import ProgressNotice from './ProgressNotice';
import ReviewPlan from './ReviewPlan';
import { loadReviewLog, type ReviewLog } from '../lib/review-log';
import { CertReadiness, WeeklyGoal } from './GoalCert';
import type { Lang, Progress, SetProg } from '../types';
import { card, cardHeading, cx, pill2, pill2Fire } from '../lib/ui';

interface ProfileProps {
  lang: Lang;
  t: (key: string) => string;
  prog: Progress;
  setProg: SetProg;
}

const AV_KEY = 'm_av';
const AV_COLORS = ['#0f8a79', '#2563a8', '#7a4fb3', '#b0455f', '#b7791f', '#4a5a57'];

function loadAvatar(): number {
  try {
    const n = Number(localStorage.getItem(AV_KEY));
    return Number.isInteger(n) && n >= 0 && n < AV_COLORS.length ? n : 0;
  } catch {
    return 0;
  }
}

function Icon({ d }: { d: string }) {
  return (
    <svg className="sico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function Profile({ lang, prog, setProg }: ProfileProps) {
  const t = (key: string): string => tt(key, lang);
  const lessons = C.lessons.filter((l) => l.ready);
  const done = lessons.filter((l) => prog.done[l.id]).length;
  const pct = lessons.length ? Math.round((100 * done) / lessons.length) : 0;
  const streak = streakDays(prog);
  const accuracy = quizAcc(prog);
  const mins = totalMins(prog);
  const quiz = prog.q ?? {};
  let quizRight = 0;
  for (const key of Object.keys(quiz)) quizRight += quiz[key]?.ok ?? 0;
  const rawXp = done * 100 + quizRight * 10 + streak * 5;
  // A broken streak must not take a level back, so XP keeps the highest value it has reached.
  const xp = Math.max(rawXp, prog.xpBest ?? 0);
  const level = 1 + Math.floor(xp / 300);
  const inLevel = xp % 300;

  useEffect(() => {
    if (xp <= (prog.xpBest ?? 0)) return;
    setProg((prev) => {
      const next: Progress = { ...prev, xpBest: Math.max(prev.xpBest ?? 0, xp) };
      saveProg(next);
      return next;
    });
  }, [xp, prog.xpBest, setProg]);
  const next = lessons.find((l) => !prog.done[l.id]);
  const name = (prog.name || '').trim();
  const initial = name ? name.slice(0, 1).toUpperCase() : 'م';
  const circumference = 2 * Math.PI * 34;

  const patch = (changes: Partial<Progress>): void => {
    setProg((prev) => {
      const updated: Progress = { ...prev, ...changes };
      saveProg(updated);
      return updated;
    });
  };

  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [pasted, setPasted] = useState('');
  const [pending, setPending] = useState<Progress | null>(null);
  const [note, setNote] = useState('');
  const [shown, setShown] = useState('');
  const [avatar, setAvatar] = useState<number>(loadAvatar);
  const pickAvatar = (index: number): void => {
    setAvatar(index);
    try {
      localStorage.setItem(AV_KEY, String(index));
    } catch {
      /* storage blocked: the colour stays for this visit */
    }
  };

  const copyCode = async (): Promise<void> => {
    const code = exportCode(prog);
    setShown(code);
    try {
      await navigator.clipboard.writeText(code);
      setNote(bi('الكود اتنسخ. الصقه في أي مكان تحفظه فيه.', 'Code copied. Paste it somewhere safe.'));
    } catch {
      setNote(bi('اتعذر النسخ التلقائي. انسخ الكود من الصندوق تحت.', 'Could not copy automatically. Copy the code from the box below.'));
    }
  };

  const readCode = (): void => {
    const parsed = parseCode(pasted);
    if (!parsed) {
      setPending(null);
      setNote(bi('الكود ده مش صحيح. تأكد إنك نسخته كله.', 'This code is not valid. Make sure you copied all of it.'));
      return;
    }
    if (!hasProgress(prog)) {
      applyImport(parsed);
      return;
    }
    setPending(parsed);
    setNote('');
  };

  const applyImport = (incoming: Progress): void => {
    setProg((prev) => {
      const merged = mergeProgress(prev, incoming);
      saveProg(merged);
      return merged;
    });
    setPending(null);
    setPasted('');
    setNote(bi('تمام، التقدم اتدمج.', 'Done, your progress was merged.'));
  };

  const cells: ReactNode[] = [];
  const day = new Date();
  day.setDate(day.getDate() - 83);
  for (let i = 0; i < 84; i += 1) {
    const key = todayKey(day);
    const spent = ((prog.act ?? {})[key] ?? 0) / 60;
    const shade = spent <= 0 ? 0 : spent < 10 ? 1 : spent < 25 ? 2 : spent < 45 ? 3 : 4;
    cells.push(
      <i key={key} className={'hm v' + shade} title={key + ' · ' + Math.round(spent) + ' ' + t('min')} />,
    );
    day.setDate(day.getDate() + 1);
  }

  const perfect = Object.keys(quiz).some((key) => {
    const entry = quiz[key];
    return entry !== undefined && entry.n > 0 && entry.ok === entry.n;
  });
  const badges: [string, boolean][] = [
    [t('b1'), done >= 1],
    [t('b2'), done >= 3],
    [t('b3'), perfect],
    [t('b4'), streak >= 3],
    [t('b5'), streak >= 7],
    [t('me_cert'), lessons.length > 0 && done === lessons.length],
  ];

  return (
    <div className="pf">
      <aside className="pf-side">
        <section className="mehero">
          <h1 className="sr">{bi('بروفايلي وتقدمي', 'My profile and progress')}</h1>
          <div className="meav" style={{ background: AV_COLORS[avatar] }}>{initial}</div>
          <div className="mei">
            <input
              className="menin"
              placeholder={t('me_name')}
              aria-label={t('me_name')}
              maxLength={24}
              value={prog.name || ''}
              onChange={(event) => patch({ name: event.target.value })}
            />
            <div className="memeta">
              <span className={pill2}>{t('me_lvl')} {level}</span>
              <span className={pill2}>{xp} {t('me_xp')}</span>
              {streak > 0 && <span className={cx(pill2, pill2Fire)}>{streak} {t('me_streak')}</span>}
            </div>
          </div>
          <div className="mering">
            <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
              <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="8" />
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference.toFixed(1)}
                strokeDashoffset={(circumference * (100 - pct) / 100).toFixed(1)}
                transform="rotate(-90 40 40)"
              />
              <text x="40" y="46" textAnchor="middle" fontSize="17" fontWeight="700" fill="currentColor">{pct}%</text>
            </svg>
            <small>{t('me_cert')}</small>
          </div>
          <div className="mebarwrap">
            <div className="mebar"><span style={{ width: Math.round((100 * inLevel) / 300) + '%' }} /></div>
            <small className="memut"><span className="num-run">{inLevel}/300</span> {t('me_xp')}</small>
          </div>
        </section>

        <section className={cx(card, 'avpick')} aria-label={bi('لون الأفاتار', 'Avatar colour')}>
          <h2 className="ph">{bi('لون الأفاتار', 'Avatar colour')}</h2>
          <div className="avsw" role="group">
            {AV_COLORS.map((color, index) => (
              <button
                key={color}
                type="button"
                className="avdot"
                aria-pressed={avatar === index}
                aria-label={bi('لون ', 'Colour ') + (index + 1)}
                onClick={() => pickAvatar(index)}
              >
                <i style={{ background: color }} />
              </button>
            ))}
          </div>
          <p className="exp">{bi('بيتحفظ على الجهاز ده بس.', 'Saved on this device only.')}</p>
        </section>

        <section className={cx(card, 'certcard')} aria-label={t('cert')}>
          <h2 className="ph">{t('cert')}</h2>
          <div className="cmini" aria-hidden="true">
            <b>{bi('شهادة إتمام', 'Certificate of completion')}</b>
            <span>{name || bi('اسمك هنا', 'Your name here')}</span>
            <small>{bi('مسار', 'Masar')}</small>
          </div>
          <p className="exp">
            <span className="num-run">{done}/{lessons.length}</span> {bi('دروس خلصانة', 'lessons finished')}
          </p>
          <a className="btn alt" href="/cert/">{lang === 'ar' ? 'افتح الشهادة' : 'Open certificate'}</a>
        </section>
      </aside>

      <div className="pf-main">
        <section className={cx(card, 'nextcard')} aria-labelledby="nxh">
          <h2 className="ph" id="nxh">{t('me_next')}</h2>
          {next ? (
            <a className="ccard" href={pathForLesson(next.id)}>
              <div><b>{tr(next.title, lang)}</b><small>{next.mins} {t('min')}</small></div>
              <span className="btn">{t('me_go')}</span>
            </a>
          ) : (
            <a className="ccard" href="/cert/">
              <div><b>{t('cert')}</b></div>
              <span className="btn">{lang === 'ar' ? 'شهادة إتمام' : 'Certificate'}</span>
            </a>
          )}
        </section>

        <ProgressNotice lang={lang} prog={prog} />

        <section className="mestats">
          <div className="mstat"><Icon d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 19V5" /><b><span className="num-run">{done}/{lessons.length}</span></b><small>{t('me_lessons')}</small></div>
          <div className="mstat"><Icon d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" /><b>{mins}</b><small>{t('me_mins')}</small></div>
          <div className="mstat"><Icon d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" /><b>{accuracy === null ? t('me_none') : accuracy + '%'}</b><small>{t('me_acc')}</small></div>
          <div className="mstat"><Icon d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 1 2 0-3 0-5 2-8z" /><b>{streak}</b><small>{t('me_streak')}</small></div>
        </section>

        <WeeklyGoal lang={lang} prog={prog} />

        <CertReadiness lang={lang} prog={prog} />

        <section className={cx(card)} aria-labelledby="skh">
          <h2 className={cardHeading} id="skh">{t('me_skills')}</h2>
          <div className="skls">
            {lessons.map((lesson) => {
              const score = quiz[lesson.id];
              const percent = score ? Math.round((100 * score.ok) / score.n) : prog.done[lesson.id] ? 100 : 0;
              const declared = Boolean(prog.decl?.[lesson.id]);
              const base = score ? score.ok + '/' + score.n : prog.done[lesson.id] ? t('me_doneonly') : t('me_none');
              // Plain words, no warning colour: the record says how the unlock was earned.
              const label = declared ? base + ' · ' + bi('فتحته بكلامك', 'opened on your word') : base;
              return (
                <div className="skl" key={lesson.id}>
                  <div className="skh"><b>{tr(lesson.title, lang)}</b><small>{label}</small></div>
                  <div className="skb"><span style={{ width: percent + '%' }} /></div>
                </div>
              );
            })}
          </div>
        </section>

        <ReviewPlan lang={lang} prog={prog} setProg={setProg} />

        <ReviewCard lang={lang} />

        <section className={cx(card)} aria-labelledby="cah">
          <h2 className={cardHeading} id="cah">{bi('أنا أعرف أعمل إيه', 'What I can do')}</h2>
        <p className="exp">
          {bi(
            `الخطوات اللي الدرس بيشرحها. بتظهر لما تخلّص الدرس وتعدّي الاختبار (${Math.round(PASS_RATIO * 100)}% أو أكتر). دي مش شهادة ومش اختبار مستقل.`,
            `The steps each lesson teaches. They unlock when you finish the lesson and pass its quiz (${Math.round(PASS_RATIO * 100)}% or more). This is not a certificate or an independent test.`,
          )}
        </p>
        <div className="cans">
          {lessons.map((lesson) => {
            const open = skillsUnlocked(prog, lesson.id);
            const items = lesson.skills ?? [];
            if (!items.length) return null;
            return (
              <section className={'can' + (open ? ' on' : '')} key={lesson.id}>
                <h3>{open ? '✓ ' : ''}{tr(lesson.title, lang)}</h3>
                {open ? (
                  <ul>{items.map((item) => <li key={item.en}>{tr(item, lang)}</li>)}</ul>
                ) : (
                  <p className="exp">
                    {prog.done[lesson.id]
                      ? bi('عدّي اختبار الدرس عشان تظهر.', 'Pass the lesson quiz to unlock.')
                      : bi('خلّص الدرس وعدّي اختباره عشان تظهر.', 'Finish the lesson and pass its quiz to unlock.')}
                  </p>
                )}
              </section>
            );
          })}
        </div>
        </section>

        <section className={cx(card)} aria-labelledby="ach">
          <h2 className={cardHeading} id="ach">{t('me_act')}</h2>
          {mins ? <div className="hmg">{cells}</div> : (
            <div className="empty">
              <p className="exp">{t('me_nodata')}</p>
              {next && <a className="btn alt" href={pathForLesson(next.id)}>{t('me_go')}</a>}
            </div>
          )}
        </section>

        <section className={cx(card)} aria-labelledby="bgh">
          <h2 className={cardHeading} id="bgh">{t('me_badges')}</h2>
          <div className="bdgs">
            {badges.map(([label, on]) => <span key={label} className={'bdg' + (on ? ' on' : '')}>{label}</span>)}
          </div>
        </section>

  <details className={cx(card, 'setcard')}>
            <summary>{bi('إعدادات وحفظ التقدم', 'Settings and progress backup')}</summary>
            <div className="pcode">
          <p className="exp">
            {bi(
              'تقدمك محفوظ على الجهاز ده بس. انسخ الكود ده والصقه على جهازك التاني. الكود مفيهوش اسمك ومش بيتبعت لأي سيرفر، بينتقل بالنسخ واللصق بس.',
              'Your progress lives on this device only. Copy this code and paste it on your other device. The code does not include your name and is never sent to a server. It only moves by copy and paste.',
            )}
          </p>
          <div className="lnext">
            <button type="button" className="btn alt" onClick={() => void copyCode()}>{bi('انسخ كود التقدم', 'Copy progress code')}</button>
            <button type="button" className="btn alt" onClick={() => downloadProgress(prog, lang)}>{bi('نزّل تقدمي (.txt)', 'Download my progress (.txt)')}</button>
          </div>
          {shown && <textarea className="pcbox" readOnly dir="ltr" rows={3} value={shown} onFocus={(e) => e.target.select()} />}
          <label className="pclabel" htmlFor="pcin">{bi('عندك كود؟ الصقه هنا', 'Have a code? Paste it here')}</label>
          <textarea id="pcin" className="pcbox" dir="ltr" rows={3} value={pasted} onChange={(e) => { setPasted(e.target.value); setPending(null); }} />
          <button type="button" className="btn" disabled={!pasted.trim()} onClick={readCode}>{bi('استورد التقدم', 'Import progress')}</button>
          {pending && (
            <div className="pcconf" role="alert">
              <p>
                {bi(
                  `الكود فيه ${Object.keys(pending.done).length} درس خلصان. هندمجه مع تقدمك الحالي وناخد الأكتر تقدماً في كل درس، ومفيش حاجة هتتمسح. كمل؟`,
                  `This code has ${Object.keys(pending.done).length} finished lessons. It will be merged with your current progress, keeping the furthest per lesson, and nothing is deleted. Continue?`,
                )}
              </p>
              <div className="lnext">
                <button type="button" className="btn" onClick={() => applyImport(pending)}>{bi('أيوه، ادمج', 'Yes, merge')}</button>
                <button type="button" className="btn ghost" onClick={() => setPending(null)}>{bi('إلغاء', 'Cancel')}</button>
              </div>
            </div>
          )}
          {note && <p className="exp" aria-live="polite">{note}</p>}
        </div>
          </details>
      </div>
    </div>
  );
}

/**
 * The last quick review, and a way to take another. It is read after the mount because the score
 * is kept in this browser only, so the prerendered page says the same thing for everyone.
 */
function ReviewCard({ lang }: { lang: Lang }) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [log, setLog] = useState<ReviewLog | null>(null);
  useEffect(() => setLog(loadReviewLog()), []);
  return (
    <section className={cx(card)} aria-labelledby="qrvh">
      <h2 className={cardHeading} id="qrvh">{bi('مراجعة سريعة', 'Quick review')}</h2>
      <p className="exp">
        {log
          ? bi(
            `آخر مراجعة: ${log.ok}/${log.n}. الأسئلة بتتغيّر كل مرة، فجرّب مجموعة تانية.`,
            `Last review: ${log.ok}/${log.n}. The questions change every time, so try another set.`,
          )
          : bi(
            'عشرة أسئلة من دروس مختلفة، عشان تتأكد إن اللي اتعلمته فضل معاك.',
            'Ten questions from different lessons, to check that what you learned stayed with you.',
          )}
      </p>
      <a className="btn alt" href="/review/">{bi('ابدأ مراجعة', 'Start a review')}</a>
    </section>
  );
}
