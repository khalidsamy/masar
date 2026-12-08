import type { PracticeItem } from '../types';

/**
 * Checkable practice items, one entry per lesson task that has an answer worth checking.
 * Records are keyed by item id, never by position, so adding a task later cannot shift a
 * student's saved work onto a different question.
 */
export const PRACTICE: Record<string, PracticeItem[]> = {
  l1: [
    {
      id: 'l1-rows',
      q: { ar: 'كام صف في الملف؟', en: 'How many rows are in the file?' },
      kind: 'number',
      value: 1001,
      tolerance: 0,
      unit: { ar: 'صف', en: 'rows' },
      show: {
        ar: '1001 صف في Excel (1000 عطر + صف عناوين)، و10 أعمدة من A إلى J.',
        en: '1001 rows in Excel (1000 perfumes plus a header row), and 10 columns from A to J.',
      },
      right: { ar: 'صح. 1001 صف، وده اللي بيأكد إن الملف كامل.', en: 'Right. 1001 rows, which is what tells you the file is complete.' },
      wrong: [
        {
          match: '1000',
          why: {
            ar: '1000 هو عدد العطور بس. Excel بيعد صف العناوين كمان، فالرقم اللي في آخر خلية هو اللي بيعتمد.',
            en: '1000 is the perfumes alone. Excel counts the header row too, so the number in the last cell is the one to trust.',
          },
        },
        {
          match: '10',
          why: { ar: '10 ده عدد الأعمدة، والسؤال على الصفوف.', en: '10 is the column count, and the question is about rows.' },
        },
      ],
      fallback: {
        ar: 'اقفز لآخر خلية في الداتا: رقم الصف اللي في اسمها هو الجواب.',
        en: 'Jump to the last cell in the data: the row number in its name is the answer.',
      },
      step: { ar: 'الخطوة 2: اعرف الحجم من غير ما تعد بإيدك', en: 'Step 2: Know the size without counting by hand' },
    },
    {
      id: 'l1-edp',
      q: { ar: 'كام عطر نوعه Eau de Parfum؟', en: 'How many perfumes are Eau de Parfum?' },
      kind: 'number',
      value: 285,
      tolerance: 0,
      unit: { ar: 'عطر', en: 'perfumes' },
      show: { ar: '285 عطر.', en: '285 perfumes.' },
      right: { ar: 'صح. 285 عطر من نوع Eau de Parfum.', en: 'Right. 285 perfumes of type Eau de Parfum.' },
      wrong: [
        {
          match: '444',
          why: { ar: '444 هو عدد Eau de Toilette. النوعين متشابهين في الاسم ومختلفين في الرقم.', en: '444 is the Eau de Toilette count. The two names look alike and the numbers are different.' },
        },
        {
          match: '1000',
          why: { ar: '1000 هو كل العطور، والسؤال على نوع واحد بس.', en: '1000 is every perfume, and the question is about one type.' },
        },
      ],
      fallback: {
        ar: 'سهم الفلتر على type، شيل Select All، علّم على Eau de Parfum، واقرا العدد في شريط الحالة.',
        en: 'Filter arrow on type, untick Select All, tick Eau de Parfum, then read the count in the status bar.',
      },
      step: { ar: 'الخطوة 5: Filter', en: 'Step 5: Filter' },
    },
    {
      id: 'l1-over100',
      q: { ar: 'كام عطر سعره فوق 100؟', en: 'How many perfumes cost more than 100?' },
      kind: 'number',
      value: 67,
      tolerance: 0,
      unit: { ar: 'عطر', en: 'perfumes' },
      show: { ar: '67 عطر.', en: '67 perfumes.' },
      right: { ar: 'صح. 67 عطر فوق 100.', en: 'Right. 67 perfumes above 100.' },
      wrong: [
        {
          match: '66',
          why: { ar: '66 رقم تاني في الدرس: عدد الخانات الفاضية في available. متخلطهمش.', en: '66 is a different number in this lesson: the empty cells in available. Keep them apart.' },
        },
        {
          match: '100',
          why: { ar: '100 هو الحد نفسه، والسؤال على اللي فوقه.', en: '100 is the limit itself, and the question asks for what is above it.' },
        },
      ],
      fallback: {
        ar: 'سهم الفلتر على price، Number Filters، Greater Than، واكتب 100.',
        en: 'Filter arrow on price, Number Filters, Greater Than, then type 100.',
      },
      step: { ar: 'الخطوة 5: Filter، Number Filters > Greater Than', en: 'Step 5: Filter, Number Filters > Greater Than' },
    },
    {
      id: 'l1-priciest',
      q: { ar: 'أغلى عطر في الملف إيه؟', en: 'Which is the most expensive perfume in the file?' },
      kind: 'choice',
      options: [
        { ar: 'Creed، Aventus by Creed', en: 'Creed, Aventus by Creed' },
        { ar: 'Dior Sauvage', en: 'Dior Sauvage' },
        { ar: 'Unbranded', en: 'Unbranded' },
      ],
      answer: 0,
      show: { ar: 'Creed، Aventus by Creed 3.3 oz، بسعر 259.09.', en: 'Creed, Aventus by Creed 3.3 oz, at 259.09.' },
      right: { ar: 'صح. Creed Aventus بسعر 259.09.', en: 'Right. Creed Aventus at 259.09.' },
      wrong: [
        {
          match: '1',
          why: { ar: 'Dior غالي فعلاً، بس مش الأغلى في الملف.', en: 'Dior is expensive, but not the most expensive in the file.' },
        },
        {
          match: '2',
          why: { ar: 'Unbranded مش عطر، دي قيمة في عمود البراند، وهنشيلها في درس التنظيف.', en: 'Unbranded is not a perfume, it is a value in the brand column, and the cleaning lesson removes it.' },
        },
      ],
      fallback: {
        ar: 'رتّب price من الأكبر للأصغر وشوف أول صف.',
        en: 'Sort price largest to smallest and look at the first row.',
      },
      step: { ar: 'الخطوة 6: Sort', en: 'Step 6: Sort' },
    },
    {
      id: 'l1-unbranded',
      q: { ar: 'كام عطر مكتوب فيهم Unbranded أو As Shown؟', en: 'How many perfumes have Unbranded or As Shown written in them?' },
      kind: 'number',
      value: 66,
      tolerance: 0,
      unit: { ar: 'عطر', en: 'perfumes' },
      show: {
        ar: '66 عطر. وده أول دليل إن فيه قيم مش أسماء براندات حقيقية، وهنشيلها في درس التنظيف.',
        en: '66 perfumes. That is the first sign some values are not real brand names, and we remove them in the cleaning lesson.',
      },
      right: { ar: 'صح. 66 عطر، ودي أول مشكلة حقيقية في الداتا.', en: 'Right. 66 perfumes, and that is the first real problem in the data.' },
      wrong: [
        {
          match: '111',
          why: { ar: '111 هي الخانات الفاضية في available، مش قيم البراند.', en: '111 is the empty cells in available, not brand values.' },
        },
      ],
      fallback: {
        ar: 'الفلتر على brand، وشوف القيمتين دول، أو ابحث عنهم في العمود.',
        en: 'Filter on brand and look for those two values, or search the column for them.',
      },
      step: { ar: 'الخطوة 4: نوع كل عمود', en: 'Step 4: Each column type' },
    },
  ],
};
