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
  /** 'teaches': a section heading is named after the term. 'mentions': the term only comes up in a body. */
  kind: 'teaches' | 'mentions';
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
 * One term as a whole-word pattern, in the forms Arabic actually writes it.
 *
 * A heading says "الفلتر", "بالفلتر" or "للجداول المحورية" where the list says "فلتر" or "جداول
 * محورية", so a single joined letter (و ف ب ك) and the article (ال، لل) are allowed in front of the
 * term, and the article in front of each following word. The boundaries are letter boundaries, not
 * \b: Arabic letters are not word characters to JavaScript, so \b would never match them.
 */
function patternFor(word: string): RegExp | null {
  const folded = fold(word).text.trim();
  if (folded.length < 2) return null;
  const body = folded.split(/\s+/).map(escape).join('\\s+(?:ال)?');
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:[وفبك]?(?:ال|لل)?)?${body}(?![\\p{L}\\p{N}])`, 'u');
}

/**
 * The forms a term is matched by. `shortest` raises the bar for the second pass: a body is prose,
 * so a two-letter word is everywhere and "if" would put the IF function in every lesson.
 */
function patternsFor(entry: Entry, shortest = 2): RegExp[] {
  return [...entry.en, ...entry.ar]
    .filter((word) => fold(word).text.trim().length >= shortest)
    .map(patternFor)
    .filter((pattern): pattern is RegExp => pattern !== null);
}

/** A mention needs a form long enough to be the tool's own name, not a word prose uses anyway. */
const MENTION_MIN = 4;

/**
 * Where a term comes up in the lessons, and how honestly.
 *
 * Two passes over the search index the site already builds, in lesson order. A section whose
 * heading is named after the term is the part that teaches it. Failing that, a section whose body
 * uses the term gets 'mentions': the row says the term comes up there, never that the part teaches
 * it. A term in no lesson at all gets null, and the row sends the student to search instead.
 *
 * The list of terms is static, so the page reads without JavaScript; only the lesson names are
 * fetched.
 */
/**
 * Headings that close a lesson. They summarise or point at the next one, so they teach nothing
 * themselves and a term must never be sent there.
 */
/**
 * A heading reduced to the spelling the tests below are written in: no harakat, tatweel or bidi
 * marks, alef and hamza folded, ta marbuta as ha, curly apostrophes straight. A heading is edited
 * by hand, so the tests must not depend on which of those spellings the writer picked.
 */
const plain = (heading: string): string =>
  heading
    .normalize('NFC')
    .replace(/[\u064B-\u065F\u0670\u0640\u061C\u200E\u200F]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u2019\u2018]/g, "'")
    .trim();

const CLOSING = /^(?:الخلاصه|اللي جاي|quick recap|quick summary|summary|recap|what'?s next|what is next|next)(?=\s|$|[؟?.,:])/i;

/** A heading that asks what the term is: that part defines it, which is the best landing of all. */
const DEFINES = /^(?:يعني ايه|ايه هو|ايه هي|what is|what'?s|what are)(?=\s|$|[؟?.,:])/i;

/** A heading that closes a lesson: it summarises or points onward, so it teaches nothing itself. */
const closing = (heading: string): boolean => CLOSING.test(plain(heading));

function findWhere(docs: IndexDoc[], lang: Lang, entry: Entry): Where | null {
  const patterns = patternsFor(entry);
  const mentionPatterns = patternsFor(entry, MENTION_MIN);
  if (!patterns.length) return null;
  const hits = (list: RegExp[], text: string): boolean => {
    if (!text) return false;
    const folded = fold(text).text;
    return list.some((pattern) => pattern.test(folded));
  };
  const ordered = docs.filter((doc) => doc.lang === lang).sort((a, b) => a.n - b.n);
  const teaching = (doc: IndexDoc): IndexSection | undefined =>
    doc.s.find((section) => Boolean(section.h) && !closing(section.h) && hits(patterns, section.h));

  /**
   * The heading asks what the term is, with the term as the thing asked about: "what is a pivot
   * table" defines the pivot table, not the table, and "what is dirty data" is not the definition
   * of data. So the term has to start the heading once the opener and any article are gone.
   */
  const asks = (heading: string): boolean => {
    const text = plain(heading);
    const opener = DEFINES.exec(text);
    if (!opener) return false;
    const rest = fold(text.slice(opener[0].length).trim().replace(/^(?:an?|the)\s+|^ال/, '')).text;
    return patterns.some((pattern) => pattern.exec(rest)?.index === 0);
  };

  // A part that asks what the term is defines it, so it comes first wherever it sits.
  for (const doc of ordered) {
    const section = doc.s.find((s) => Boolean(s.h) && !closing(s.h) && asks(s.h));
    if (section) return { lesson: doc.l, lessonTitle: doc.t, part: section.a ?? '', kind: 'teaches' };
  }
  // A lesson whose own title carries the term is the lesson about it, so it wins over a step that
  // merely happens to use the word; inside it, the step whose heading names the term if there is one.
  for (const doc of ordered) {
    if (!hits(patterns, doc.t)) continue;
    const section = teaching(doc);
    return { lesson: doc.l, lessonTitle: doc.t, part: section?.a ?? '', kind: 'teaches' };
  }
  // Otherwise the earliest step whose heading is named after the term.
  for (const doc of ordered) {
    const section = teaching(doc);
    if (section) return { lesson: doc.l, lessonTitle: doc.t, part: section.a ?? '', kind: 'teaches' };
  }
  // Otherwise the earliest place it comes up in a lesson's text, never in a closing block.
  for (const doc of ordered) {
    for (const section of doc.s) {
      if (section.h && closing(section.h)) continue;
      if (!hits(mentionPatterns, section.x)) continue;
      return { lesson: doc.l, lessonTitle: doc.t, part: section.a ?? '', kind: 'mentions' };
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
        if (!data?.docs?.some((doc) => doc.lang === lang)) {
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

  /** What the row says under the term: which part teaches it, where it comes up, or neither. */
  const caption = (found: Where | null | undefined): string => {
    if (status === 'idle') return '';
    if (status === 'failed') return bi('مش عارفين نحمّل روابط الدروس، استخدم البحث', 'we could not load the lesson links, use search');
    if (!found) return bi('مش لاقيينله درس بيشرحه', 'we found no lesson for it');
    const lesson = found.lesson.replace('l', '');
    return found.kind === 'teaches'
      ? bi(`الدرس ${lesson}: ${found.lessonTitle}`, `Lesson ${lesson}: ${found.lessonTitle}`)
      : bi(`اتذكر في الدرس ${lesson}`, `mentioned in lesson ${lesson}`);
  };

  return (
    <>
      <section className="chead">
        <h1>{bi('دليل المصطلحات', 'Terms')}</h1>
        <p>
          {bi(
            'كل أداة في الدورة باسمها اللي بتشوفه في Excel وبالاسم اللي بنقوله بالعربي. لو فيه جزء عنوانه بيشرح المصطلح، اللينك بيوديك عليه. لو المصطلح بيتجاب في الدرس من غير جزء مخصص، بنقولك كده ونوديك لمكانه. ولو مش موجود خالص، بيوديك للبحث.',
            'Every tool in the course by the name you see in Excel and the name we say in Arabic. Where a lesson part is titled after the term, the link goes straight to it. Where the term only comes up inside a lesson, the row says so and opens that spot. Where it appears nowhere, it opens search.',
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
                <small className="termwhere" id={noteId}>{caption(found)}</small>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
