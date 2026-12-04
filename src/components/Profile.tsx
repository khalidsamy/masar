import type { ReactNode } from 'react';
import { C, quizAcc, saveProg, streakDays, todayKey, totalMins, tr } from '../lib/store';
import { tt } from '../lib/i18n';
import { pathForLesson } from '../lib/routes';
import type { Lang, Progress, SetProg } from '../types';

interface ProfileProps {
  lang: Lang;
  t: (key: string) => string;
  prog: Progress;
  setProg: SetProg;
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
  const xp = done * 100 + quizRight * 10 + streak * 5;
  const level = 1 + Math.floor(xp / 300);
  const inLevel = xp % 300;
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
    <>
      <section className="mehero">
        <div className="meav">{initial}</div>
        <div className="mei">
          <input
            className="menin"
            placeholder={t('me_name')}
            maxLength={24}
            value={prog.name || ''}
            onChange={(event) => patch({ name: event.target.value })}
          />
          <div className="memeta">
            <span className="pill2">{t('me_lvl')} {level}</span>
            <span className="pill2">{xp} {t('me_xp')}</span>
            {streak > 0 && <span className="pill2 fire">{streak} {t('me_streak')}</span>}
          </div>
        </div>
        <div className="mering">
          <svg className="ring" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="8" />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="#ffc400"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference.toFixed(1)}
              strokeDashoffset={(circumference * (100 - pct) / 100).toFixed(1)}
              transform="rotate(-90 40 40)"
            />
            <text x="40" y="46" textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff">{pct}%</text>
          </svg>
          <small>{t('me_cert')}</small>
        </div>
        <div className="mebarwrap">
          <div className="mebar"><span style={{ width: Math.round((100 * inLevel) / 300) + '%' }} /></div>
          <small className="memut"><span className="num-run">{inLevel}/300</span> {t('me_xp')}</small>
        </div>
      </section>

      <section className="mestats">
        <div className="mstat"><b><span className="num-run">{done}/{lessons.length}</span></b><small>{t('me_lessons')}</small></div>
        <div className="mstat"><b>{mins}</b><small>{t('me_mins')}</small></div>
        <div className="mstat"><b>{accuracy === null ? '—' : accuracy + '%'}</b><small>{t('me_acc')}</small></div>
        <div className="mstat"><b>{streak}</b><small>{t('me_streak')}</small></div>
      </section>

      <h2 className="sh">{t('me_skills')}</h2>
      <div className="skls">
        {lessons.map((lesson) => {
          const score = quiz[lesson.id];
          const percent = score ? Math.round((100 * score.ok) / score.n) : prog.done[lesson.id] ? 100 : 0;
          const label = score ? score.ok + '/' + score.n : prog.done[lesson.id] ? t('me_doneonly') : t('me_none');
          return (
            <div className="skl" key={lesson.id}>
              <div className="skh"><b>{tr(lesson.title, lang)}</b><small>{label}</small></div>
              <div className="skb"><span style={{ width: percent + '%' }} /></div>
            </div>
          );
        })}
      </div>

      <h2 className="sh">{t('me_act')}</h2>
      {mins ? <div className="hmg">{cells}</div> : <p className="exp">{t('me_nodata')}</p>}

      <h2 className="sh">{t('me_badges')}</h2>
      <div className="bdgs">
        {badges.map(([label, on]) => <span key={label} className={'bdg' + (on ? ' on' : '')}>{label}</span>)}
      </div>

      <h2 className="sh">{t('me_next')}</h2>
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
    </>
  );
}
