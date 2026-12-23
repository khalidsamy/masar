import { useEffect, useState } from 'react';
import { NAV_EVENT, hashToPath, isEnPath, norm, withLang } from '../lib/routes';

const clean = norm;

/**
 * Current app path ('/course', '/lesson/1', ...), kept in sync with
 * back/forward navigation and client-side navigate() calls.
 * On first client load, an old hash URL (#/corrections) is rewritten to its
 * real path so shared links keep working.
 */
export function useRoute(ssrPath = '/'): string {
  const [path, setPath] = useState(() =>
    typeof window === 'undefined' ? ssrPath : clean(window.location.pathname),
  );

  useEffect(() => {
    const fromHash = hashToPath(window.location.hash);
    if (fromHash) {
      // An old hash link opened on an English page stays in English.
      const target = isEnPath(window.location.pathname) ? withLang(fromHash, 'en') : fromHash;
      window.history.replaceState(null, '', target);
      setPath(norm(target));
    }
    const onNav = (): void => setPath(clean(window.location.pathname));
    window.addEventListener('popstate', onNav);
    window.addEventListener(NAV_EVENT, onNav);
    return () => {
      window.removeEventListener('popstate', onNav);
      window.removeEventListener(NAV_EVENT, onNav);
    };
  }, []);

  return path;
}
