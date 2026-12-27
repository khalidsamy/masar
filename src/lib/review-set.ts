import { C, tr } from '../lib/store';
import type { Lang, Lesson, Progress, QuizQuestion } from '../types';

/**
 * A short review set drawn from the quizzes already on the lesson pages.
 *
 * Nothing new is written here: these are the questions a student has already met, put in a
 * different order and taken from more than one lesson, because remembering something is a
 * different skill from reading it once on the page it came from. Lessons the student has finished
 * come first, the rest fill the set, and every lesson contributes at most one question per round so
 * the set cannot end up being one lesson's quiz again.
 */
export interface ReviewItem {
  lessonId: string;
  lessonTitle: { ar: string; en: string };
  question: QuizQuestion;
}

export const REVIEW_SIZE = 10;

/** No lesson may fill the set on its own, however many questions it has. */
const MAX_PER_LESSON = 3;

/** The live lessons, in course order, with the ones the student finished moved to the front. */
function orderedLessons(done: Record<string, boolean>): Lesson[] {
  const live = C.lessons.filter((lesson) => lesson.ready && (lesson.quiz?.length ?? 0) > 0);
  return [...live.filter((lesson) => done[lesson.id]), ...live.filter((lesson) => !done[lesson.id])];
}

/**
 * One question per lesson, round after round, until the set is full. The order inside each round
 * is shuffled so the same lesson does not always open the set.
 */
export function reviewSet(prog: Progress, size = REVIEW_SIZE): ReviewItem[] {
  const done = prog.done ?? {};
  const lessons = orderedLessons(done);
  const out: ReviewItem[] = [];
  // The tier the student finished fills the set first, then the rest. Shuffling one pool across
  // both tiers would quietly drop the lessons they actually studied.
  const tiers = [
    lessons.filter((lesson) => done[lesson.id]),
    lessons.filter((lesson) => !done[lesson.id]),
  ];
  for (const tier of tiers) {
    const pools = tier.map((lesson) => ({ lesson, questions: [...(lesson.quiz ?? [])] }));
    let guard = 0;
    while (out.length < size && pools.some((pool) => pool.questions.length) && guard < 200) {
      guard += 1;
      for (const pool of [...pools].sort(() => Math.random() - 0.5)) {
        if (out.length >= size) break;
        if (out.filter((item) => item.lessonId === pool.lesson.id).length >= MAX_PER_LESSON) continue;
        const question = pool.questions.splice(Math.floor(Math.random() * pool.questions.length), 1)[0];
        if (!question) continue;
        out.push({ lessonId: pool.lesson.id, lessonTitle: pool.lesson.title, question });
      }
    }
    if (out.length >= size) break;
  }
  return out;
}

/** How many lessons with questions the course has, so the page can say what the set draws on. */
export function reviewSources(): number {
  return C.lessons.filter((lesson) => lesson.ready && (lesson.quiz?.length ?? 0) > 0).length;
}

/** The lesson's own title, in the language the page is in. */
export function titleOf(item: ReviewItem, lang: Lang): string {
  return tr(item.lessonTitle, lang);
}
