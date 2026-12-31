import { useEffect, useState } from 'react';
import { SYNONYM_GROUPS } from '../data/searchSynonyms';
import { pathForLesson, withLang } from '../lib/routes';
import { fold } from '../lib/text';
import type { Lang } from '../types';

interface Entry {
  /** The English names the lessons use. */
  en: string[];
  /** The Arabic names students hear and say. */
  ar: string[];
}

interface Where {
  lesson: string;
  lessonTitle: string;
  part: string;
}

const ARABIC = /[\u0600-\u06FF]/;

/** The term pairs the search already knows, as a list a student can read. */
const ENTRIES: Entry[] = SYNONYM_GROUPS.map((group) => ({
  en: group.filter((word) => !ARABIC.test(word)),
  ar: group.filter((word) => ARABIC.test(word)),
})).filter((entry) => entry.en.length > 0 && entry.ar.length > 0);

interface IndexSection { h: string; a?: string; x: string }
interface IndexDoc { l: string; n: number; lang: Lang; t: string; s: IndexSection[] }

const escape = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A whole word, allowing the Arabic article in front of it, so "الفلتر" still counts as "فلتر".
 *
 * Only the heading is searched: a section that merely mentions a tool on its way to something
 * else ("we will cover pivot tables later") is not the part that teaches it, and a row that sent
 * a student there would be the page claiming something the lesson does not do.
 */
function patternsFor(entry: Entry): RegExp[] {
  return [...entry.en, ...entry.ar]
    .map((word) => fold(word).text.trim())
    .filter((word) => word.length > 1)
    .map((word) => new RegExp(`(?<![\\p{L}\\p{N}])(?:[وفب]?ال)?${escape(word)}(?![\\p{L}\\p{N}])`, 'u'));
}

/**
 * Where the lessons actually teach each term.
 *
 * The list of terms is static, so the page reads without JavaScript. Which lesson teaches a term
 * is read from the search index the site already builds, so this page can never claim a lesson
 * says something it does not: the row either names the part whose heading teaches the term, or
 * says there is no such part and sends the student to search.
 */
function findWhere(docs: IndexDoc[], lang: Lang, entry: Entry): Where | null {
  const patterns = patternsFor(entry);
  if (!patterns.length) return null;
  const ordered = docs.filter((doc) => doc.lang === lang).sort((a, b) => a.n - b.n);
  for (const doc of ordered) {
    for (const section of doc.s) {
      if (!section.h) continue;
      const heading = fold(section.h).text;
      if (!patterns.some((pattern) => pattern.test(heading))) continue;
      return { lesson: doc.l, lessonTitle: doc.t, part: section.a ?? '' };
    }
  }
  return null;
}

type Status = 'idle' | 'ready' | 'failed';

export default function Terms({ lang }: { lang: Lang }) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const [where, setWhere] = useState<Record<number, Where | null> | null>(null);
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    let live = true;
    setWhere(null);
    setStatus('idle');
    fetch('/search-index.json')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { docs?: IndexDoc[] } | null) => {
        if (!live) return;
        if (!data?.docs) {
          setStatus('failed');
          return;
        }
        const next: Record<number, Where | null> = {};
        ENTRIES.forEach((entry, index) => {
          next[index] = findWhere(data.docs!, lang, entry);
        });
        setWhere(next);
        setStatus('ready');
      })
      .catch(() => {
        /* the list still reads: the terms are on the page, only the lesson names are missing */
        if (live) setStatus('failed');
      });
    return () => {
      live = false;
    };
  }, [lang]);

  return (
    <>
      <section className="chead">
        <h1>{bi('دليل المصطلحات', 'Terms')}</h1>
        <p>
          {bi(
            'كل أداة في الدورة باسمها اللي بتشوفه في Excel وبالاسم اللي بنقوله بالعربي. لو لقينا الجزء اللي عنوانه بيشرح المصطلح، اللينك بيوديك عليه؛ ولو ملقيناهوش، بيوديك للبحث.',
            'Every tool in the course by the name you see in Excel and the name we say in Arabic. Where a lesson part is titled after the term, the link goes straight to it; where we find no such part, it opens search.',
          )}
        </p>
      </section>

      <section className="lsec" id="terms">
        <ul className="terms" role="list">
          {ENTRIES.map((entry, index) => {
            const found = where ? where[index] : undefined;
            const target = found
              ? withLang(pathForLesson(found.lesson), lang) + (found.part ? '#' + found.part : '')
              : withLang('/search/', lang) + '?q=' + encodeURIComponent(entry.en[0] ?? '');
            const noteId = 'termnote-' + index;
            return (
              <li key={entry.en[0] ?? index} className="termrow">
                <a className="termgo" href={target} aria-describedby={noteId}>
                  <span className="termen" lang="en" dir="ltr">{entry.en.slice(0, 2).join(' / ')}</span>
                  <span className="termar" lang="ar" dir="rtl">{entry.ar.slice(0, 3).join(' / ')}</span>
                </a>
                <small className="termwhere" id={noteId}>
                  {status === 'idle'
                    ? ''
                    : status === 'failed'
                      ? bi('مش عارفين نحمّل روابط الدروس، استخدم البحث', 'we could not load the lesson links, use search')
                      : found === null
                        ? bi('مش لاقيينلها جزء في الدروس المتاحة', 'no part for it in the available lessons')
                        : bi(`الدرس ${found!.lesson.replace('l', '')}: ${found!.lessonTitle}`, `Lesson ${found!.lesson.replace('l', '')}: ${found!.lessonTitle}`)}
                </small>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
