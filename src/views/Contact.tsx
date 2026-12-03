import type { TFunc } from '../types';

interface ContactProps {
  t: TFunc;
}

export default function Contact({ t }: ContactProps) {
  return (
    <article className="lesson">
      <h1>{t('ct_h')}</h1>
      <p>{t('ct_d')}</p>
      <p className="note">
        {t('ct_b')}: <span dir="ltr">hello@masar.example</span> (placeholder)
      </p>
    </article>
  );
}
