#!/usr/bin/env node
/**
 * Build the search index from the prerendered lesson pages.
 *
 * The index is built from the HTML the site already ships, not from the lesson modules, so it
 * can never disagree with what a student reads: one entry per section (an h2 and the text under
 * it), in both languages, with the Arabic written the way a student types it (no diacritics,
 * alef and ya and ta-marbuta folded to their common forms).
 *
 * The output is one file, /search-index.json, fetched only by the search page, so a lesson page
 * never pays for it.
 *
 * Usage: node tools/build-search.mjs   (after prerender)
 */
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(root, 'dist');

/* eslint-disable no-unused-vars */
/** Fold a letter to the form people type: أ إ آ → ا, ى → ي, ة → ه, and drop diacritics. */
const FOLD = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي', 'ﻻ': 'لا',
};

function foldChar(char) {
  if (/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/.test(char)) return '';
  return FOLD[char] ?? char.toLowerCase();
}

/** Folded text plus, for each folded character, where it came from in the original. */
function fold(text) {
  let out = '';
  const map = [];
  for (let i = 0; i < text.length; i += 1) {
    const folded = foldChar(text[i]);
    if (!folded) continue;
    for (const char of folded) {
      out += char;
      map.push(i);
    }
  }
  return { text: out, map };
}

const strip = (html) =>
  html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Every section of one lesson page: the h2 heading, the id that heading carries on the page, and
 * the text under it. The id is what lets a result open the lesson at the part that matched instead
 * of at the top of a long page.
 */
function sectionsOf(html) {
  const main = html.match(/<main[^>]*id="app"[^>]*>([\s\S]*)<\/main>/)?.[1];
  if (!main) return [];
  const sections = [];
  const parts = main.split(/<h2\b([^>]*)>/);
  const intro = strip(parts[0] ?? '');
  // The top of a lesson page is the back link, the title and the player chrome, not teaching
  // text: it would only ever match "lesson" and push a real section down the list.
  const chrome = /^(←\s*(كل الدروس|All lessons))/.test(intro);
  if (!chrome && intro.length > 40) sections.push({ h: '', x: intro });
  for (let i = 1; i < parts.length; i += 2) {
    const anchor = /id="([^"]+)"/.exec(parts[i] ?? '')?.[1] ?? '';
    const content = parts[i + 1] ?? '';
    const heading = strip(content.split('</h2>')[0] ?? '');
    const body = strip(content.split('</h2>').slice(1).join(' '));
    if (!body && !heading) continue;
    // The whole section is searchable; only the snippet shown to the student is capped.
    sections.push({ h: heading.slice(0, 160), a: anchor, x: body });
  }
  return sections;
}

const docs = [];
const lessons = (await readdir(DIST)).includes('lesson') ? await readdir(path.join(DIST, 'lesson')) : [];
for (const dir of lessons.sort((a, b) => Number(a) - Number(b))) {
  if (!/^\d+$/.test(dir)) continue;
  for (const [lang, prefix] of [['ar', ''], ['en', '/en']]) {
    const file = path.join(DIST, prefix, 'lesson', dir, 'index.html');
    let html;
    try {
      html = await readFile(file, 'utf8');
    } catch {
      // A live lesson with no prerendered page is a broken build, not something to skip.
      if (prefix === '') throw new Error(`search index: no prerendered page at ${file}`);
      continue;
    }
    const title = strip(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
    const sections = sectionsOf(html);
    if (sections.length === 0) throw new Error(`search index: no sections found in ${file}`);
    // The text is stored as written; the search folds it in the browser.
    docs.push({ l: `l${dir}`, n: Number(dir), lang, t: title, s: sections });
  }
}

const index = { v: 1, docs };
const json = JSON.stringify(index);
await writeFile(path.join(DIST, 'search-index.json'), json);
console.log(`search index: ${docs.length} lessons, ${docs.reduce((sum, doc) => sum + doc.s.length, 0)} sections, ${Math.round(json.length / 1024)} KB`);
