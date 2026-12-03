import type { Lang, TFunc } from '../types';

interface SubscribeProps {
  lang: Lang;
  t: TFunc;
}

/**
 * Plain form post to Buttondown's embed endpoint. No storage, no key in the
 * bundle: Buttondown handles the double opt-in confirmation and unsubscribe.
 */
export default function Subscribe({ t }: SubscribeProps) {
  return (
    <section className="subbox" id="subscribe">
      <h2>{t('sub_h')}</h2>
      <p>{t('sub_d')}</p>
      <form
        className="subform"
        action="https://buttondown.com/api/emails/embed-subscribe/masarlearn"
        method="post"
      >
        <label className="sr" htmlFor="sub-email">{t('sub_ph')}</label>
        <input
          id="sub-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder={t('sub_ph')}
          dir="ltr"
        />
        <button className="btn" type="submit">{t('sub_b')}</button>
      </form>
      <p className="subfine">{t('sub_f')}</p>
    </section>
  );
}
