import type { TFunc } from '../types';

interface ContactProps {
  t: TFunc;
}

export default function Contact({ t }: ContactProps) {
  return (
    <article className="lesson">
      <h1>{t('ct_h')}</h1>
      <p>{t('ct_d')}</p>
      <p>
        <a className="btn" href="mailto:masarfordata@gmail.com" dir="ltr">masarfordata@gmail.com</a>
      </p>
      <p>
        <a className="btn alt" href="https://www.youtube.com/@MasarforData" target="_blank" rel="noopener">{t('nav_yt')}</a>
      </p>
    </article>
  );
}
