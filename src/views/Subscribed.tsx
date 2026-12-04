import { useEffect } from 'react';
import type { TFunc } from '../types';

interface SubscribedProps {
  t: TFunc;
}

/** Landing page Buttondown sends a new subscriber back to after the form post. */
export default function Subscribed({ t }: SubscribedProps) {
  // Buttondown appends the address to the redirect; drop it so it does not sit in the URL or history.
  useEffect(() => {
    if (window.location.search || window.location.hash) {
      window.history.replaceState(null, '', '/subscribed/');
    }
  }, []);

  return (
    <article className="lesson subdone">
      <div className="subdone-i" aria-hidden="true">✉</div>
      <h1>{t('sub_ok_h')}</h1>
      <p>{t('sub_ok_d')}</p>
      <p className="lnext">
        <a className="btn" href="/course/">{t('lsn_open')}</a>
        <a className="btn alt" href="/">{t('nav_home')}</a>
      </p>
    </article>
  );
}
