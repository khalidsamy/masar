import { C, tr, streakDays, todayKey } from '../lib/store';
import Robot from '../components/Robot';
import { pathForLesson } from '../lib/routes';
import Subscribe from '../components/Subscribe';
import { hasActivity } from '../components/ResumeCard';
import type { Lang, Progress, TFunc } from '../types';

interface HomeProps {
  lang: Lang;
  t: TFunc;
  prog: Progress;
}

const STAT_KEYS = ['st1', 'st2', 'st3', 'st4'];
const HOW_STEPS = [1, 2, 3];
const WHY_CARDS = [1, 2, 3, 4];
const FAQ_ITEMS = [1, 2, 3, 4, 5];

export default function Home({ lang, t, prog }: HomeProps) {
  const lessons = C.lessons.filter((l) => l.ready);
  const first = lessons.find((l) => !prog.done[l.id]) ?? lessons[0];
  if (!first) return null;
  const done = lessons.filter((l) => prog.done[l.id]).length;
  const pct = lessons.length ? Math.round((100 * done) / lessons.length) : 0;
  const streak = streakDays(prog);
  const act = prog.act ?? {};
  const days: { key: string; mins: number }[] = [];
  const base = new Date();

  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(base);
    day.setDate(day.getDate() - i);
    const key = todayKey(day);
    days.push({ key, mins: Math.round((act[key] ?? 0) / 60) });
  }
  const active = hasActivity(prog);
  const peak = Math.max(1, ...days.map((d) => d.mins));

  return (
    <>
      <section className="lhero">
        <div className="lh1">
          <span className="pill">{t('free')} · {t('nosign')}</span>
          <h1>{t('h_t')}</h1>
          <p>{t('h_s')}</p>
          <p className="lcta">
            <a className="btn" href={pathForLesson(first.id)}>{pct ? t('cont') : t('start')}</a>
            <a className="btn alt" href="/course/">{t('h_cta2')}</a>
          </p>
        </div>
        <div className="lh2">
          <div className="glass">
            <div className="grow">
              <span className="gtag">{t('prog')}</span>
              {active && <b>{pct}%</b>}
            </div>
            {pct > 0 && <div className="gbar"><span style={{ width: pct + '%' }} /></div>}
            {active && <div className="gspark" aria-hidden="true">
              {days.map((d) => (
                <i
                  key={d.key}
                  className={d.mins ? 'on' : ''}
                  style={{ height: Math.max(6, Math.round((d.mins / peak) * 100)) + '%' }}
                  title={d.mins + ' ' + t('min')}
                />
              ))}
            </div>}
            {active && (
              <div className="gstats">
                <div><b>{done}/{lessons.length}</b><small>{t('lessons')}</small></div>
                {streak > 0 && <div><b>{streak}</b><small>{t('me_streak')}</small></div>}
              </div>
            )}
            <a className="gbtn" href="/me/">{t('nav_me')} ←</a>
          </div>
        </div>
      </section>

      <section className="stats">
        {STAT_KEYS.map((key) => <div key={key}>{t(key)}</div>)}
      </section>
      <p className="cdis">{t('disc')}</p>

      <h2 className="sh">{t('how_h')}</h2>
      <div className="grid3">
        {HOW_STEPS.map((i) => (
          <div className="card" key={i}>
            <span className="num">{i}</span>
            <h3>{t('how' + i + 't')}</h3>
            <p>{t('how' + i + 'd')}</p>
          </div>
        ))}
      </div>

      <h2 className="sh">{t('crs_h')}</h2>
      <a className="ccard" href="/course/">
        <div>
          <b>{tr(C.title, lang)}</b>
          <small>{tr(C.sub, lang)}</small>
          <small>{lessons.length} {t('lessons')} · {C.lessons.length} {lang === 'ar' ? 'في الخطة' : 'planned'}</small>
        </div>
        <span className="btn">{t('lsn_open')}</span>
      </a>
      <p className="exp">{t('crs_more')}</p>

      <section className="band">
        <h2 className="sh">{t('why_h')}</h2>
        <div className="grid2">
          {WHY_CARDS.map((i) => (
            <div className="card" key={i}>
              <h3>{t('w' + i + 't')}</h3>
              <p>{t('w' + i + 'd')}</p>
            </div>
          ))}
        </div>
      </section>

      <h2 className="sh">{t('sk_h')}</h2>
      <ul className="skills">
        <li>{t('sk1')}</li>
        <li>{t('sk2')}</li>
        <li>{t('sk3')}</li>
      </ul>

      <section className="band">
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
        <p className="dlic">
          {lang === 'ar' ? 'الداتا المستخدمة في الدورة: ' : 'Dataset used in the course: '}
          Perfume E-Commerce Dataset 2024 by kanchana1990, Kaggle,{' '}
          <a href="https://opendatacommons.org/licenses/by/1-0/" target="_blank" rel="noopener">ODC-By 1.0</a>
        </p>
      </section>

      <h2 className="sh">{t('faq_h')}</h2>
      <div className="faq">
        {FAQ_ITEMS.map((i) => (
          <details key={i}><summary>{t('q' + i)}</summary><p>{t('a' + i)}</p></details>
        ))}
      </div>

      <Subscribe lang={lang} t={t} />

      <section className="ctaend">
        <Robot size={34} />
        <div>
          <b>{lang === 'ar' ? 'جاهز تبدأ؟' : 'Ready to start?'}</b>
          <small>{lang === 'ar' ? 'أول درس 30 دقيقة، وببلاش.' : 'First lesson is 30 minutes, free.'}</small>
        </div>
        <a className="btn" href={pathForLesson(first.id)}>{t('start')}</a>
      </section>
    </>
  );
}
