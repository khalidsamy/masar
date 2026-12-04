import { useEffect, useState } from 'react';
import { C, loadProg } from './lib/store';
import { tt } from './lib/i18n';
import { useHash } from './hooks/useHash';
import TopBar from './components/TopBar';
import Helper from './components/Helper';
import Lesson from './components/Lesson';
import Profile from './components/Profile';
import Home from './views/Home';
import Course from './views/Course';
import Cert from './views/Cert';
import Privacy from './views/Privacy';
import About from './views/About';
import Corrections from './views/Corrections';
import Contact from './views/Contact';
import Subscribed from './views/Subscribed';
import type { Lang, Progress, Theme } from './types';

const readStored = (key: string, fallback: string): string => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};

const store = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the choice lasts this visit */
  }
};

const systemTheme = (): Theme =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

export default function App() {
  const hash = useHash();
  const [lang, setLang] = useState<Lang>(() => (readStored('m_lang', 'ar') === 'en' ? 'en' : 'ar'));
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = readStored('m_theme', '');
    return saved === 'dark' || saved === 'light' ? saved : systemTheme();
  });
  const [prog, setProg] = useState<Progress>(loadProg);
  const [menuOpen, setMenuOpen] = useState(false);
  const t = (key: string): string => tt(key, lang);

  useEffect(() => {
    try {
      localStorage.setItem('m_lang', lang);
    } catch {
      /* storage blocked: language still works for this visit */
    }
  }, [lang]);

  // Follow the device only while the visitor has not picked a theme themselves.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent): void => {
      const saved = readStored('m_theme', '');
      if (saved !== 'dark' && saved !== 'light') setTheme(event.matches ? 'dark' : 'light');
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.dataset.theme = theme;
    document.title = t('name') + ' | Excel & Data Analysis';
  }, [lang, theme]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [hash]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const match = hash.match(/^#\/l\/(\w+)/);
  const lesson = match ? C.lessons.find((item) => item.id === match[1] && item.ready) : undefined;

  return (
    <>
      <TopBar
        lang={lang}
        t={t}
        hash={hash}
        inCourse={Boolean(lesson)}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        onToggleLang={() => setLang(lang === 'ar' ? 'en' : 'ar')}
        theme={theme}
        onToggleTheme={() => {
          const next: Theme = theme === 'light' ? 'dark' : 'light';
          setTheme(next);
          store('m_theme', next);
        }}
      />
      <main id="app">
        {lesson ? <Lesson lesson={lesson} lang={lang} prog={prog} setProg={setProg} />
          : hash === '#/course' ? <Course lang={lang} t={t} prog={prog} />
          : hash === '#/me' ? <Profile lang={lang} t={t} prog={prog} setProg={setProg} />
          : hash === '#/cert' ? <Cert lang={lang} t={t} prog={prog} setProg={setProg} />
          : hash === '#/privacy' ? <Privacy lang={lang} t={t} />
          : hash === '#/about' ? <About lang={lang} t={t} />
          : hash === '#/corrections' ? <Corrections lang={lang} t={t} />
          : hash === '#/contact' ? <Contact t={t} />
          : hash.split('?')[0] === '#/subscribed' ? <Subscribed t={t} />
          : <Home lang={lang} t={t} prog={prog} />}
      </main>
      <Helper lesson={lesson} lang={lang} />
      <footer id="foot">
        <div>{t('copyr')}</div>
        <div className="fl">
          <a href="#/about">{lang === 'ar' ? 'عن مسار' : 'About'}</a> · <a href="#/corrections">{lang === 'ar' ? 'التصحيحات' : 'Corrections'}</a> ·{' '}
          <a href="#/contact">{t('nav_contact')}</a> ·{' '}
          <a href="#/privacy">{t('nav_priv')}</a> ·{' '}
          <a className="yt" href="https://www.youtube.com/@MasarforData" target="_blank" rel="noopener">{t('nav_yt')}</a>
        </div>
      </footer>
    </>
  );
}
