import type { Lang, TFunc } from '../types';
import { C } from '../lib/store';

interface NotFoundProps {
  lang: Lang;
  t: TFunc;
  path: string;
}

/** Shown for any path the site does not have. A lesson that is built but not out yet says so. */
export default function NotFound({ lang, t, path }: NotFoundProps) {
  const ar = lang === 'ar';
  const match = path.match(/^\/lesson\/(\w+)/);
  const id = match?.[1] ?? '';
  const planned = id
    ? C.lessons.find((lesson) => (lesson.id === id || lesson.id === 'l' + id) && !lesson.ready)
    : undefined;

  if (planned) {
    return (
      <section className="chead">
        <h1>{ar ? 'الدرس ده لسه جاي' : 'This lesson is still coming'}</h1>
        <p>
          {ar
            ? `درس «${planned.title.ar}» لسه ما نزلش. بينزل مع فيديو شرحه في نفس اليوم، والدروس المتاحة مستنياك.`
            : `The "${planned.title.en}" lesson is not out yet. It publishes together with its walkthrough video, and the lessons that are available are waiting for you.`}
        </p>
        <a className="btn" href="/course/">{t('back')}</a>
      </section>
    );
  }

  return (
    <section className="chead">
      <h1>{ar ? 'الصفحة مش موجودة' : 'Page not found'}</h1>
      <p>
        {ar
          ? 'اللينك اللي فتحته مش موجود في مسار. يمكن الرابط قديم أو فيه غلطة في الكتابة.'
          : 'The link you opened is not on Masar. It may be an old link, or a typo.'}
      </p>
      <a className="btn" href="/">{ar ? 'الرئيسية' : 'Home'}</a>{' '}
      <a className="btn alt" href="/course/">{t('back')}</a>
    </section>
  );
}
