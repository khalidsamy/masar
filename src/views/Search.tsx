import { useEffect, useMemo, useRef, useState } from 'react';
import type { Lang, TFunc } from '../types';
import { pathForLesson, withLang } from '../lib/routes';
import { SYNONYM_GROUPS } from '../data/searchSynonyms';

/**
 * Search over the lesson text.
 *
 * The index is built at build time from the prerendered lessons (tools/build-search.mjs) and is
 * fetched only here, so no lesson page pays for it. Everything runs in the browser: there is no
 * search service, nothing is sent anywhere, and the query never leaves the device.
 *
 * Arabic is matched the way a student types it: the alef forms are folded to one, ى to ي, ة to ه,
 * Arabic-Indic digits to Latin ones, punctuation is dropped, and diacritics are ignored. A search
 * for "معادلات" finds "المعادلات" and a search for "pivot" finds the Pivot lesson in both
 * languages.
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
  /** How many query words matched the lesson's own words rather than a synonym of them. */
  direct: number;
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
  'ﻻ': 'لا',
  'ﻷ': 'لا',
  'ﻹ': 'لا',
  'ﻵ': 'لا',
  // Egyptian writing of the English names: بيڤوت, ڤيديو.
  'ڤ': 'ف',
};

/** Arabic-Indic and Persian digits, so a student typing ٥ finds 5. */
const DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

/** Fold one string for matching, and remember where each folded character came from. */
function fold(text: string): { text: string; map: number[] } {
  let out = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i] ?? '';
    // Harakat, tatweel, the superscript alef, and the Quranic marks.
    if (/[\u064B-\u0655\u0670\u0640\u06D6-\u06ED]/.test(char)) continue;
    const folded = DIGITS[char] ?? FOLD[char] ?? char.toLowerCase();
    for (const piece of folded) {
      out += piece;
      map.push(i);
    }
  }
  return { text: out, map };
}

/**
 * Every word in a synonym line is another way of typing the others. Built once, folded the same
 * way the query is, so a student's spelling meets the lesson's.
 */
const SYNONYMS: Map<string, string[]> = (() => {
  const map = new Map<string, Set<string>>();
  for (const group of SYNONYM_GROUPS) {
    const folded = group.map((word) => fold(word).text).filter((word) => word.length > 0);
    for (const word of folded) {
      const set = map.get(word) ?? new Set<string>();
      for (const other of folded) if (other !== word) set.add(other);
      map.set(word, set);
    }
  }
  return new Map(Array.from(map, ([word, set]) => [word, Array.from(set)]));
})();

