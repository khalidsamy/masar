/**
 * The date each lesson went out on the platform.
 *
 * Hand-kept on purpose: the site cannot read git or the deploy log at runtime, and an invented
 * date on the page would be worse than none. One line per lesson, and the page says plainly
 * that these dates are written by hand and can lag behind reality.
 *
 * `live` is the day the lesson first shipped with `ready:true`, which is the deploy day, not the
 * commit's author date: lessons 3 and 4 were committed on 9 December from a branch and went out
 * with their videos on 10 December, as the README records. A lesson that is not live has null. The video is NOT recorded here: the lesson already names the video it embeds, so the
 * publishing table reads that from the lesson data and cannot drift from it.
 *
 * `tools/check-releases.mjs` fails the build when this file and the lessons disagree about which
 * lessons are live.
 */
export interface Release {
  /** Lesson content id, matching src/data/content.ts. */
  id: string;
  /** Date the lesson went live, or null while it is still pending. */
  live: string | null;
}

export const RELEASES: Release[] = [
  { id: 'l0', live: null },
  { id: 'l1', live: '2026-12-03' },
  { id: 'l2', live: '2026-12-03' },
  { id: 'l3', live: '2026-12-10' },
  { id: 'l4', live: '2026-12-10' },
  { id: 'l5', live: '2026-12-12' },
  { id: 'l6', live: '2026-12-12' },
];
