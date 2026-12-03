import { useEffect, useMemo, useState } from 'react';
import { C, tr, loadProg, saveProg, streakDays, todayKey } from './lib/store.js';
import { tt } from './lib/i18n.js';
import { buildCertHTML } from './lib/cert.js';
import Helper from './components/Helper.jsx';
import Lesson from './components/Lesson.jsx';
import Profile from './components/Profile.jsx';
import Robot from './components/Robot.jsx';

const ready = () => C.lessons.filter((l) => l.ready);

export function useHash() {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const on = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export default function App() {
  const hash = useHash();
  const [lang, setLang] = useState(() => localStorage.getItem('m_lang') || 'ar');
  const [theme, setTheme] = useState(() => localStorage.getItem('m_theme') || 'light');
  const [prog, setProg] = useState(loadProg);
  const [menu, setMenu] = useState(false);
  const t = (k) => tt(k, lang);

  useEffect(() => { localStorage.setItem('m_lang', lang); }, [lang]);
  useEffect(() => { localStorage.setItem('m_theme', theme); }, [theme]);
  useEffect(() => {
    const h = document.documentElement;
    h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; h.dataset.theme = theme;
    document.title = t('name') + ' | Excel & Data Analysis';
  }, [lang, theme]);
  useEffect(() => { window.scrollTo(0, 0); setMenu(false); }, [hash]);
  useEffect(() => {
    if (!menu) return;
    const esc = (e) => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [menu]);

  const m = hash.match(/^#\/l\/(\w+)/);
  const lesson = m && C.lessons.find((x) => x.id === m[1] && x.ready);

  return (
    <>
      <header className="top">
        <a className="brand" href="#/"><span className="mark" aria-hidden="true">م</span><span>{t('name')}</span></a>
        <nav className="hn">
          <span className="mnav">
            <a href="#/" className={hash === '#/' ? 'on' : ''}>{t('nav_home')}</a>
            <a href="#/course" className={hash === '#/course' || lesson ? 'on' : ''}>{t('nav_course')}</a>
            <a href="#/me" className={hash === '#/me' ? 'on' : ''}>{t('nav_me')}</a>
          </span>
          <button
            className={'menuBtn' + (menu ? ' on' : '')}
            aria-expanded={menu}
            aria-controls="mcurtain"
            onClick={() => setMenu((m) => !m)}
          >
            <span>{hash === '#/me' ? t('nav_me') : (hash === '#/course' || lesson) ? t('nav_course') : t('nav_home')}</span>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <button className="chip" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
          <button className="chip" aria-label="Dark mode" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>◐</button>
        </nav>
        <div id="mcurtain" className={'curtain' + (menu ? ' open' : '')} hidden={!menu}>
          <a href="#/" className={hash === '#/' ? 'on' : ''}>{t('nav_home')}</a>
          <a href="#/course" className={hash === '#/course' || lesson ? 'on' : ''}>{t('nav_course')}</a>
          <a href="#/me" className={hash === '#/me' ? 'on' : ''}>{t('nav_me')}</a>
        </div>
      </header>
      <main id="app">
        {lesson ? <Lesson lesson={lesson} lang={lang} prog={prog} setProg={setProg} t={t} />
          : hash === '#/course' ? <Course lang={lang} t={t} prog={prog} />
          : hash === '#/me' ? <Profile lang={lang} t={t} prog={prog} setProg={setProg} />
          : hash === '#/cert' ? <Cert lang={lang} t={t} prog={prog} setProg={setProg} />
          : hash === '#/privacy' ? <Privacy lang={lang} t={t} />
          : hash === '#/contact' ? <Contact t={t} />
          : <Home lang={lang} t={t} prog={prog} />}
      </main>
      <Helper lesson={lesson} lang={lang} />
      <footer id="foot">
        <div>{t('copyr')}</div>
        <div className="fl"><a href="#/contact">{t('nav_contact')}</a> · <a href="#/privacy">{t('nav_priv')}</a></div>
      </footer>
    </>
  );
}

function Home({ lang, t, prog }) {
  const r = ready();
  const first = r.find((l) => !prog.done[l.id]) || r[0];
  const done = r.filter((l) => prog.done[l.id]).length;
  const pct = r.length ? Math.round((100 * done) / r.length) : 0;
  const st = streakDays(prog);
  const act = prog.act || {};
  const days = [];
  const base = new Date();
  for (let i = 6; i >= 0; i--) {
    const x = new Date(base);
    x.setDate(x.getDate() - i);
    const k = todayKey(x);
    days.push({ k, m: Math.round((act[k] || 0) / 60) });
  }
  const mx = Math.max(1, ...days.map((d) => d.m));
  return (
    <>
      <section className="lhero">
        <div className="lh1">
          <span className="pill">{t('free')} · {t('nosign')}</span>
          <h1>{t('h_t')}</h1>
          <p>{t('h_s')}</p>
          <p className="lcta">
            <a className="btn" href={'#/l/' + first.id}>{pct ? t('cont') : t('start')}</a>
            <a className="btn alt" href="#/course">{t('h_cta2')}</a>
          </p>
        </div>
        <div className="lh2">
          <div className="glass">
            <div className="grow">
              <span className="gtag">{t('prog')}</span>
              <b>{pct}%</b>
            </div>
            <div className="gbar"><span style={{ width: pct + '%' }} /></div>
            <div className="gspark" aria-hidden="true">
              {days.map((d) => <i key={d.k} className={d.m ? 'on' : ''} style={{ height: Math.max(6, Math.round((d.m / mx) * 100)) + '%' }} title={d.m + ' ' + t('min')} />)}
            </div>
            <div className="gstats">
              <div><b>{done}/{r.length}</b><small>{t('lessons')}</small></div>
              <div><b>{st}</b><small>{t('me_streak')}</small></div>
            </div>
            <a className="gbtn" href="#/me">{t('nav_me')} ←</a>
          </div>
        </div>
      </section>

      <section className="stats">
        {['st1', 'st2', 'st3', 'st4'].map((k) => <div key={k}>{t(k)}</div>)}
      </section>

      <h2 className="sh">{t('how_h')}</h2>
      <div className="grid3">
        {[1, 2, 3].map((i) => (
          <div className="card" key={i}><span className="num">{i}</span><h3>{t('how' + i + 't')}</h3><p>{t('how' + i + 'd')}</p></div>
        ))}
      </div>

      <h2 className="sh">{t('crs_h')}</h2>
      <a className="ccard" href="#/course">
        <div>
          <b>{tr(C.title, lang)}</b>
          <small>{tr(C.sub, lang)}</small>
          <small>{r.length} {t('lessons')} · {C.lessons.length} {lang === 'ar' ? 'في الخطة' : 'planned'}</small>
        </div>
        <span className="btn">{t('lsn_open')}</span>
      </a>
      <p className="exp">{t('crs_more')}</p>

      <h2 className="sh">{t('why_h')}</h2>
      <div className="grid2">
        {[1, 2, 3, 4].map((i) => <div className="card" key={i}><h3>{t('w' + i + 't')}</h3><p>{t('w' + i + 'd')}</p></div>)}
      </div>

      <h2 className="sh">{t('data_h')}</h2>
      <p className="exp">{t('data_n')}</p>
      <div className="list">
        {C.datasets.map((d) => (
          <a className="row" key={d.name} target="_blank" rel="noopener" href={d.url}>
            <span className="num">K</span>
            <span><b>{d.name}</b><small>{tr(d.why, lang)}</small></span>
            <span className="tag">{d.lic}</span>
          </a>
        ))}
      </div>

      <h2 className="sh">{t('faq_h')}</h2>
      <div className="faq">
        {[1, 2, 3, 4, 5].map((i) => (
          <details key={i}><summary>{t('q' + i)}</summary><p>{t('a' + i)}</p></details>
        ))}
      </div>

      <section className="ctaend">
        <Robot size={34} />
        <div>
          <b>{lang === 'ar' ? 'جاهز تبدأ؟' : 'Ready to start?'}</b>
          <small>{lang === 'ar' ? 'أول درس 30 دقيقة، وببلاش.' : 'First lesson is 30 minutes, free.'}</small>
        </div>
        <a className="btn" href={'#/l/' + first.id}>{t('start')}</a>
      </section>
    </>
  );
}

function Course({ lang, t, prog }) {
  const r = ready();
  const done = r.filter((l) => prog.done[l.id]).length;
  return (
    <>
      <section className="chead">
        <h1>{tr(C.title, lang)}</h1>
        <p>{tr(C.sub, lang)}</p>
        <div className="cprog"><span style={{ width: Math.round((100 * done) / r.length) + '%' }} /></div>
        <small><span className="num-run">{done}/{r.length}</span> {t('lessons')}</small>
      </section>
      <div className="list">
        {C.lessons.map((l, i) => {
          const nx = l.ready && !prog.done[l.id] && C.lessons.filter((x) => x.ready && !prog.done[x.id])[0] === l;
          return (
            <a key={l.id} className={'row' + (prog.done[l.id] ? ' done' : '') + (l.ready ? '' : ' off') + (nx ? ' next' : '')} href={l.ready ? '#/l/' + l.id : undefined}>
              <span className="num">{prog.done[l.id] ? '✓' : i + 1}</span>
              <span><b>{tr(l.title, lang)}</b>{l.ready && <small>{l.mins} {t('min')}</small>}</span>
              {l.ready ? <span className="go" aria-hidden="true">←</span> : <span className="tag">{t('soon')}</span>}
            </a>
          );
        })}
      </div>
      <section className="certcta">
        <div>
          <b>{lang === 'ar' ? 'خلصت الدروس كلها؟' : 'Finished every lesson?'}</b>
          <small>{lang === 'ar' ? 'استلم شهادة إتمام باسمك وجاهزة للطباعة.' : 'Get a printable certificate in your name.'}</small>
        </div>
        <a className="btn" href="#/cert">{t('cert')}</a>
      </section>
    </>
  );
}

function Cert({ lang, t, prog, setProg }) {
  const r = ready();
  const all = r.every((l) => prog.done[l.id]);
  useEffect(() => { if (all && !prog.certDate) setProg((p) => ({ ...p, certDate: new Date().toISOString().slice(0, 10) })); }, [all, prog.certDate, setProg]);
  const date = prog.certDate || new Date().toISOString().slice(0, 10);
  const html = useMemo(() => buildCertHTML({
    lang, name: prog.name, certDate: date, courseId: C.id, title: tr(C.title, lang),
    t: (k) => t(k),
  }), [lang, prog.name, date, t]);
  if (!all) return (<><p className="note">{t('lock')}</p><a className="btn" href="#/course">{t('back')}</a></>);
  return (
    <>
      <div className="noprint certbar">
        <label>
          <span>{lang === 'ar' ? 'اسمك على الشهادة' : 'Name on the certificate'}</span>
          <input className="nmin" placeholder={t('nm')} value={prog.name || ''} onChange={(e) => { const v = e.target.value; setProg((p) => { const n = { ...p, name: v }; saveProg(n); return n; }); }} />
        </label>
        <button className="btn" onClick={() => window.print()}>{t('print')}</button>
      </div>
      <div className="certwrap" dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}

function Privacy({ lang, t }) {
  const items = tr({ ar: T_ar(), en: T_en() }, lang);
  return (<article className="lesson"><h1>{t('pv_h')}</h1><ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></article>);
}
function T_ar() { return ['مسار مفيهوش تسجيل ومبنطلبش اسمك أو إيميلك.', 'تقدمك واسمك على الشهادة بيتحفظوا في متصفحك بس (localStorage) وممكن تمسحهم في أي وقت.', 'المحادثات مع المساعد بتتحفظ في متصفحك عشان تقدر ترجع لها، وممكن تمسحها من زرار المحادثات.', 'المساعد بيبعت سؤالك مع اسم الدرس لخدمة Cloudflare Workers AI عشان يرد عليك، وبيتحفظ عدد الأسئلة في اليوم بس.', 'لينكات الفيديوهات والمصادر بتفتح مواقع خارجية ليها سياساتها.']; }
function T_en() { return ['Masar has no sign up and does not ask for your name or email.', 'Your progress and certificate name are saved in your browser only (localStorage), and you can clear them any time.', 'Helper chats are saved in your browser so you can come back to them, and you can delete them from the Chats button.', 'The helper sends your question and the lesson name to Cloudflare Workers AI to get a reply; only the daily question count is kept.', 'Video and source links open external sites with their own policies.']; }

function Contact({ t }) {
  return (
    <article className="lesson">
      <h1>{t('ct_h')}</h1>
      <p>{t('ct_d')}</p>
      <p><a className="btn" target="_blank" rel="noopener" href="https://github.com/khalidsamy">{t('ct_b')}</a></p>
    </article>
  );
}
