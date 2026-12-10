import { useEffect, useState } from 'react';
import { C, loadProg } from './lib/store';
import { tt } from './lib/i18n';
import { metaForPath, navigate } from './lib/routes';
import { countVisit } from './lib/count';
import { useRoute } from './hooks/useRoute';
import TopBar from './components/TopBar';
import Helper from './components/Helper';
import Lesson from './components/Lesson';
import Profile from './components/Profile';
import Plan from './views/Plan';
import Home from './views/Home';
import Course from './views/Course';
import Cert from './views/Cert';
import Privacy from './views/Privacy';
import About from './views/About';
import Corrections from './views/Corrections';
import Contact from './views/Contact';
import Subscribed from './views/Subscribed';
import NotFound from './views/NotFound';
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
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';

interface AppProps {
  /** Server render only: the path being prerendered. */
  ssrPath?: string;
}

export default function App({ ssrPath }: AppProps) {
  const path = useRoute(ssrPath ?? '/');
  const [lang, setLang] = useState<Lang>(() => (readStored('m_lang', 'ar') === 'en' ? 'en' : 'ar'));
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = readStored('m_theme', '');
    return saved === 'dark' || saved === 'light' ? saved : systemTheme();
  });
  const [prog, setProg] = useState<Progress>(loadProg);
  const [menuOpen, setMenuOpen] = useState(false);
  const t = (key: string): string => tt(key, lang);

  // One anonymous beacon per device-day. No ids, no cookies: see lib/count.ts.
  useEffect(() => {
    countVisit();
  }, []);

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
    const meta = metaForPath(path);
    document.title = meta ? meta.title[lang] : lang === 'ar' ? 'الصفحة مش موجودة | مسار' : 'Page not found | Masar';
  }, [lang, theme, path]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [path]);

  // Client-side navigation for internal links: real paths stay shareable,
  // and the app does not do a full page load on every tap.
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as Element | null;
      const anchor = target?.closest?.('a[href^="/"]');
      if (!anchor || anchor.getAttribute('target') || anchor.hasAttribute('download')) return;
      const href = anchor.getAttribute('href') ?? '';
      if (href.startsWith('/data/') || href.startsWith('/brand/') || href.startsWith('/fonts/')) return;
      event.preventDefault();
      navigate(href.split('#')[0]?.split('?')[0] || '/');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const match = path.match(/^\/lesson\/(\w+)/);
  const lesson = match
    ? C.lessons.find((item) => (item.id === match[1] || item.id === 'l' + match[1]) && item.ready)
    : undefined;
  const known = metaForPath(path);

  return (
    <>
      <TopBar
        lang={lang}
        t={t}
        path={path}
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
          : !known ? <NotFound lang={lang} t={t} path={path} />
          : path === '/course' ? <Course lang={lang} t={t} prog={prog} />
          : path === '/me' ? <Profile lang={lang} t={t} prog={prog} setProg={setProg} />
          : path === '/plan' ? <Plan lang={lang} t={t} prog={prog} />
          : path === '/cert' ? <Cert lang={lang} t={t} prog={prog} setProg={setProg} />
          : path === '/privacy' ? <Privacy lang={lang} t={t} />
          : path === '/about' ? <About lang={lang} t={t} />
          : path === '/corrections' ? <Corrections lang={lang} t={t} />
          : path === '/contact' ? <Contact t={t} />
          : path === '/subscribed' ? <Subscribed t={t} />
          : <Home lang={lang} t={t} prog={prog} />}
      </main>
      <Helper lesson={lesson} lang={lang} />
      <footer id="foot">
        <div>{t('copyr')}</div>
        <div className="fl">
          <a href="/about/">{lang === 'ar' ? 'عن مسار' : 'About'}</a> · <a href="/corrections/">{lang === 'ar' ? 'التصحيحات' : 'Corrections'}</a> ·{' '}
          <a href="/contact/">{t('nav_contact')}</a> ·{' '}
          <a href="/privacy/">{t('nav_priv')}</a> ·{' '}
          <a className="yt" href="https://www.youtube.com/@MasarforData" target="_blank" rel="noopener">{t('nav_yt')}</a>
        </div>
      </footer>
    </>
  );
}
