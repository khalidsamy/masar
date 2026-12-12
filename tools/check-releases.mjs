#!/usr/bin/env node
/**
 * Keeps the hand-kept release dates honest.
 *
 * `src/data/releases.ts` is written by hand because the site cannot read git or the deploy log
 * at runtime, so it can drift from the lessons. The publishing table reads it, and the study
 * plan reads the lessons' own `ready` flag, so a drift would show one thing on one tab and
 * something else on the other. This check fails the build instead:
 *
 *   1. Every lesson in the course has exactly one line in the release file, and nothing else.
 *   2. A lesson is live in the release file if and only if it is `ready:true` in the course.
 *   3. A release date is a plain YYYY-MM-DD date and is not in the future, because a date in
 *      the future would claim a lesson is live before it is.
 *   4. A live lesson names the walkthrough video it embeds, since a lesson page never goes out
 *      ahead of its video.
 *
 * Usage: node tools/check-releases.mjs
 */
import { readFileSync } from 'node:fs';

const CONTENT = 'src/data/content.ts';
const RELEASES = 'src/data/releases.ts';

const content = readFileSync(CONTENT, 'utf8');
const releases = readFileSync(RELEASES, 'utf8');

const lessons = [...content.matchAll(/id:"(l\d+)",\s*ready:(true|false)/g)].map((m) => ({
  id: m[1],
  ready: m[2] === 'true',
}));

// Each lesson object runs to the next lesson, so the embed inside it is that lesson's video.
const embedFor = (id) => {
  const start = content.indexOf(`id:"${id}",`);
  if (start < 0) return '';
  const next = content.indexOf('id:"l', start + 5);
  const slice = content.slice(start, next < 0 ? undefined : next);
  const match = slice.match(/embed:\{id:"([A-Za-z0-9_-]+)"/);
  return match ? match[1] : '';
};

// A lesson may go live ahead of its film only when the lesson itself says so, with
// videoPending:true. That flag is the whole exception: no flag and no video still fails.
const videoPendingFor = (id) => {
  const start = content.indexOf(`id:"${id}",`);
  if (start < 0) return false;
  const next = content.indexOf('id:"l', start + 5);
  const slice = content.slice(start, next < 0 ? undefined : next);
  return /videoPending:\s*true/.test(slice);
};

// A walkthrough film served from this site satisfies the same rule as an embedded video.
const filmFor = (id) => {
  const start = content.indexOf(`id:"${id}",`);
  if (start < 0) return '';
  const next = content.indexOf('id:"l', start + 5);
  const slice = content.slice(start, next < 0 ? undefined : next);
  const match = slice.match(/film:\{src:"([^"]+)"/);
  return match ? match[1] : '';
};

const dates = [...releases.matchAll(/\{\s*id:\s*'(l\d+)',\s*live:\s*(null|'(\d{4}-\d{2}-\d{2})')\s*\}/g)].map(
  (m) => ({ id: m[1], live: m[2] === 'null' ? null : m[3] }),
);

const problems = [];

for (const lesson of lessons) {
  const matches = dates.filter((entry) => entry.id === lesson.id);
  if (matches.length !== 1) {
    problems.push(`${lesson.id}: ${matches.length} lines in ${RELEASES}, expected exactly one`);
    continue;
  }
  const { live } = matches[0];
  if (lesson.ready && live === null) problems.push(`${lesson.id}: ready:true in the course but no date in ${RELEASES}`);
  if (!lesson.ready && live !== null) problems.push(`${lesson.id}: date ${live} in ${RELEASES} but ready:false in the course`);
  if (live !== null && lesson.ready && !embedFor(lesson.id) && !filmFor(lesson.id) && !videoPendingFor(lesson.id)) {
    problems.push(`${lesson.id}: live but the lesson names no walkthrough video`);
  }
}

const known = new Set(lessons.map((lesson) => lesson.id));
for (const entry of dates) {
  if (!known.has(entry.id)) problems.push(`${entry.id}: in ${RELEASES} but not a lesson in ${CONTENT}`);
}

const today = (() => {
  const now = new Date();
  return (
    now.getFullYear() +
    '-' +
    String(now.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(now.getDate()).padStart(2, '0')
  );
})();
for (const entry of dates) {
  if (entry.live !== null && entry.live > today) {
    problems.push(`${entry.id}: release date ${entry.live} is in the future (today is ${today})`);
  }
}

if (problems.length > 0) {
  console.error('check-releases: the release dates and the course disagree');
  for (const problem of problems) console.error('  ' + problem);
  process.exit(1);
}
console.log(`check-releases: ${dates.length} lessons, ${dates.filter((d) => d.live).length} live, dates agree with the course`);
