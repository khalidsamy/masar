import type { Block } from '../types';
import { fold, queryTerms } from './text';
import { SYNONYM_GROUPS } from '../data/searchSynonyms';

/**
 * The lesson body, cut where its headings cut it.
 *
 * The helper answers in the chat window, but the answer a student can act on is usually already
 * written on the page under a heading. This turns the body into those parts, so the helper can say
 * which part of this lesson covers the question and send the student to it, and so a question the
 * AI cannot answer right now still gets the lesson's own words instead of a dead end.
 */
export interface Section {
  /** The heading exactly as the page renders it, so the page can find it again. */
  title: string;
  /** Everything under that heading, one line per paragraph or list item, ready to show. */
  lines: string[];
  /** The same lines without the platform labels, because a label is not lesson content. */
  plain: string[];
}

/** The block kinds a lesson body is written in. A nested block names its kind first. */
const KINDS = new Set(['alt', 'brief', 'check', 'data', 'h', 'note', 'ol', 'p', 'recap', 'steptext', 'trap', 'ul']);

/**
 * A step that differs between the browser and the desktop app is written twice, once per platform.
 * The page shows one of them at a time, so the text here carries which one it is: a student reading
 * a quoted step must never be handed the other platform's clicks as if they were theirs.
 */
const PLATFORM_LABEL = {
  ar: { web: 'على Excel للويب: ', desktop: 'على Excel لـ Windows: ' },
  en: { web: 'In Excel for the web: ', desktop: 'In Excel on Windows: ' },
};

/**
 * Every string inside a block value, in reading order. A nested block such as ["p", "text"] inside
 * an alt block is a block, not two words: its kind is the page's markup and must never reach the
 * student as text.
 */
function stringsOf(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    const text = value.trim();
    if (text) out.push(text);
  } else if (Array.isArray(value)) {
    const [first] = value;
    if (value.length === 2 && typeof first === 'string' && KINDS.has(first)) {
      stringsOf(value[1], out);
      return out;
    }
    for (const item of value) stringsOf(item, out);
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) stringsOf(item, out);
  }
  return out;
}

/** The two platform variants of a step: the line a student reads, and the same line for matching. */
function altLines(value: unknown, lang: 'ar' | 'en'): { shown: string[]; plain: string[] } {
  const alt = (value ?? {}) as { web?: Block[]; desktop?: Block[] };
  const label = PLATFORM_LABEL[lang];
  const shown: string[] = [];
  const plain: string[] = [];
  for (const platform of ['web', 'desktop'] as const) {
    for (const line of stringsOf(alt[platform])) {
      shown.push(label[platform] + line);
      plain.push(line);
    }
  }
  return { shown, plain };
}

/** Cut the body into sections at its headings. Text before the first heading is dropped. */
export function sectionsOf(blocks: Block[] | undefined, lang: 'ar' | 'en'): Section[] {
  const sections: Section[] = [];
  for (const block of blocks ?? []) {
    const [kind, value] = block;
    if (kind === 'h') {
      const title = stringsOf(value).join(' ').trim();
      if (title) sections.push({ title, lines: [], plain: [] });
      continue;
    }
    const target = sections[sections.length - 1];
    if (!target) continue;
    if (kind === 'alt') {
      const alt = altLines(value, lang);
      target.lines.push(...alt.shown);
      target.plain.push(...alt.plain);
      continue;
    }
    const lines = stringsOf(value);
    target.lines.push(...lines);
    target.plain.push(...lines);
  }
  return sections;
}

export interface SectionHit {
  /** Where the section sits in the body, in the same order the page renders it. */
  index: number;
  title: string;
  lines: string[];
  /** The first line that matched, so the quote can start there instead of at the top. */
  at: number;
  score: number;
}

/**
 * Every word in a synonym line is another way of typing the others: a student says أفلتر and the
 * lesson's heading says Filter. Built once, folded the same way a query is.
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

/** The other words a student may use for this one, folded, including through its own variants. */
function synonymsOf(term: string): string[] {
  const out = new Set<string>();
  for (const form of variants(term)) {
    for (const other of SYNONYMS.get(form) ?? []) {
      // A two-word synonym is compared against one word at a time, so it can never match here.
      if (!other.includes(' ')) out.add(other);
    }
  }
  return Array.from(out);
}

/**
 * A word and the forms a student may have written it in. Arabic glues its articles and its
 * conjunctions to the word (و, ال), and a verb like أثبّت shares its letters with ثبت, so a word is
 * compared by its variants rather than by its exact spelling. Whole words only: صف must not match
 * وصف or صفحة, and row must not match arrow.
 */
