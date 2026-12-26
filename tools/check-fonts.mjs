#!/usr/bin/env node
/**
 * Font check: every character the pages write has to be one the self-hosted fonts actually carry.
 *
 * The fonts in public/fonts are cut down to the ranges in tools/font-coverage.json by
 * tools/subset-fonts.py, so they are a fraction of their original size. That only holds while the
 * content stays inside those ranges: a lesson that starts using a character the subset dropped
 * would show it in a fallback system font, in the middle of a page set in IBM Plex, and nothing
 * else in the build would notice.
 *
 * Fails the build on a character found in a prerendered page that the fonts cannot draw. A
 * character found only in a bundle is reported as a warning, because the strings a page shows are
 * already in the prerendered HTML of one language or the other.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const COVERAGE = 'tools/font-coverage.json';
const DIST = 'dist';

const coverage = JSON.parse(await readFile(COVERAGE, 'utf8'));
const covered = new Set(coverage.codepoints);
/** Characters the fonts could draw before they were cut down. None of these may appear on a page. */
const lost = new Set(coverage.lost ?? []);

/** Characters the design already takes from the system font, never from these files. */
const SYSTEM = new Set([
  0x2713, 0x2715, 0x2717, // check, cross, ballot cross
  0x2190, 0x2192, 0x25b6, 0x25d0, // arrows and the two marks used as decoration
  0x2066, 0x2069, 0x200b, 0xfe0f, // invisible directional and width controls
]);

/**
 * What this check is about: a character the fonts used to draw and no longer can, whatever its
 * script, plus any Arabic or Latin character a new range would have to cover.
 */
function inScript(code) {
  if (lost.has(code)) return true;
  return (code >= 0x0600 && code <= 0x06ff) || (code >= 0x0020 && code <= 0x024f) || (code >= 0xfb50 && code <= 0xfeff);
}

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await htmlFiles(path));
    else if (entry.name.endsWith('.html')) out.push(path);
  }
  return out;
}

const failures = [];
const warnings = new Map();

for (const file of await htmlFiles(DIST)) {
  const text = await readFile(file, 'utf8');
  const seen = new Set();
  for (const char of text) {
    const code = char.codePointAt(0);
    if (seen.has(code) || !inScript(code) || covered.has(code) || SYSTEM.has(code)) continue;
    seen.add(code);
    failures.push(`${file}: U+${code.toString(16).toUpperCase()} (${char})`);
  }
}

for (const name of await readdir(join(DIST, 'assets'))) {
  if (!name.endsWith('.js')) continue;
  const text = await readFile(join(DIST, 'assets', name), 'utf8');
  for (const char of text) {
    const code = char.codePointAt(0);
    if (!inScript(code) || covered.has(code) || SYSTEM.has(code)) continue;
    warnings.set(code, char);
  }
}

if (failures.length) {
  console.log('check-fonts: FAILED, these characters have no glyph in the fonts:\n  ' + failures.slice(0, 20).join('\n  '));
  console.log('  Add the range to tools/subset-fonts.py and re-run it after a build.');
  process.exit(1);
}

const warn = warnings.size
  ? ` (${warnings.size} character${warnings.size === 1 ? '' : 's'} only in bundles, shown in the system font: ${Array.from(warnings.values()).join(' ')})`
  : '';
console.log(`check-fonts: every character the pages write is in the fonts${warn}`);
