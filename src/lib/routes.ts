import { COURSE } from '../data/content';
import type { Lang } from '../types';

export type View =
  | 'home'
  | 'course'
  | 'lesson'
  | 'me'
  | 'plan'
  | 'cert'
  | 'privacy'
  | 'about'
  | 'corrections'
  | 'contact'
  | 'search'
  | 'review'
  | 'terms';

export interface RouteMeta {
  path: string;
  view: View;
  /** Set on lesson routes: the content id (l1, l2, ...). */
  lessonId?: string;
  title: Record<Lang, string>;
  desc: Record<Lang, string>;
  /** Indexed pages go in the sitemap; personal/confirmation pages get noindex. */
  index: boolean;
  /** Language this URL serves. English lives under /en, one page per Arabic page. */
  lang: Lang;
  /** The same page in the other language: the hreflang pair and what the EN switch follows. */
  alt: string;
}

/** A route before it is given a language: the Arabic paths are the source of truth. */
type BaseRoute = Omit<RouteMeta, 'lang' | 'alt'>;

/** Public path for a lesson content id: l1 -> /lesson/1. */
export function pathForLesson(id: string): string {
  return '/lesson/' + id.replace(/^l/, '') + '/';
}

/** Strip trailing slashes so paths compare equal: '/course/' -> '/course'. */
export const norm = (path: string): string => path.replace(/\/+$/, '') || '/';

/** Public URL path: Workers serves folder pages at '/x/', so every non-root path ends in a slash. */
export const canonicalPath = (path: string): string => (norm(path) === '/' ? '/' : norm(path) + '/');

/**
 * English pages are the same routes under /en: /course/ -> /en/course/. They are prerendered
 * with English markup, so a search engine and a student without JavaScript both get English,
 * and every page names the other language with hreflang.
 */
export const EN_ROOT = '/en';

/** True for '/en' and anything under it. */
export function isEnPath(path: string): boolean {
  const clean = norm(path);
  return clean === EN_ROOT || clean.startsWith(EN_ROOT + '/');
}

/** The Arabic path behind a path: '/en/course' -> '/course'. */
export function basePath(path: string): string {
  const clean = norm(path);
  if (!isEnPath(clean)) return clean;
  return clean.slice(EN_ROOT.length) || '/';
}

/** The English URL for a page: '/course/' -> '/en/course/'. */
export function enPath(path: string): string {
  const canon = canonicalPath(basePath(path));
  return canon === '/' ? EN_ROOT + '/' : EN_ROOT + canon;
}

/** The same page in the other language. */
export function altPath(path: string): string {
  return isEnPath(path) ? canonicalPath(basePath(path)) : enPath(path);
}

/** Put a path in one language: the English tree is prefixed, the Arabic one is not. */
export function withLang(path: string, lang: Lang): string {
  return lang === 'en' ? enPath(path) : canonicalPath(basePath(path));
}

/** The language a URL serves. The URL wins over the saved preference. */
export function langForPath(path: string): Lang {
  return isEnPath(path) ? 'en' : 'ar';
}