/** Query tokens: folded, punctuation removed, one character allowed. */
function tokensOf(query: string): string[] {
  return fold(query)
    .text.split(/\s+/)
    .map((token) => token.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((token) => token.length > 0);
}

const T = {
  ar: {
    title: 'ابحث في الدروس',
    placeholder: 'اكتب كلمة: Pivot، معادلات، تنضيف…',
    hint: 'البحث بيشتغل في كل دروس مسار بالعربي والإنجليزي. اضغط / في الصفحة دي عشان ترجع تكتب.',
    empty: 'لسه مفيش نتائج. جرّب كلمة أقصر أو كلمة تانية زي اسم الأداة.',
    idle: 'اكتب كلمة وهتلاقي الدرس والجزء اللي بيتكلم عنها.',
    loading: 'بنجهّز الفهرس…',
    failed: 'البحث مش متاح من غير اتصال. الدروس نفسها شغالة عادي.',
    lesson: 'الدرس',
    clear: 'امسح',
    more: 'في نتايج تانية، جرّب كلمة أدق.',
  },
  en: {
    title: 'Search the lessons',
    placeholder: 'Type a word: pivot, formulas, cleaning…',
    hint: 'Search covers every Masar lesson in Arabic and English. Press / on this page to get back to the field.',
    empty: 'No results yet. Try a shorter word, or another name for the tool.',
    idle: 'Type a word and you get the lesson and the part that talks about it.',
    loading: 'Loading the index…',
    failed: 'Search needs a connection. The lessons themselves still work.',
    lesson: 'Lesson',
    clear: 'Clear',
    more: 'There are more results, try a narrower word.',
  },
};

/** Arabic counts do not take the number the way English does. */
function countLabel(count: number, lang: Lang): string {
  if (lang === 'en') return count === 1 ? '1 result' : `${count} results`;
  if (count === 1) return 'نتيجة واحدة';
  if (count === 2) return 'نتيجتين';
  if (count >= 3 && count <= 10) return `${count} نتايج`;
  return `${count} نتيجة`;
}

/** The readable window around the first place a token was found, in the text as written. */
function snippetFor(section: Section, tokens: string[]): string {
  const source = section.x || section.h;
  // Folded and sliced from the same string, or the offsets do not line up.
  const folded = fold(source);
  let at = -1;
  for (const token of tokens) {
    const found = folded.text.indexOf(token);
    if (found !== -1 && (at === -1 || found < at)) at = found;
  }
  if (at === -1) return source.slice(0, 180);
  const originalAt = folded.map[at] ?? 0;
  const start = Math.max(0, originalAt - 60);
  const end = Math.min(source.length, originalAt + 150);
  return (start > 0 ? '…' : '') + source.slice(start, end) + (end < source.length ? '…' : '');
}

/** One result per lesson: the best section in it. A lesson is what a student wants to open. */
function search(index: Index, query: string, lang: Lang, limit = 20): { hits: Hit[]; total: number } {
  const tokens = tokensOf(query);
  if (tokens.length === 0) return { hits: [], total: 0 };

  const best = new Map<string, Hit>();
  for (const doc of index.docs) {
    const title = fold(doc.t).text;
    doc.s.forEach((section, position) => {
      const heading = fold(section.h).text;
      const body = fold(section.x).text;
      let score = 0;
      let direct = 0;
      for (const token of tokens) {
        const alternatives = [token, ...(SYNONYMS.get(token) ?? [])];
        let matched = false;
        let countedDirect = false;
        for (const word of alternatives) {
          const inTitle = title.includes(word);
          const inHeading = heading.includes(word);
          const inBody = body.includes(word);
          if (!inTitle && !inHeading && !inBody) continue;
          matched = true;
          if (word === token) {
            countedDirect = true;
            score += (inTitle ? 6 : 0) + (inHeading ? 3 : 0) + (inBody ? 1 : 0);
          } else {
            // A synonym finds the lesson, but it never counts like the word that is written there.
            score += (inTitle ? 2 : 0) + (inHeading ? 1 : 0) + (inBody ? 0.5 : 0);
          }
        }
        if (!matched) return;
        if (countedDirect) direct += 1;
      }
      const key = `${doc.l}-${doc.lang}`;
      const previous = best.get(key);
      if (previous && previous.score >= score) return;
      best.set(key, {
        id: `${key}-${position}`,
        lesson: doc.t,
        number: doc.n,
        lang: doc.lang,
        heading: section.h,
        snippet: snippetFor(section, tokens),
        // A hit in the other language opens the lesson in that language: the words the student
        // is looking at are in the page the link names.
        href: withLang(pathForLesson(doc.l), doc.lang),
        score,
        direct,
      });
    });
  }

  // The page's own language first, then the best match, then the lesson order.
  const all = Array.from(best.values()).sort(
    (a, b) =>
      (a.lang === lang ? 0 : 1) - (b.lang === lang ? 0 : 1) ||
      // A lesson that uses the student's own word comes before one that only has a synonym.
      b.direct - a.direct ||
      b.score - a.score ||
      a.number - b.number,
  );
  return { hits: all.slice(0, limit), total: all.length };
}

interface SearchProps {
  lang: Lang;
  t: TFunc;
}

export default function Search({ lang }: SearchProps) {
  const c = lang === 'ar' ? T.ar : T.en;
  const [index, setIndex] = useState<Index | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const touched = useRef(false);

  // The query is read from the address bar once, on mount, so a shared search opens filled in.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fromUrl = new URLSearchParams(window.location.search).get('q');
    if (fromUrl) {
      touched.current = true;
      setQuery(fromUrl);
    }
  }, []);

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
    if (typeof window === 'undefined' || !touched.current) return;
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.toString());
  }, [query]);

  // "/" jumps to the field while this page is open. A modified key (Ctrl+/, Cmd+/) is a browser
  // shortcut and is left alone.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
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

  const result = useMemo(
    () => (index && query.trim() ? search(index, query, lang) : { hits: [], total: 0 }),
    [index, query, lang],
  );

  const clear = (): void => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <section className="searchv">
      <h1>{c.title}</h1>
      <div className="sbox">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => {
            touched.current = true;
            setQuery(event.target.value);
          }}
          placeholder={c.placeholder}
          aria-label={c.title}
          autoComplete="off"
          dir="auto"
        />
        {query && (
          <button type="button" className="chip" onClick={clear}>
            {c.clear}
          </button>
        )}
      </div>
      <p className="shint">{c.hint}</p>

      <p className="sstatus" role="status" aria-live="polite">
        {state === 'loading'
          ? c.loading
          : state === 'failed'
            ? c.failed
            : query.trim()
              ? countLabel(result.total, lang)
              : ''}
      </p>

      {state === 'ready' && !query.trim() && <p className="sempty">{c.idle}</p>}
      {state === 'ready' && query.trim() && result.hits.length === 0 && <p className="sempty">{c.empty}</p>}
      {state === 'ready' && result.total > result.hits.length && <p className="sempty">{c.more}</p>}

      <ol className="slist">
        {result.hits.map((hit) => (
          <li key={hit.id}>
            <a className="srow" href={hit.href}>
              <span className="smeta">
                {c.lesson} {hit.number} · {hit.lesson}
              </span>
              {hit.heading && (
                <b className="shead" lang={hit.lang} dir={hit.lang === 'ar' ? 'rtl' : 'ltr'}>
                  {hit.heading}
                </b>
              )}
              <span className="ssnip" lang={hit.lang} dir={hit.lang === 'ar' ? 'rtl' : 'ltr'}>
                {hit.snippet}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