const SUFFIXES = ['ها', 'هم', 'نا', 'ات', 'ين', 'ون', 'ك', 'ه', 'ي', 's'];

function variants(word: string): string[] {
  const out = new Set<string>([word]);
  const stems: string[] = [word];
  // A prefix: و and ف join a word, and لل, بال, كال, فال, ال are the article with a letter before it.
  const trimPrefix = (w: string): string | null => {
    if (w.length > 4 && /^(لل|بال|كال|فال)/.test(w)) return w.slice(3);
    if (w.length > 3 && w.startsWith('ال')) return w.slice(2);
    if (w.length > 3 && /^[وف]/.test(w)) return w.slice(1);
    if (w.length > 4 && /^[لبك]/.test(w)) return w.slice(1);
    if (w.length > 3 && w.startsWith('ا')) return w.slice(1);
    return null;
  };
  for (const stem of [...stems]) {
    const trimmed = trimPrefix(stem);
    if (trimmed && trimmed.length > 2) {
      stems.push(trimmed);
      out.add(trimmed);
    }
  }
  // A suffix: a plural or a pronoun the student attaches to the word.
  for (const stem of [...stems]) {
    for (const suffix of SUFFIXES) {
      if (stem.length - suffix.length < 3 || !stem.endsWith(suffix)) continue;
      const trimmed = stem.slice(0, stem.length - suffix.length);
      out.add(trimmed);
      const prefixless = trimPrefix(trimmed);
      if (prefixless && prefixless.length > 2) out.add(prefixless);
    }
  }
  return Array.from(out);
}

/** Every form of every word in a piece of text, so a match is a word and not a fragment of one. */
function words(text: string): Set<string> {
  const set = new Set<string>();
  for (const word of fold(text).text.split(/[^\p{L}\p{N}]+/u)) {
    if (!word) continue;
    for (const form of variants(word)) set.add(form);
  }
  return set;
}

function hits(set: Set<string>, term: string): boolean {
  return variants(term).some((form) => set.has(form));
}

/**
 * The part of this lesson that best covers what the student asked, or null when nothing in the
 * lesson is close enough to be worth pointing at. The heading answering the question always wins;
 * failing that, at least two of the question's words must appear in the text; one passing mention
 * is never enough. A section with no text of its own is never offered, because pointing at it would
 * promise an answer the page does not have.
 */
export function bestSection(sections: Section[], query: string): SectionHit | null {
  const terms = queryTerms(query);
  if (!terms.length) return null;
  let best: SectionHit | null = null;
  for (let index = 0; index < sections.length; index += 1) {
    const section = sections[index]!;
    if (!section.lines.length) continue;
    const titleWords = words(section.title);
    const lineWords = section.plain.map(words);
    // One score per word of the question, wherever in the section it is: a word repeated in three
    // paragraphs is still one answer to one word.
    // A heading that answers the question beats any amount of passing mentions (a heading is at
    // least 3, body words together are at most 2), and one word that happens to appear in a
    // paragraph is not an answer at all (1 is below the threshold).
    let score = 0;
    let bodyHits = 0;
    for (let position = 0; position < terms.length; position += 1) {
      const term = terms[position]!;
      const others = synonymsOf(term);
      if (hits(titleWords, term) || others.some((other) => hits(titleWords, other))) {
        // The word a question opens with is usually the thing being asked about, so it weighs
        // more than a word that comes later in the same sentence.
        score += Math.max(3, 5 - position);
        continue;
      }
      const inBody = lineWords.some((set) => hits(set, term));
      const inBodyBySynonym = lineWords.some((set) => others.some((other) => hits(set, other)));
      if (inBody || inBodyBySynonym) bodyHits += 1;
    }
    score += Math.min(2, bodyHits);
    const at = lineWords.findIndex((set) => terms.some((term) => hits(set, term)
      || synonymsOf(term).some((other) => hits(set, other))));
    if (score >= 2 && (!best || score > best.score)) {
      best = { index, title: section.title, lines: section.lines, at: Math.max(0, at), score };
    }
  }
  return best;
}

/**
 * The lesson's own words about the question, short enough to read in the chat window. The quote
 * starts at the line that matched, and every line is whole: a line cut in the middle teaches the
 * wrong thing.
 */
export function excerpt(section: { lines: string[] }, at = 0, max = 420): string {
  const ordered = section.lines.slice(Math.min(at, Math.max(0, section.lines.length - 1)));
  let out = '';
  for (const line of ordered) {
    const next = out ? out + '\n\n' + line : line;
    if (next.length > max && out) break;
    out = next;
  }
  return out;
}
