import { Suspense, useEffect, useRef, useState } from 'react';
import { C, loadProg } from './lib/store';
import { tt } from './lib/i18n';
import { NAV_EVENT, altPath, basePath, isEnPath, langForPath, metaForPath, navigate, withLang } from './lib/routes';
import { useRoute } from './hooks/useRoute';
import TopBar from './components/TopBar';
import { viewFor } from './views/loaders';

// One chunk per page: a visitor downloads the page they are on, not the whole site. These are
// looked up on every render rather than once at import time, because the page a visitor landed
// on is handed over between the module loading and the first render.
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
  // The URL decides the language: /en/... is the English page, everything else is Arabic.
  const lang: Lang = langForPath(path);
  const base = basePath(path);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = readStored('m_theme', '');
    return saved === 'dark' || saved === 'light' ? saved : systemTheme();
  });
  const [prog, setProg] = useState<Progress>(loadProg);
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const firstPage = useRef(true);
  const [announcement, setAnnouncement] = useState('');
  const t = (key: string): string => tt(key, lang);

  // A visitor who picked English last time lands on the English page. Once per page load, and
  // only at the root, so a shared Arabic link is never rewritten under someone's feet.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (readStored('m_lang', 'ar') !== 'en') return;
    if (basePath(window.location.pathname) !== '/') return;
    if (isEnPath(window.location.pathname)) return;
    window.history.replaceState(null, '', altPath('/') + window.location.search + window.location.hash);
    window.dispatchEvent(new Event(NAV_EVENT));
  }, []);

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

  // An English page keeps every internal link inside the English tree, including the ones React
  // mounts later (a lesson body arriving on its own, a panel that opens after a click), so a
  // copied or middle-clicked link stays English. A new node is localized as it is added.
  useEffect(() => {
    if (typeof document === 'undefined' || lang !== 'en') return;
    const changed: Array<[HTMLAnchorElement, string]> = [];
    const localize = (root: ParentNode): void => {
      root.querySelectorAll<HTMLAnchorElement>('a[href^="/"]:not([hreflang])').forEach((anchor) => {
        const href = anchor.getAttribute('href') ?? '';
        if (isEnPath(href)) return;
        if (/^\/(assets|brand|fonts|media|data)\//.test(href)) return;
        changed.push([anchor, href]);
        anchor.setAttribute('href', withLang(href, 'en'));
      });
    };
    localize(document);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) localize(node);
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      // Only put back a link that still holds what this pass wrote: React may have given the
      // same element a new href in the meantime, and that one must not be overwritten.
      for (const [anchor, href] of changed) {
        if (anchor.getAttribute('href') === withLang(href, 'en')) anchor.setAttribute('href', href);
      }
    };
  }, [lang]);

  useEffect(() => {
    // A link that names a part of the page (#part-3) is not a fresh page: the target moves itself
    // there once its content is in the page, and scrolling to the top here would undo it.
    if (!window.location.hash) window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [path]);

  // A client-side navigation is invisible to a screen reader unless something moves and says
  // where it moved to: the new page's title is announced and the focus lands at the top of it.
  // The first page load is left alone, because the browser has already put the reader there.
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    const meta = metaForPath(path);
    setAnnouncement(meta ? meta.title[lang] : lang === 'ar' ? 'الصفحة مش موجودة' : 'Page not found');
    // The scroll effect above has already put the page at its top; focusing without preventScroll
    // would scroll the new page down to wherever main starts and undo that.
    mainRef.current?.focus({ preventScroll: true });
  }, [path, lang]);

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
      if (/^\/(data|brand|fonts|media|assets)\//.test(href)) return;
      // The language switch names the twin page outright. Follow it as written and remember
      // the choice, instead of putting the current language back on top of it.
      const switchLang = anchor.getAttribute('hreflang');
      if (switchLang) {
        event.preventDefault();
        try {
          localStorage.setItem('m_lang', switchLang);
        } catch {
          /* storage blocked: the page still switches for this visit */
        }
        navigate(href);
        return;
      }
      event.preventDefault();
      const clean = href.split('?')[0] ?? '';
      const [to, hash] = clean.split('#');
      navigate(withLang(to || '/', lang) + (hash ? '#' + hash : ''));
      if (hash) {
        // A page that renders its content with the route is moved here. A lesson body is its own
        // chunk and mounts after this, so it moves itself once its own text is in the page
        // (Lesson.tsx), and this attempt simply finds nothing yet.
        window.setTimeout(() => document.getElementById(hash)?.scrollIntoView(), 0);
      }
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

  const Helper = viewFor('helper');
  const Lesson = viewFor('lesson');
  const Profile = viewFor('profile');
  const Plan = viewFor('plan');
  const Home = viewFor('home');
  const Course = viewFor('course');
  const Cert = viewFor('cert');
  const Privacy = viewFor('privacy');
  const About = viewFor('about');
  const Corrections = viewFor('corrections');
  const Contact = viewFor('contact');
  const Search = viewFor('search');
  const Review = viewFor('review');
  const Terms = viewFor('terms');
  const NotFound = viewFor('notFound');

  const match = base.match(/^\/lesson\/(\w+)/);
  const lesson = match
    ? C.lessons.find((item) => (item.id === match[1] || item.id === 'l' + match[1]) && item.ready)
    : undefined;
  const known = metaForPath(path);

  return (
    <>
      {/* The first thing a keyboard reaches, before the header and its links. */}
      <a className="skip" href="#app">
        {lang === 'ar' ? 'تخطَّ إلى المحتوى' : 'Skip to content'}
      </a>
      <TopBar
        lang={lang}
        t={t}
        path={base}
        inCourse={Boolean(lesson)}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        altHref={altPath(path)}
        theme={theme}
        onToggleTheme={() => {
          const next: Theme = theme === 'light' ? 'dark' : 'light';
          setTheme(next);
          store('m_theme', next);
        }}
      />
      <p className="sr" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
      <main id="app" ref={mainRef} tabIndex={-1}>
        <Suspense fallback={null}>
        {lesson ? <Lesson key={lesson.id} lesson={lesson} lang={lang} prog={prog} setProg={setProg} />
          : !known ? <NotFound lang={lang} t={t} path={base} />
          : base === '/course' ? <Course lang={lang} t={t} prog={prog} />
          : base === '/me' ? <Profile lang={lang} t={t} prog={prog} setProg={setProg} />
          : base === '/plan' ? <Plan lang={lang} t={t} prog={prog} />
          : base === '/cert' ? <Cert lang={lang} t={t} prog={prog} setProg={setProg} />
          : base === '/privacy' ? <Privacy lang={lang} t={t} />
          : base === '/about' ? <About lang={lang} t={t} />
          : base === '/corrections' ? <Corrections lang={lang} t={t} />
          : base === '/contact' ? <Contact t={t} />
          : base === '/search' ? <Search lang={lang} t={t} />
          : base === '/review' ? <Review lang={lang} prog={prog} />
          : base === '/terms' ? <Terms lang={lang} />
          : <Home lang={lang} t={t} prog={prog} />}
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Helper lesson={lesson} lang={lang} />
      </Suspense>
      <footer id="foot">
        <div>{t('copyr')}</div>
        <div className="fl">
          <a href="/about/">{lang === 'ar' ? 'عن مسار' : 'About'}</a> · <a href="/corrections/">{lang === 'ar' ? 'التصحيحات' : 'Corrections'}</a> ·{' '}
          <a href="/terms/">{lang === 'ar' ? 'المصطلحات' : 'Glossary'}</a> ·{' '}
          <a href="/contact/">{t('nav_contact')}</a> ·{' '}
          <a href="/privacy/">{t('nav_priv')}</a> ·{' '}
          <a className="yt" href="https://www.youtube.com/@MasarforData" target="_blank" rel="noopener">{t('nav_yt')}</a>
        </div>
      </footer>
    </>
  );
}
