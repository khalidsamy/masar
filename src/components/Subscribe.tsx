import type { Lang, TFunc } from '../types';

interface SubscribeProps {
  lang: Lang;
  t: TFunc;
}

/**
 * Where new lessons are announced. There is no newsletter: nothing sends one, so the page must not
 * ask for an email address it would never use. A student who wants to know what is new has two
 * places that really do carry it, and both are linked here.
 */
export default function Subscribe({ t }: SubscribeProps) {
  return (
    <section className="subbox" id="new">
      <h2>{t('sub_h')}</h2>
      <p>{t('sub_d')}</p>
      <p className="sublinks">
        <a className="btn alt" href="/course/">{t('sub_c')}</a>
        <a className="btn alt" href="https://www.youtube.com/@MasarforData" target="_blank" rel="noopener">{t('sub_y')}</a>
      </p>
    </section>
  );
}
