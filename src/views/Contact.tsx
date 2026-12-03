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
        <a className="btn" target="_blank" rel="noopener" href="https://github.com/khalidsamy">{t('ct_b')}</a>
      </p>
    </article>
  );
}
