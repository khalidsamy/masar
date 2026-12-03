import { C, tr, streakDays, totalMins, quizAcc, todayKey, saveProg } from '../lib/store.js';

const ready = () => C.lessons.filter((l) => l.ready);

import { tt } from '../lib/i18n.js';

export default function Profile({ lang, prog, setProg }) {
  const t = (k) => tt(k, lang);
  const r = ready();
  const done = r.filter((l) => prog.done[l.id]).length;
  const pct = r.length ? Math.round((100 * done) / r.length) : 0;
  const st = streakDays(prog);
  const acc = quizAcc(prog);
  const mins = totalMins(prog);
  const q = prog.q || {};
  let qok = 0;
  for (const k in q) qok += q[k].ok;
  const xp = done * 100 + qok * 10 + st * 5;
  const level = 1 + Math.floor(xp / 300);
  const cur = xp % 300;
  const next = r.find((l) => !prog.done[l.id]);
  const name = (prog.name || '').trim();
  const ini = name ? name.slice(0, 1).toUpperCase() : 'م';

  const set = (patch) => setProg((p) => { const n = { ...p, ...patch }; saveProg(n); return n; });

  const c = 2 * Math.PI * 34;
  const cells = [];
  const d = new Date();
  d.setDate(d.getDate() - 83);
  for (let i = 0; i < 84; i++) {
    const k = todayKey(d);
    const m = ((prog.act || {})[k] || 0) / 60;
    const v = m <= 0 ? 0 : m < 10 ? 1 : m < 25 ? 2 : m < 45 ? 3 : 4;
    cells.push(<i key={i} className={'hm v' + v} title={k + ' · ' + Math.round(m) + ' ' + t('min')} />);
    d.setDate(d.getDate() + 1);
  }

  const perfect = Object.keys(q).some((k) => q[k].n > 0 && q[k].ok === q[k].n);
  const badges = [
    [t('b1'), done >= 1],
    [t('b2'), done >= 3],
    [t('b3'), perfect],
    [t('b4'), st >= 3],
    [t('b5'), st >= 7],
    [t('me_cert'), r.length > 0 && done === r.length],
  ];

  return (
    <>
      <section className="mehero">
        <div className="meav">{ini}</div>
        <div className="mei">
          <input className="menin" placeholder={t('me_name')} maxLength={24} value={prog.name || ''} onChange={(e) => set({ name: e.target.value })} />
          <div className="memeta">
            <span className="pill2">{t('me_lvl')} {level}</span>
            <span className="pill2">{xp} {t('me_xp')}</span>
            {st > 0 && <span className="pill2 fire">{st} {t('me_streak')}</span>}
          </div>
        </div>
        <div className="mering">
          <svg className="ring" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="8" />
            <circle cx="40" cy="40" r="34" fill="none" stroke="#ffc400" strokeWidth="8" strokeLinecap="round" strokeDasharray={c.toFixed(1)} strokeDashoffset={(c * (100 - pct) / 100).toFixed(1)} transform="rotate(-90 40 40)" />
            <text x="40" y="46" textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff">{pct}%</text>
          </svg>
          <small>{t('me_cert')}</small>
        </div>
        <div className="mebarwrap">
          <div className="mebar"><span style={{ width: Math.round((100 * cur) / 300) + '%' }} /></div>
          <small className="memut"><span className="num-run">{cur}/300</span> {t('me_xp')}</small>
        </div>
      </section>

      <section className="mestats">
        <div className="mstat"><b><span className="num-run">{done}/{r.length}</span></b><small>{t('me_lessons')}</small></div>
        <div className="mstat"><b>{mins}</b><small>{t('me_mins')}</small></div>
        <div className="mstat"><b>{acc === null ? '—' : acc + '%'}</b><small>{t('me_acc')}</small></div>
        <div className="mstat"><b>{st}</b><small>{t('me_streak')}</small></div>
      </section>

      <h2 className="sh">{t('me_skills')}</h2>
      <div className="skls">
        {r.map((l) => {
          const s = q[l.id];
          const p = s ? Math.round((100 * s.ok) / s.n) : prog.done[l.id] ? 100 : 0;
          const lab = s ? s.ok + '/' + s.n : prog.done[l.id] ? t('me_doneonly') : t('me_none');
          return (
            <div className="skl" key={l.id}>
              <div className="skh"><b>{tr(l.title, lang)}</b><small>{lab}</small></div>
              <div className="skb"><span style={{ width: p + '%' }} /></div>
            </div>
          );
        })}
      </div>

      <h2 className="sh">{t('me_act')}</h2>
      {mins ? <div className="hmg">{cells}</div> : <p className="exp">{t('me_nodata')}</p>}

      <h2 className="sh">{t('me_badges')}</h2>
      <div className="bdgs">{badges.map(([label, on], i) => <span key={i} className={'bdg' + (on ? ' on' : '')}>{label}</span>)}</div>

      <h2 className="sh">{t('me_next')}</h2>
      {next ? (
        <a className="ccard" href={'#/l/' + next.id}>
          <div><b>{tr(next.title, lang)}</b><small>{next.mins} {t('min')}</small></div>
          <span className="btn">{t('me_go')}</span>
        </a>
      ) : (
        <a className="ccard" href="#/cert"><div><b>{t('cert')}</b></div><span className="btn">{t('شهادة إتمام', 'Certificate')}</span></a>
      )}
    </>
  );
}
