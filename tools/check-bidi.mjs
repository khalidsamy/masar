#!/usr/bin/env node
/**
 * Guards the right-to-left wrapping rules for lesson text.
 *
 * A formula or comparison operator that sits inside an Arabic sentence is
 * wrapped in a left-to-right isolate (U+2066 ... U+2069) in the source, so the
 * formula keeps its order and < and > are not mirrored. This check fails the
 * build when a new string breaks one of those rules:
 *
 *   1. Every U+2066 in an Arabic string has a matching U+2069, with no nesting.
 *   2. No bare =, < or > is left in an Arabic string, except an operator with a
 *      Latin letter or a digit on both sides, which is a menu path such as
 *      "File > Open" and already reads correctly.
 *   3. A string with no Arabic in it carries no isolate characters at all, so
 *      English formulas stay clean when copied.
 *
 * Usage: node tools/check-bidi.mjs
 */
import { readFileSync } from 'node:fs';

const FILES = ['src/data/content.ts', 'src/data/practice.ts', 'src/data/drills.ts'];
const LRI = '\u2066';
const PDI = '\u2069';
const ARABIC = /[\u0600-\u06FF]/;
const LATIN_OR_DIGIT = /[A-Za-z0-9]/;

/** Read the string literals out of a TypeScript file, skipping comments. */
function literals(source) {
  const out = [];
  let i = 0;
  let line = 1;
  while (i < source.length) {
    const c = source[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      const quote = c;
      const startLine = line;
      let value = '';
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\\') {
          const next = source[i + 1];
          if (next === 'u') {
            const hex = source.slice(i + 2, i + 6);
            if (/^[0-9a-fA-F]{4}$/.test(hex)) {
              value += String.fromCharCode(parseInt(hex, 16));
              i += 6;
              continue;
            }
          }
          if (next === 'n') { value += '\n'; i += 2; continue; }
          if (next === 't') { value += '\t'; i += 2; continue; }
          value += next;
          i += 2;
          continue;
        }
        if (source[i] === '\n') line++;
        value += source[i];
        i++;
      }
      i++;
      out.push({ value, line: startLine });
      continue;
    }
    i++;
  }
  return out;
}

const problems = [];

function check(file, { value, line }) {
  const hasArabic = ARABIC.test(value);
  const opens = value.split(LRI).length - 1;
  const closes = value.split(PDI).length - 1;
  const where = `${file}:${line}`;

  if (!hasArabic) {
    if (opens || closes) problems.push(`${where} isolate characters in a string with no Arabic: ${value.slice(0, 90)}`);
    return;
  }

  if (opens !== closes) {
    problems.push(`${where} ${opens} isolate opener(s) against ${closes} closer(s): ${value.slice(0, 90)}`);
  }

  let depth = 0;
  let nested = false;
  for (const ch of value) {
    if (ch === LRI) { depth++; if (depth > 1) nested = true; }
    else if (ch === PDI) depth = Math.max(0, depth - 1);
  }
  if (nested) problems.push(`${where} nested isolates: ${value.slice(0, 90)}`);

  const bare = value.replace(/\u2066[^\u2069]*\u2069/g, ' ');
  for (let i = 0; i < bare.length; i++) {
    const ch = bare[i];
    if (ch !== '=' && ch !== '<' && ch !== '>') continue;
    const before = bare.slice(0, i).replace(/\s+$/, '').slice(-1);
    const after = bare.slice(i + 1).replace(/^\s+/, '').slice(0, 1);
    if (LATIN_OR_DIGIT.test(before) && LATIN_OR_DIGIT.test(after)) continue;
    problems.push(`${where} bare "${ch}" in Arabic text: ${value.slice(0, 90)}`);
    break;
  }
}

for (const file of FILES) {
  const source = readFileSync(file, 'utf8');
  for (const literal of literals(source)) check(file, literal);
}

if (problems.length > 0) {
  console.error('Bidi wrap check failed:');
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}

console.log('Bidi wrap check passed.');
