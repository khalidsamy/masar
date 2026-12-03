import type { Drill } from '../types';

/** Practice for each lesson: applied tasks with a checkable answer. */
export const DRILLS: Record<string, Drill[]> = {
  l1: [
    {
      q: { ar: 'فتحت CSV والأعمدة كلها طلعت في عمود واحد. أول حاجة تعملها إيه؟', en: 'You opened a CSV and every column landed in one column. What do you do first?' },
      kind: 'choice',
      options: [
        { ar: 'أغيّر الـ Delimiter (الفاصل) من معاينة الاستيراد', en: 'Change the Delimiter in the import preview' },
        { ar: 'أمسح الصفوف وأكتبها من جديد', en: 'Delete the rows and retype them' },
        { ar: 'أحوّلها لـ Table على طول', en: 'Turn it into a Table straight away' },
      ],
      a: 0,
      why: { ar: 'لو الفاصل مش متعرّف عليه، كل سطر بيتقرأ كعمود واحد. الفاصل هو أول حاجة تتظبط.', en: 'If the separator is not recognised, each line reads as one column. The delimiter is the first fix.' },
    },
    {
      q: { ar: 'عايز تثبّت الصف الأول بس (أسماء الأعمدة). تختار إيه؟', en: 'You want to lock only the first row (the column names). Which do you pick?' },
      kind: 'choice',
      options: [
        { ar: 'Freeze Panes بعد ما أحدد الخلية A2', en: 'Freeze Panes after selecting cell A2' },
        { ar: 'Freeze Top Row', en: 'Freeze Top Row' },
        { ar: 'Unfreeze Panes', en: 'Unfreeze Panes' },
      ],
      a: 1,
      why: { ar: 'Freeze Top Row بتثبّت الصف الأول بالظبط، وأسهل من Freeze Panes لو ده اللي إنت عايزه.', en: 'Freeze Top Row locks exactly the first row and is simpler than Freeze Panes for this.' },
    },
    {
      q: { ar: 'عمود التقييم فيه أرقام متحاذية شمال. معنى ده إيه؟', en: 'The rating column has numbers aligned left. What does that mean?' },
      kind: 'choice',
      options: [
        { ar: 'الأرقام متخزّنة كنص، فالترتيب والحساب هيطلعوا غلط', en: 'The numbers are stored as text, so sorting and maths will be wrong' },
        { ar: 'الأرقام صح ومفيش مشكلة', en: 'The numbers are fine' },
        { ar: 'العمود تاريخ', en: 'The column is a date' },
      ],
      a: 0,
      why: { ar: 'الأرقام الحقيقية بتتحاذى يمين. المحاذاة شمال علامة إنها نص.', en: 'Real numbers align right. Left alignment means text.' },
    },
  ],
  l2: [
    {
      q: { ar: 'قبل أي تنضيف، أول خطوة إيه؟', en: 'Before cleaning anything, what is the first step?' },
      kind: 'choice',
      options: [
        { ar: 'أخد نسخة من الملف الأصلي', en: 'Take a copy of the original file' },
        { ar: 'أمسح التكرار على طول', en: 'Remove duplicates immediately' },
        { ar: 'أعمل Pivot', en: 'Build a PivotTable' },
      ],
      a: 0,
      why: { ar: 'النسخة الأصلية هي اللي ترجع لها لو غلطت. من غيرها مفيش رجوع.', en: 'The original copy is what you fall back on. Without it there is no undo.' },
    },
    {
      q: { ar: 'اكتب الدالة اللي بتشيل المسافات الزيادة من نص في A2.', en: 'Type the function that trims extra spaces from the text in A2.' },
      ph: '=TRIM(A2)',
      kind: 'short',
      a: ['=trim(a2)', 'trim(a2)', '=TRIM(A2)'],
      why: { ar: 'TRIM بتشيل المسافات الزيادة من الأطراف والمسافات المكرّرة بين الكلمات.', en: 'TRIM removes leading and trailing spaces and collapses repeated spaces between words.' },
    },
    {
      q: { ar: 'COUNT على عمود السعر طلع أقل من COUNTA. ليه؟', en: 'COUNT on the price column came out lower than COUNTA. Why?' },
      kind: 'choice',
      options: [
        { ar: 'COUNT بيعد الأرقام بس، وCOUNTA بيعد أي خلية مش فاضية', en: 'COUNT counts numbers only, COUNTA counts any non-empty cell' },
        { ar: 'COUNT غلط دايمًا', en: 'COUNT is always wrong' },
        { ar: 'مفيش فرق بينهم', en: 'There is no difference' },
      ],
      a: 0,
      why: { ar: 'الفرق بينهم بيكشف الخلايا اللي فيها نص أو مسافة بدل رقم.', en: 'The gap between them exposes cells holding text or a space instead of a number.' },
    },
  ],
  l3: [
    {
      q: { ar: 'اكتب معادلة تجمع B2 لحد B10.', en: 'Type a formula that sums B2 through B10.' },
      ph: '=SUM(B2:B10)',
      kind: 'short',
      a: ['=sum(b2:b10)', 'sum(b2:b10)'],
      why: { ar: 'SUM مع النطاق B2:B10، والبداية بـ = عشان Excel يفهمها معادلة.', en: 'SUM over the range B2:B10, starting with = so Excel treats it as a formula.' },
    },
    {
      q: { ar: 'عايز تسحب المعادلة لتحت والمرجع يفضل ثابت على العمود A والصف 1. إيه الشكل الصح؟', en: 'You want to drag the formula down and keep the reference fixed to column A and row 1. Which is right?' },
      kind: 'choice',
      options: [
        { ar: '$A$1', en: '$A$1' },
        { ar: 'A1', en: 'A1' },
        { ar: 'A$1 فقط', en: 'A$1 only' },
      ],
      a: 0,
      why: { ar: 'علامة $ قبل العمود وقبل الصف بتثبّت الاتنين، وده المرجع المطلق.', en: 'A $ before both the column and the row locks both: an absolute reference.' },
    },
    {
      q: { ar: 'VLOOKUP رجّع #N/A. إيه أشهر سبب؟', en: 'VLOOKUP returned #N/A. What is the most common cause?' },
      kind: 'choice',
      options: [
        { ar: 'القيمة اللي بتدور عليها مش موجودة، أو فيها مسافة زيادة', en: 'The lookup value is missing, or has an extra space' },
        { ar: 'الملف كبير', en: 'The file is large' },
        { ar: 'الخلية لونها أبيض', en: 'The cell is white' },
      ],
      a: 0,
      why: { ar: '#N/A معناها "مش لاقي". جرّب TRIM على القيمة أو دوّر بـ XLOOKUP مع if_not_found.', en: '#N/A means not found. TRIM the value, or use XLOOKUP with if_not_found.' },
    },
  ],
};