const STATIC_ROUTES: BaseRoute[] = [
  {
    path: '/',
    view: 'home',
    title: { ar: 'تعلّم Excel وتحليل البيانات بالعربي مجانًا | مسار', en: 'Learn Excel and data analysis in Arabic, free | Masar' },
    desc: {
      ar: 'دروس Excel وتحليل البيانات بالعربي، خطوة بخطوة ومجانًا، على داتا حقيقية من eBay، مع تمارين واختبارات وشهادة إتمام ذاتية من مسار، غير معتمدة من أي جهة.',
      en: 'Excel and data analysis lessons in Arabic, step by step and free, on real eBay data, with exercises, quizzes and a self-issued Masar certificate, not accredited by any body.',
    },
    index: true,
  },
  {
    path: '/course',
    view: 'course',
    title: { ar: 'منهج أساسيات تحليل البيانات بـ Excel | مسار', en: 'Data analysis basics with Excel, the course | Masar' },
    desc: {
      ar: 'منهج أساسيات تحليل البيانات بـ Excel (للويب وعلى Windows) في 6 دروس عملية: تفتح ملف CSV كبير وتفهمه، تنضّف القيم الناقصة، وتستخدم المعادلات الأساسية، وتلخّص الداتا بـ PivotTable، وترسم الرسومات البيانية، وتقفل بمشروع نهائي على داتا حقيقية.',
      en: 'The data analysis basics course on Excel (web and Windows) in 6 practical lessons: open and understand a large CSV, clean missing values, use the core formulas, summarize the data with PivotTables, chart it, and close with a final project report on real data.',
    },
    index: true,
  },
  {
    path: '/about',
    view: 'about',
    title: { ar: 'عن المنصة | مسار', en: 'About the platform | Masar' },
    desc: {
      ar: 'مسار منصة تعليمية مجانية بالعربي لتعليم Excel وتحليل البيانات خطوة بخطوة على مشروع حقيقي، والشرح بيتراجع على توثيق Microsoft الرسمي، من غير تسجيل ولا دفع.',
      en: 'Masar is a free Arabic learning platform for Excel and data analysis, step by step on a real project, checked against official Microsoft documentation, with no sign up and no payment.',
    },
    index: true,
  },
  {
    path: '/privacy',
    view: 'privacy',
    title: { ar: 'سياسة الخصوصية | مسار', en: 'Privacy policy | Masar' },
    desc: {
      ar: 'سياسة خصوصية مسار: التسجيل مش مطلوب والإيميل اختياري، تقدمك ومحادثات المساعد بتتحفظ في متصفحك بس، وسؤالك بيتبعت لخدمة Cloudflare Workers AI عشان يترد عليك.',
      en: 'Masar privacy policy: no sign up required and email is optional, your progress and helper chats stay in your browser only, and your question is sent to Cloudflare Workers AI for a reply.',
    },
    index: true,
  },
  {
    path: '/corrections',
    view: 'corrections',
    title: { ar: 'سجل التصحيحات | مسار', en: 'Corrections log | Masar' },
    desc: {
      ar: 'سجل تصحيحات مسار: كل غلطة اتصلحت في الدروس أو الموقع متسجلة هنا بسببها وتاريخها، ولو لقيت غلطة في أي درس ابعتهالنا على بريد المنصة.',
      en: 'The Masar corrections log: every fix made in the lessons or the site is listed here with its reason and date; if you find a mistake in any lesson, email the platform.',
    },
    index: true,
  },
  {
    path: '/contact',
    view: 'contact',
    title: { ar: 'تواصل معنا | مسار', en: 'Contact us | Masar' },
    desc: {
      ar: 'تواصل مع مسار: عندك اقتراح لدرس أو لقيت غلطة في شرح أو مثال؟ ابعتلنا على masarfordata@gmail.com وهنرد عليك، والملاحظات بتتسجل في صفحة التصحيحات.',
      en: 'Contact Masar: have a lesson idea or found a mistake in an explanation or example? Email masarfordata@gmail.com and we will reply; notes are logged on the corrections page.',
    },
    index: true,
  },
  {
    path: '/me',
    view: 'me',
    title: { ar: 'بروفايلي وتقدمي | مسار', en: 'My profile and progress | Masar' },
    desc: {
      ar: 'بروفايلك على مسار: تقدمك في الدروس، ونقاط الخبرة، وأيام المذاكرة المتتابعة، وشهادتك. كل البيانات دي محفوظة على جهازك بس.',
      en: 'Your Masar profile: lesson progress, XP, study streak and your certificate. All of this data is saved on your device only.',
    },
    index: false,
  },
  {
    path: '/plan',
    view: 'plan',
    title: { ar: 'خطة المذاكرة وخطة النشر | مسار', en: 'Study plan and publishing plan | Masar' },
    desc: {
      ar: 'خطة مذاكرة على ترتيب دروس مسار: إنت تختار أول يوم وكام يوم في الأسبوع، والخطة تحط الدروس على أيامك وتعرض اللي خلصته واللي جاي. وخطة النشر بتوريك الدروس اللي نزلت واللي لسه.',
      en: 'A study plan on the Masar lesson order: you pick the first day and how many days a week, and the plan lays the lessons on your days and shows what is done and what is next. The publishing plan shows what is live and what is still pending.',
    },
    index: false,
  },
  {
    path: '/cert',
    view: 'cert',
    title: { ar: 'شهادة الإتمام | مسار', en: 'Completion certificate | Masar' },
    desc: {
      ar: 'شهادة إتمام ذاتية من مسار بعد ما تخلّص دروس الدورة المتاحة، تطبعها أو تحفظها PDF. الشهادة غير معتمدة من أي جهة.',
      en: 'A self-issued Masar completion certificate once you finish the available lessons, to print or save as a PDF. The certificate is not accredited by any body.',
    },
    index: false,
  },
  {
    path: '/search',
    view: 'search',
    title: { ar: 'ابحث في دروس مسار | مسار', en: 'Search the Masar lessons | Masar' },
    desc: {
      ar: 'ابحث في كل دروس مسار بالعربي والإنجليزي: اكتب اسم الأداة أو الكلمة اللي بتدوّر عليها وروح على الجزء اللي بيتكلم عنها.',
      en: 'Search every Masar lesson in Arabic and English: type the tool or the word you are looking for and jump to the part that covers it.',
    },
    index: false,
  },
  {
    path: '/terms',
    view: 'terms',
    title: { ar: 'دليل المصطلحات | مسار', en: 'Terms | Masar' },
    desc: {
      ar: 'كل أداة في دورة مسار باسمها الإنجليزي وبالاسم العربي اللي بنقوله، مع لينك للجزء اللي عنوانه بيشرح المصطلح، أو لمكان ما بيتجاب فيه، أو للبحث لو مش موجود.',
      en: 'Every tool in the Masar course by its English name and the Arabic name we say, with a link to the lesson part titled after it, to where it comes up, or to search when it appears nowhere.',
    },
    index: true,
  },
  {
    path: '/review',
    view: 'review',
    title: { ar: 'مراجعة سريعة | مسار', en: 'Quick review | Masar' },
    desc: {
      ar: 'عشرة أسئلة من دروس مسار بترتيب مختلف كل مرة، عشان تتأكد إن اللي اتعلمته فضل معاك، وكل غلطة بتوريك الدرس اللي تراجعه.',
      en: 'Ten questions drawn from the Masar lessons in a different order every time, to check what stayed with you, with the lesson to review named under every miss.',
    },
    index: false,
  },
];

