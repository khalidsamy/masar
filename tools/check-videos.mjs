#!/usr/bin/env node
/**
 * Verifies every YouTube link in src/data/content.ts and writes
 * src/data/video-status.json, which the app uses to decide what to show.
 *
 * Checks per video: the video is public (YouTube oEmbed answers 200),
 * its thumbnail exists, and the live title matches the title we wrote.
 * Videos that fail any check are marked ok:false and the app hides them.
 *
 * Usage: node tools/check-videos.mjs [--soft]
 *   --soft  exit 0 even when checks fail (used by the build so a network
 *           hiccup never blocks a deploy; the previous status file stays).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const CONTENT = 'src/data/content.ts';
const OUT = 'src/data/video-status.json';
const MAX_AGE_DAYS = 30;
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; masar-video-check/1.0)' };
const SOFT = process.argv.includes('--soft');

const source = readFileSync(CONTENT, 'utf8');
const entries = [];

for (const match of source.matchAll(/title:"((?:[^"\\]|\\.)*)",url:"https:\/\/www\.youtube\.com\/watch\?v=([\w-]{6,})"/g)) {
  const title = match[1].replace(/\\"/g, '"');
  entries.push({ title, id: match[2] });
}

const normalize = (value) =>
  value
    .toLowerCase()
    .replace(/\([^)]*\)\s*$/, '')
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/[^\p{L}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const looksSame = (ours, theirs) => {
  const a = normalize(ours);
  const b = normalize(theirs);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const wordsA = new Set(a.split(' ').filter((w) => w.length > 2));
  const wordsB = new Set(b.split(' ').filter((w) => w.length > 2));
  if (!wordsA.size || !wordsB.size) return false;
  let shared = 0;
  for (const word of wordsA) if (wordsB.has(word)) shared += 1;
  return shared / Math.min(wordsA.size, wordsB.size) >= 0.6;
};

async function oembed(id) {
  const url = 'https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id) + '&format=json';
  const response = await fetch(url, { headers: UA });
  if (response.status !== 200) return { status: response.status, title: null, author: null };
  const data = await response.json();
  return { status: 200, title: data.title ?? '', author: data.author_name ?? '' };
}

async function thumbOk(id) {
  const response = await fetch('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', { method: 'HEAD', headers: UA });
  return response.status === 200;
}

async function main() {
  const checkedAt = new Date().toISOString();
  const status = {};
  let failed = 0;
  let networkError = false;

  for (const entry of entries) {
    if (status[entry.id]) continue;
    try {
      const meta = await oembed(entry.id);
      const thumbnail = meta.status === 200 ? await thumbOk(entry.id) : false;
      const titleMatch = meta.status === 200 ? looksSame(entry.title, meta.title) : false;
      const ok = meta.status === 200 && thumbnail && titleMatch;
      if (!ok) failed += 1;
      status[entry.id] = {
        ok,
        title: meta.title ?? '',
        author: meta.author ?? '',
        checkedAt,
        reason: ok ? '' : meta.status !== 200 ? `http_${meta.status}` : !thumbnail ? 'thumbnail_missing' : 'title_mismatch',
      };
    } catch (error) {
      networkError = true;
      status[entry.id] = { ok: false, title: '', author: '', checkedAt, reason: 'network_' + error.name };
    }
  }

  if (networkError) {
    console.warn('check-videos: network problem, keeping the previous status file');
    if (SOFT) return;
    process.exitCode = 1;
    return;
  }

  writeFileSync(OUT, JSON.stringify({ generatedAt: checkedAt, maxAgeDays: MAX_AGE_DAYS, entries: status }, null, 2) + '\n');
  console.log(`check-videos: ${entries.length} links, ${failed} failed, status written to ${OUT}`);
  for (const [id, entry] of Object.entries(status)) {
    if (!entry.ok) console.log(`  HIDE ${id} (${entry.reason}) ${entry.title}`);
  }
  if (failed && !SOFT) process.exitCode = 1;
}

await main();
