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
      q: { ar: 'عمود السعر فيه أرقام متحاذية شمال. معنى ده إيه؟', en: 'The price column has numbers aligned left. What does that mean?' },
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
      why: { ar: 'SUM مع النطاق B2:B10، والبداية بـ \u2066=\u2069 عشان Excel يفهمها معادلة.', en: 'SUM over the range B2:B10, starting with = so Excel treats it as a formula.' },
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
  l4: [
    {
      q: { ar: 'عايز كل نوع عطر يبقى عمود في الجدول. type تروح فين؟', en: 'You want each perfume type as a column. Where does type go?' },
      kind: 'choice',
      options: [
        { ar: 'Columns', en: 'Columns' },
        { ar: 'Rows', en: 'Rows' },
        { ar: 'Values', en: 'Values' },
      ],
      a: 0,
      why: { ar: 'Columns بتقسّم الجدول لأعمدة، فكل نوع بيطلع عمود لوحده.', en: 'Columns splits the table into columns, so each type becomes its own column.' },
    },
    {
      q: { ar: 'عايز متوسط سعر كل ماركة مش مجموعها. تعمل إيه في حقل price؟', en: 'You want each brand average price, not its total. What do you do with the price field?' },
      kind: 'choice',
      options: [
        { ar: 'Summarize Values By ثم Average', en: 'Summarize Values By, then Average' },
        { ar: 'أسيبه Sum عادي', en: 'Leave it on Sum' },
        { ar: 'أحطه في Rows', en: 'Put it in Rows' },
      ],
      a: 0,
      why: { ar: 'طريقة الحساب بتتغيّر من Summarize Values By، والمتوسط هو اللي بيقارن الماركات بعدل.', en: 'The calculation changes under Summarize Values By, and an average is the fair comparison between brands.' },
    },
    {
      q: { ar: 'الجدول طلع Eau de Parfum و Eau de Perfume كعمودين منفصلين. السبب إيه؟', en: 'The table shows Eau de Parfum and Eau de Perfume as two separate columns. Why?' },
      kind: 'choice',
      options: [
        { ar: 'الكتابة مختلفة، فالجدول بيعتبرهم قيمتين', en: 'The spelling differs, so the PivotTable treats them as two values' },
        { ar: 'الـ PivotTable فيها عطل', en: 'The PivotTable is broken' },
        { ar: 'العمود فيه أرقام', en: 'The column holds numbers' },
      ],
      a: 0,
      why: { ar: 'الجدول بيفرّق بين الإملاءات المختلفة، فأي فرق في الإملاء (مش في الحروف الكبيرة والصغيرة) بيعمل قيمة تانية، والتنضيف لازم يتعمل في الداتا نفسها قبل التحليل.', en: 'A PivotTable keeps different spellings apart (capital versus small letters do not count), so a different spelling makes a separate value, and the cleaning has to happen in the data before the analysis.' },
    },
  ],
  l5: [
    {
      q: { ar: 'عايز تقارن أكبر 10 قيم في عمود brand بس. تعمل إيه قبل الرسم؟', en: 'You want to compare only the top 10 brands. What do you do before charting?' },
      kind: 'choice',
      options: [
        { ar: 'أرتّب وأقصّر على أكبر 10 في الجدول المحوري', en: 'Sort and cut down to the top 10 in the pivot table' },
        { ar: 'أغيّر نوع الرسم', en: 'Change the chart type' },
        { ar: 'أصغّر حجم الرسم', en: 'Shrink the chart' },
      ],
      a: 0,
      why: { ar: 'الرسم بيعرض اللي في الجدول، فلازم الجدول نفسه يبقى فيه اللي عايز ترسمه. تغيير النوع أو الحجم مش بيشيل الأعمدة الزيادة.', en: 'The chart shows whatever the table holds, so the table itself has to hold what you want to chart. Changing the type or the size does not remove the extra bars.' },
    },
    {
      q: { ar: 'الفرق بين ماركة عندها 40 وماركة عندها 43 بيبان كبير أوي في الرسم. إيه السبب الأغلب؟', en: 'The gap between a brand at 40 and one at 43 looks huge. What is the most likely cause?' },
      kind: 'choice',
      options: [
        { ar: 'المحور الرأسي مش بيبدأ من صفر', en: 'The vertical axis does not start at zero' },
        { ar: 'الأرقام مش مكتوبة على الأعمدة', en: 'The numbers are not on the bars' },
        { ar: 'الرسم فيه Legend', en: 'The chart has a legend' },
      ],
      a: 0,
      why: { ar: 'لما المحور يبدأ من رقم كبير، أي فرق صغير بيبان أضعاف حجمه الحقيقي. الأرقام والـ Legend مش بيغيّروا طول العمود.', en: 'When the axis starts high, a small gap shows up as a multiple of its real size. Labels and the legend do not change a bar length.' },
    },
    {
      q: { ar: 'اكتب نوع الرسم اللي بيوضّح نسبة كل نوع من الإجمالي (كلمة واحدة).', en: 'Name the chart type that shows each type as a share of the total (one word).' },
      kind: 'short',
      a: ['pie', 'Pie', 'donut', 'doughnut', 'دونات', 'دايرة', 'دائرة', 'دائره', 'الدايرة'],
      why: { ar: 'الدايرة (أو الدونات) بتقيس أجزاء من كل واحد، وبتحتاج شرائح قليلة عشان تتقرا.', en: 'A pie (or doughnut) measures parts of a whole and needs few slices to read.' },
    },
  ],
};
