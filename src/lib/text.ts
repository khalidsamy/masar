/**
 * How the site reads Arabic the way a student types it.
 *
 * Both the search page and the lesson helper match words here, so a word means the same thing in
 * both places: the alef forms fold to one, ى to ي, ة to ه, Arabic-Indic digits to Latin ones,
 * punctuation and diacritics are ignored, and ڤ is read as ف because that is how the Egyptian
 * writing of an English name lands on the page.
 */

const FOLD: Record<string, string> = {
  'أ': 'ا',
  'إ': 'ا',
  'آ': 'ا',
  'ٱ': 'ا',
  'ى': 'ي',
  'ة': 'ه',
  'ؤ': 'و',
  'ئ': 'ي',
  'ﻻ': 'لا',
  'ﻷ': 'لا',
  'ﻹ': 'لا',
  'ﻵ': 'لا',
  // Egyptian writing of the English names: بيڤوت, ڤيديو.
  'ڤ': 'ف',
};

/** Arabic-Indic and Persian digits, so a student typing ٥ finds 5. */
const DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

/** Fold one string for matching, and remember where each folded character came from. */
export function fold(text: string): { text: string; map: number[] } {
  let out = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i] ?? '';
    // Harakat, tatweel, the superscript alef, and the Quranic marks.
    if (/[\u064B-\u0655\u0670\u0640\u06D6-\u06ED]/.test(char)) continue;
    const folded = DIGITS[char] ?? FOLD[char] ?? char.toLowerCase();
    for (const piece of folded) {
      out += piece;
      map.push(i);
    }
  }
  return { text: out, map };
}

/** Query tokens: folded, punctuation removed, one character allowed. */
export function tokensOf(query: string): string[] {
  return fold(query)
    .text.split(/\s+/)
    .map((token) => token.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((token) => token.length > 0);
}

/**
 * Words that carry no meaning of their own in a question. Matching them would pull a student
 * towards a section for saying "how" rather than for saying what they want.
 */
const STOP = new Set([
  // Arabic
  'ازاي', 'إزاي', 'ايه', 'إيه', 'هو', 'هي', 'في', 'من', 'على', 'علي', 'الي', 'إلي',
  'عن', 'مع', 'ولا', 'ليه', 'او', 'أو', 'ثم', 'انه', 'أنه', 'ان', 'إن', 'قد', 'لكن',
  'ده', 'دي', 'دا', 'اللي', 'كل', 'لو', 'ما', 'مش', 'انا', 'أنا', 'هنا', 'يعني', 'عشان',
  'بعد', 'قبل', 'بس', 'كان', 'كنت', 'اكون', 'أكون', 'فيها', 'فيه', 'منه', 'عليه', 'واحد',
  // English
  'the', 'a', 'an', 'is', 'are', 'was', 'do', 'does', 'did', 'how', 'what', 'why', 'when',
  'where', 'which', 'who', 'i', 'my', 'me', 'to', 'of', 'in', 'on', 'for', 'and', 'or',
  'it', 'this', 'that', 'with', 'can', 'should', 'would', 'you', 'your', 'am', 'be', 'if',
]);

/** The words worth matching in a student's question. */
export function queryTerms(query: string): string[] {
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const token of tokensOf(query)) {
    // A Latin word under three letters is noise; an Arabic word under two is.
    const short = /^[a-z0-9]+$/.test(token) ? token.length < 3 : token.length < 2;
    if (short || STOP.has(token) || seen.has(token)) continue;
    seen.add(token);
    terms.push(token);
  }
  return terms;
}