/** Hand-written Arabic descriptions per published lesson (120-155 chars each). */
const LESSON_DESC: Record<string, Record<Lang, string>> = {
  l1: {
    ar: 'الدرس الأول من مسار: تفتح ملف CSV كبير في Excel، تعرف كام صف وكام عمود، تحوّله لجدول، تثبّت الصف العلوي، وتعمل Filter وSort من غير ما تغيّر الداتا.',
    en: 'Lesson one on Masar: open a large CSV in Excel, count its rows and columns, turn it into a Table, freeze the top row, and use Filter and Sort without changing the data.',
  },
  l2: {
    ar: 'درس تنضيف البيانات: تلاقي القيم الناقصة والصفوف المكررة وتحوّل الأرقام المتخزّنة كنص لأرقام حقيقية، وتجهّز ملف العطور للتحليل في Excel خطوة بخطوة.',
    en: 'The data cleaning lesson: find missing values and duplicate rows, turn numbers stored as text into real numbers, and get the perfume file ready for analysis in Excel, step by step.',
  },
  l3: {
    ar: 'درس المعادلات الأساسية في Excel: SUM وAVERAGE وCOUNTIFS وVLOOKUP على داتا عطور حقيقية، عشان تطلّع إجابات من الملف بدل العدّ بإيدك.',
    en: 'The core formulas lesson on Excel: SUM, AVERAGE, COUNTIFS and VLOOKUP on real perfume data, so you get answers out of the file instead of counting by hand.',
  },
};

const LESSON_ROUTES: BaseRoute[] = COURSE.lessons
  .filter((lesson) => lesson.ready)
  .map((lesson) => ({
    path: pathForLesson(lesson.id),
    view: 'lesson' as const,
    lessonId: lesson.id,
    title: { ar: `${lesson.title.ar} | مسار`, en: `${lesson.title.en} | Masar` },
    desc: LESSON_DESC[lesson.id] ?? {
      ar: `درس ${lesson.title.ar} من دورة أساسيات تحليل البيانات بـ Excel على مسار، شرح عملي بالعربي خطوة بخطوة مع تمرين واختبار قصير في آخر الدرس.`,
      en: `The ${lesson.title.en} lesson from the data analysis basics with Excel course on Masar, practical step by step with an exercise and a short quiz at the end.`,
    },
    index: true,
  }));

/** The Arabic routes in site order: home, course, the lessons, then the rest. */
const BASE_ROUTES: BaseRoute[] = [
  ...STATIC_ROUTES.slice(0, 2),
  ...LESSON_ROUTES,
  ...STATIC_ROUTES.slice(2),
];

const arabicRoutes: RouteMeta[] = BASE_ROUTES.map((route) => ({
  ...route,
  lang: 'ar' as const,
  alt: enPath(route.path),
}));

const englishRoutes: RouteMeta[] = BASE_ROUTES.map((route) => ({
  ...route,
  path: enPath(route.path),
  lang: 'en' as const,
  alt: canonicalPath(route.path),
}));

/** Every page in both languages: what the prerender step writes and the sitemap lists. */
export const ROUTES: RouteMeta[] = [...arabicRoutes, ...englishRoutes];

/** Look up the route meta for a path, accepting both /lesson/1 and /lesson/l1. */
/** The course name, shared by the structured data on every page. */
const COURSE_NAME = { ar: 'مسار: أساسيات تحليل البيانات بـ Excel', en: 'Masar: data analysis basics with Excel' };

/**
 * schema.org data for one route, or null where it would say nothing true or useful.
 * Only facts the site itself states: the course is free, it is in Arabic with an English
 * version, and these are its lessons. No ratings, no prices, no accreditation.
 */
