import type { Lang, TFunc, Theme } from '../types';

interface TopBarProps {
  lang: Lang;
  t: TFunc;
  path: string;
  inCourse: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  /** The same page in the other language: a real link, so it is crawlable and works without JS. */
  altHref: string;
  onToggleTheme: () => void;
  theme: Theme;
}

const caret = (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function TopBar({ lang, t, path, inCourse, menuOpen, onToggleMenu, altHref, onToggleTheme, theme }: TopBarProps) {
  const current = path === '/plan' ? t('nav_plan') : path === '/me' ? t('nav_me') : inCourse ? t('nav_course') : t('nav_home');

  return (
    <header className="top">
      <a className="brand" href="/" aria-label={lang === 'ar' ? 'مسار: الصفحة الرئيسية' : 'Masar: home'}>
        <span className="mark" aria-hidden="true">
          <img className="mk mk-l" src="/brand/mark-light.svg" alt="" width={34} height={34} />
          <img className="mk mk-d" src="/brand/mark-dark.svg" alt="" width={34} height={34} />
        </span>
        <span>{t('name')}</span>
      </a>
      <nav className="hn">
        <span className="mnav">
          <a href="/" className={path === '/' ? 'on' : ''}>{t('nav_home')}</a>
          <a href="/course/" className={path === '/course' || inCourse ? 'on' : ''}>{t('nav_course')}</a>
          <a href="/me/" className={path === '/me' ? 'on' : ''}>{t('nav_me')}</a>
          <a href="/plan/" className={path === '/plan' ? 'on' : ''}>{t('nav_plan')}</a>
        </span>
        <button
          className={'menuBtn' + (menuOpen ? ' on' : '')}
          aria-expanded={menuOpen}
          aria-controls="mcurtain"
          onClick={onToggleMenu}
        >
          <span>{current}</span>
          {caret}
        </button>
        <a className="chip schip" href="/search/" aria-label={lang === 'ar' ? 'ابحث في الدروس' : 'Search the lessons'}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </a>
        <a
          className="chip"
          href={altHref}
          hrefLang={lang === 'ar' ? 'en' : 'ar'}
          lang={lang === 'ar' ? 'en' : 'ar'}
          aria-label={lang === 'ar' ? 'EN: switch to the English site' : 'عربي: التبديل إلى النسخة العربية'}
        >{lang === 'ar' ? 'EN' : 'عربي'}</a>
        <button
          className="chip"
          aria-label={lang === 'ar' ? 'تبديل الوضع الليلي' : 'Toggle dark mode'}
          aria-pressed={theme === 'dark'}
          onClick={onToggleTheme}
        >◐</button>
      </nav>
      <div id="mcurtain" className={'curtain' + (menuOpen ? ' open' : '')} hidden={!menuOpen}>
        <a href="/" className={path === '/' ? 'on' : ''}>{t('nav_home')}</a>
        <a href="/course/" className={path === '/course' || inCourse ? 'on' : ''}>{t('nav_course')}</a>
        <a href="/me/" className={path === '/me' ? 'on' : ''}>{t('nav_me')}</a>
        <a href="/plan/" className={path === '/plan' ? 'on' : ''}>{t('nav_plan')}</a>
        <a href="/search/" className={path === '/search' ? 'on' : ''}>{lang === 'ar' ? 'ابحث في الدروس' : 'Search the lessons'}</a>
      </div>
    </header>
  );
}
