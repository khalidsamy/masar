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

export type ChatMsg = ['me', string] | ['bot', string, AiVideo[] | null] | ['bot', string];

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