export function jsonLdFor(meta: RouteMeta, origin: string): Record<string, unknown> | null {
  if (!meta.index) return null;
  const L: Lang = meta.lang === 'en' ? 'en' : 'ar';
  const url = origin + canonicalPath(meta.path);
  const provider = { '@type': 'EducationalOrganization', name: 'Masar', alternateName: 'مسار', url: origin + '/' };
  const course = {
    '@type': 'Course',
    name: COURSE_NAME[L],
    alternateName: L === 'en' ? COURSE_NAME.ar : COURSE_NAME.en,
    description: meta.desc[L],
    url,
    inLanguage: L,
    isAccessibleForFree: true,
    provider,
  };
  if (meta.view === 'lesson' && meta.lessonId) {
    const lesson = COURSE.lessons.find((item) => item.id === meta.lessonId);
    return {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: lesson ? lesson.title[L] : meta.title[L].replace(L === 'en' ? / \| Masar$/ : / \| مسار$/, ''),
      description: meta.desc[L],
      url,
      inLanguage: L,
      isAccessibleForFree: true,
      learningResourceType: 'Lesson',
      educationalLevel: 'Beginner',
      provider,
      isPartOf: {
        '@type': 'Course',
        name: COURSE_NAME[L],
        url: origin + (L === 'en' ? enPath('/course/') : '/course/'),
      },
    };
  }
  const canon = basePath(meta.path);
  if (canon === '/' || canon === '/course') {
    const lessons = COURSE.lessons.filter((lesson) => lesson.ready);
    return {
      '@context': 'https://schema.org',
      ...course,
      hasPart: lessons.map((lesson) => ({
        '@type': 'LearningResource',
        name: lesson.title[L],
        url: origin + (L === 'en' ? enPath(pathForLesson(lesson.id)) : pathForLesson(lesson.id)),
        learningResourceType: 'Lesson',
        isAccessibleForFree: true,
      })),
    };
  }
  return null;
}

export function metaForPath(path: string): RouteMeta | undefined {
  const clean = norm(path.split('?')[0] ?? '/');
  const wantsEn = isEnPath(clean);
  const base = basePath(clean);
  const direct = ROUTES.find((route) => route.lang === 'ar' && norm(route.path) === base);
  const arabic =
    direct ??
    (() => {
      const lessonMatch = base.match(/^\/lesson\/(\w+)$/);
      if (!lessonMatch) return undefined;
      const wanted = lessonMatch[1];
      return ROUTES.find(
        (route) =>
          route.lang === 'ar' &&
          route.view === 'lesson' &&
          (route.lessonId === wanted || route.lessonId === 'l' + wanted),
      );
    })();
  if (!arabic) return undefined;
  if (!wantsEn) return arabic;
  return ROUTES.find((route) => route.lang === 'en' && route.alt === arabic.path) ?? arabic;
}

/**
 * Map an old hash URL to its real path, or null when the hash is not an app route.
 * '#/corrections' -> '/corrections/', '#/l/l1' -> '/lesson/1/', '#/l/l5' (unpublished) -> '/course/'.
 */
export function hashToPath(hash: string): string | null {
  if (!hash) return null;
  if (hash === '#/') return '/';
  const ready = (id: string): boolean => COURSE.lessons.some((l) => l.ready && (l.id === id || l.id === 'l' + id));
  const match = hash.match(/^#\/([\w/-]+)(\?.*)?$/);
  if (!match) return null;
  const seg = match[1] ?? '';
  if (seg.startsWith('l/')) {
    const id = seg.slice(2);
    return ready(id) ? pathForLesson('l' + id.replace(/^l/, '')) : '/course/';
  }
  const known = ['course', 'me', 'plan', 'cert', 'privacy', 'about', 'corrections', 'contact', 'review', 'terms'];
  const first = seg.split('/')[0] ?? '';
  return known.includes(first) ? '/' + first + '/' : null;
}

/** Client-side navigation: push the path and tell the router hook. */
export const NAV_EVENT = 'masar:navigate';

export function navigate(path: string): void {
  if (typeof window === 'undefined') return;
  const [to = '/', hash = ''] = path.split('#');
  if (norm(window.location.pathname) === norm(to)) {
    // Same page, another part of it: nothing has to load, so move straight away and keep the
    // part in the address bar.
    if (hash) {
      document.getElementById(hash)?.scrollIntoView();
      window.history.replaceState(null, '', '#' + hash);
    }
    window.dispatchEvent(new Event(NAV_EVENT));
    return;
  }
  // The part travels in the URL, so a reload or a copied link opens the same place.
  window.history.pushState(null, '', to + (hash ? '#' + hash : ''));
  window.dispatchEvent(new Event(NAV_EVENT));
}
