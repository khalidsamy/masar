import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lang, TFunc } from '../types';
import { pathForLesson, withLang } from '../lib/routes';

/**
 * Search over the lesson text.
 *
 * The index is built at build time from the prerendered lessons (tools/build-search.mjs) and is
 * fetched only here, so no lesson page pays for it. Everything runs in the browser: there is no
 * search service, nothing is sent anywhere, and the query never leaves the device.
 *
 * Arabic is matched the way a student types it: the alef forms are folded to one, ى to ي, ة to ه,
 * and diacritics are ignored. A search for "معادلات" finds "المعادلات" and a search for "pivot"
 * finds the Pivot lesson in both languages.
 */

interface Section {
  h: string;
  x: string;
}
interface Doc {
  l: string;
  n: number;
  lang: Lang;
  t: string;
  s: Section[];
}
interface Index {
  v: number;
  docs: Doc[];
}

interface Hit {
  id: string;
  lesson: string;
  number: number;
  lang: Lang;
  heading: string;
  snippet: string;
  href: string;
  score: number;
}

const FOLD: Record<string, string> = {
  'أ': 'ا',
  'إ': 'ا',
  'آ': 'ا',
  'ٱ': 'ا',
  'ى': 'ي',
  'ة': 'ه',
  'ؤ': 'و',
  'ئ': 'ي',
};

/** Fold one string for matching, and remember where each folded character came from. */
function fold(text: string): { text: string; map: number[] } {
  let out = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i] ?? '';
    if (/[\u064B-\u0652\u0670\u0640]/.test(char)) continue;
    const folded = FOLD[char] ?? char.toLowerCase();
    for (const piece of folded) {
      out += piece;
      map.push(i);
    }
  }
  return { text: out, map };
}

const T = {
  ar: {
    title: 'ابحث في الدروس',
    placeholder: 'اكتب كلمة: Pivot، معادلات، تنضيف…',
    hint: 'البحث بيشتغل في كل دروس مسار بالعربي والإنجليزي. اضغط / من أي صفحة ترجع هنا.',
    empty: 'لسه مفيش نتائج. جرّب كلمة أقصر أو كلمة تانية زي اسم الأداة.',
    idle: 'اكتب كلمة وهتلاقي الدرس والجزء اللي بيتكلم عنها.',
    results: (n: number) => (n === 1 ? 'نتيجة واحدة' : `${n} نتيجة`),
    loading: 'بنجهّب الفهرس…',
    failed: 'البحث مش متاح من غير اتصال. الدروس نفسها شغالة عادي.',
    lesson: 'الدرس',
    clear: 'امسح',
    shortcut: 'بحث',
  },
  en: {
    title: 'Search the lessons',
    placeholder: 'Type a word: pivot, formulas, cleaning…',
    hint: 'Search covers every Masar lesson in Arabic and English. Press / anywhere to come back here.',
    empty: 'No results yet. Try a shorter word, or another name for the tool.',
    idle: 'Type a word and you get the lesson and the part that talks about it.',
    results: (n: number) => (n === 1 ? '1 result' : `${n} results`),
    loading: 'Loading the index…',
    failed: 'Search needs a connection. The lessons themselves still work.',
    lesson: 'Lesson',
    clear: 'Clear',
    shortcut: 'Search',
  },
};

/** The readable window around the first place a token was found. */
function snippetFor(section: Section, tokens: string[]): string {
  const folded = fold(`${section.h} ${section.x}`);
  let at = -1;
  for (const token of tokens) {
    const found = folded.text.indexOf(token);
    if (found !== -1 && (at === -1 || found < at)) at = found;
  }
  const source = section.x || section.h;
  if (at === -1) return source.slice(0, 180);
  const originalAt = folded.map[at] ?? 0;
  const start = Math.max(0, originalAt - 60);
  const end = Math.min(source.length, originalAt + 150);
  return (start > 0 ? '…' : '') + source.slice(start, end) + (end < source.length ? '…' : '');
}

function search(index: Index, query: string, lang: Lang): Hit[] {
  const tokens = fold(query)
    .text.split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1);
  if (tokens.length === 0) return [];

  const hits: Hit[] = [];
  for (const doc of index.docs) {
    const title = fold(doc.t).text;
    for (const section of doc.s) {
      const heading = fold(section.h).text;
      const body = fold(section.x).text;
      let score = 0;
      let matchedAll = true;
      for (const token of tokens) {
        const inTitle = title.includes(token);
        const inHeading = heading.includes(token);
        const inBody = body.includes(token);
        if (!inTitle && !inHeading && !inBody) {
          matchedAll = false;
          break;
        }
        score += (inTitle ? 6 : 0) + (inHeading ? 3 : 0) + (inBody ? 1 : 0);
      }
      if (!matchedAll) continue;
      const snippet = snippetFor(section, tokens);
      hits.push({
        id: `${doc.l}-${section.h || 'intro'}`,
        lesson: doc.t,
        number: doc.n,
        lang: doc.lang,
        heading: section.h,
        snippet,
        href: withLang(pathForLesson(doc.l), lang),
        score,
      });
    }
  }
  // The page's own language first, then the best match, then the lesson order.
  return hits
    .sort((a, b) => (a.lang === lang ? 0 : 1) - (b.lang === lang ? 0 : 1) || b.score - a.score || a.number - b.number)
    .slice(0, 20);
}

interface SearchProps {
  lang: Lang;
  t: TFunc;
}

export default function Search({ lang }: SearchProps) {
  const c = lang === 'ar' ? T.ar : T.en;
  const [index, setIndex] = useState<Index | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [query, setQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') ?? '';
  });
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/search-index.json')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('no index'))))
      .then((data: Index) => {
        if (!alive) return;
        setIndex(data);
        setState('ready');
      })
      .catch(() => {
        if (alive) setState('failed');
      });
    return () => {
      alive = false;
    };
  }, []);

  // The query lives in the address bar, so a search can be shared and the back button works.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.toString());
  }, [query]);

  // "/" jumps to the search field from anywhere, the way every searchable site does it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      const typing = target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable);
      if (event.key === '/' && !typing) {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === 'Escape' && document.activeElement === inputRef.current) {
        setQuery('');
        inputRef.current?.blur();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const hits = useMemo(() => (index && query.trim() ? search(index, query, lang) : []), [index, query, lang]);

  return (
    <section className="searchv">
      <h1>{c.title}</h1>
      <div className="sbox">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={c.placeholder}
          aria-label={c.title}
          autoComplete="off"
          dir="auto"
        />
        {query && (
          <button type="button" className="chip" onClick={() => setQuery('')}>
            {c.clear}
          </button>
        )}
      </div>
      <p className="shint">{c.hint}</p>

      <p className="sstatus" role="status" aria-live="polite">
        {state === 'loading' ? c.loading : state === 'failed' ? c.failed : query.trim() ? c.results(hits.length) : ''}
      </p>

      {state === 'ready' && !query.trim() && <p className="sempty">{c.idle}</p>}
      {state === 'ready' && query.trim() && hits.length === 0 && <p className="sempty">{c.empty}</p>}

      <ol className="slist">
        {hits.map((hit) => (
          <li key={`${hit.id}-${hit.lang}`}>
            <a className="srow" href={hit.href}>
              <span className="smeta">
                {c.lesson} {hit.number} · {hit.lesson}
              </span>
              {hit.heading && <b className="shead">{hit.heading}</b>}
              <span className="ssnip" dir="auto">
                {hit.snippet}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
