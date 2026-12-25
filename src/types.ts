export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';

/** A string that exists in both site languages. */
export interface Loc {
  ar: string;
  en: string;
}

/** Content block: first item is the block kind, the rest is its payload. */
export type Block = [kind: string, ...payload: unknown[]];

export interface Video {
  lang: Lang;
  title: string;
  url: string;
  note: Loc;
  checked?: boolean;
}

export interface Source {
  t: Loc;
  url: string;
}

export interface QuizQuestion {
  q: Loc;
  o: Record<Lang, string[]>;
  a: number;
  e: Loc;
}

export interface Lesson {
  id: string;
  ready: boolean;
  mins: number;
  title: Loc;
  body?: Record<Lang, Block[]>;
  quiz?: QuizQuestion[];
  exercise?: Loc;
  /** Numbered practice tasks on the lesson dataset, from the content pack. */
  exerciseTasks?: Loc[];
  /** The finished answers, shown under the tasks. */
  exerciseAnswers?: Loc[];
  /** "I can..." lines, each one something the lesson steps actually teach. */
  skills?: Loc[];
  videos?: Video[];
  sources?: Source[];
  /** Date the lesson steps were actually run in Excel for the web, e.g. '2026-12-04'. */
  testedOn?: string;
  /** YouTube id of this lesson's own public video, played only on click. */
  embed?: { id: string; note: Loc };
  /** Set only while a lesson is published ahead of its walkthrough film. The release check
   *  accepts a live lesson without an embed only when this is true, and the page says so. */
  /** A walkthrough film served from this site rather than YouTube. */
  film?: { src: string; poster: string; captions?: string };
  videoPending?: boolean;
}

export interface Dataset {
  name: string;
  url: string;
  lic: string;
  why: Loc;
}

export interface Course {
  id: string;
  title: Loc;
  sub: Loc;
  datasets: Dataset[];
  lessons: Lesson[];
}

export interface Progress {
  done: Record<string, true>;
  certDate?: string;
  name: string;
  act?: Record<string, number>;
  q?: Record<string, { ok: number; n: number }>;
  drills?: Record<string, { ok: number; n: number }>;
  /** Lessons whose video unlock came from the student's own word rather than measured coverage. */
  decl?: Record<string, true>;
  /** Practice items to ask again. b: box on the ladder. d: due day, YYYY-MM-DD, device-local. */
  rv?: Record<string, { b: number; d: string }>;
  /** Highest XP this student has reached, so a broken streak never takes a level back. */
  xpBest?: number;
}

export interface PracticeWrong {
  /** Number answers: the literal value a student is likely to type. Choice answers: the option index as text. */
  match: string;
  why: Loc;
}

export interface PracticeItem {
  /** Stable id, never an index: records survive a task being added or reordered. */
  id: string;
  q: Loc;
  kind: 'number' | 'choice' | 'log';
  /** number: the expected value. */
  value?: number;
  /** number: accepted distance from value. Counts use 0. */
  tolerance?: number;
  /** number: unit word printed after the field, for example "perfume". */
  unit?: Loc;
  /** choice: the options and the index of the right one. */
  options?: Loc[];
  answer?: number;
  /** The answer line, shown only when the student reveals it. */
  show: Loc;
  /** Feedback when the answer is right. */
  right: Loc;
  /** A reason line for each likely wrong answer. */
  wrong: PracticeWrong[];
  /** Feedback for a wrong answer that is not in the list above. */
  fallback: Loc;
  /** Where to look in the lesson, for example "Step 5: Filter". */
  step: Loc;
}

export interface Drill {
  q: Loc;
  ph?: string;
  kind: 'choice' | 'short';
  options?: Loc[];
  a: number | string[];
  why: Loc;
}

export type TFunc = (key: string) => string;

export type SetProg = (next: Progress | ((prev: Progress) => Progress)) => void;

export interface AiVideo {
  url: string;
  title: string;
}

/**
 * A bot answer can name the part of the lesson that covers the question, so the student can read
 * it in place instead of taking the answer on trust. Older saved chats have no fourth item.
 */
export interface ChatSection {
  /** Which lesson the part belongs to, so a chat from another lesson never points into this page. */
  l: string;
  /** The part's position in the body, used when the student has switched language since. */
  i: number;
  /** The lesson heading, exactly as the page rendered it when the answer was written. */
  t: string;
}

export type ChatMsg = ['me', string] | ['bot', string, AiVideo[] | null, ChatSection?] | ['bot', string];

export interface Chat {
  id: string;
  lid: string;
  ts: number;
  m: ChatMsg[];
}

export interface ChatStore {
  a: string | null;
  c: Chat[];
}
