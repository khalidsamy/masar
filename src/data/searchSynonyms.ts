/**
 * How students actually say the tools.
 *
 * The lessons are written with the English tool names (PivotTable, Charts, Filter) and the
 * Arabic names Masar teaches. A student types what they hear: بيڤوت, بيفوت, شارت. This file is
 * the bridge, kept as data so it can grow without touching the search code.
 *
 * One line per idea. Every word in a line is treated as another way of typing the others, so
 * adding a word to a line is enough. Matching is done after the same folding the search applies
 * (أ إ آ to ا, ى to ي, ة to ه, ڤ to ف, diacritics dropped), so تصفية and تصفيه are already the
 * same word and do not need a line of their own.
 */
export const SYNONYM_GROUPS: string[][] = [
  // PivotTable
  ['pivot', 'pivottable', 'pivot table', 'بيڤوت', 'بيفوت', 'بيڤوت تيبل', 'محوري', 'جدول محوري', 'الجداول المحورية'],
  // Charts
  ['chart', 'charts', 'شارت', 'شارتس', 'شارط', 'رسم بياني', 'رسومات بيانية', 'رسم', 'رسومات', 'جراف'],
  // Filter and sorting
  ['filter', 'فلتر', 'فلترة', 'فلتره', 'تصفية', 'تصفيه', 'فلاغ'],
  ['sort', 'sorting', 'سورت', 'ترتيب', 'فرز'],
  // Cleaning
  ['clean', 'cleaning', 'تنظيف', 'تنضيف', 'نضف', 'نضف الداتا', 'نضيف', 'تنضيف الداتا', 'تلميع', 'مسح'],
  ['duplicate', 'duplicates', 'مكرر', 'مكررة', 'المكرر', 'تكرار'],
  // Formulas and functions
  ['formula', 'formulas', 'معادلة', 'معادلات', 'فورملا', 'فورميولا'],
  ['function', 'functions', 'دالة', 'دوال', 'فانكشن'],
  ['sum', 'مجموع', 'جمع'],
  ['average', 'متوسط', 'المتوسط'],
  ['count', 'countif', 'countifs', 'عد', 'عدد', 'عدّ'],
  ['lookup', 'vlookup', 'xlookup', 'بحث', 'في لوكب'],
  ['if', 'iferror', 'لو', 'شرط', 'شروط', 'اكواذا'],
  ['trim', 'تقليم', 'تقصير', 'تشذيب'],
  ['text to columns', 'نص إلى أعمدة', 'تفريق النص'],
  ['freeze', 'freeze panes', 'تثبيت', 'تثبيت العناوين'],
  // Data and structure
  ['table', 'tables', 'جدول', 'جداول'],
  ['row', 'rows', 'صف', 'صفوف'],
  ['column', 'columns', 'عمود', 'أعمدة'],
  ['cell', 'cells', 'خلية', 'خلايا'],
  ['sheet', 'sheets', 'ورقة', 'شيت'],
  ['csv', 'سي اس في', 'ملف نصي'],
  ['data', 'داتا', 'بيانات', 'دتا'],
  ['date', 'dates', 'تاريخ', 'تواريخ'],
  ['number', 'numbers', 'رقم', 'أرقام'],
  ['text', 'نص', 'نصوص'],
  ['missing', 'empty', 'ناقص', 'ناقصة', 'فاضي', 'فاضية', 'القيم الناقصة'],
  // The rest of the track
  ['conditional formatting', 'تنسيق شرطي', 'فورمات شرطي'],
  ['data validation', 'التحقق من البيانات', 'تحقق من البيانات'],
  ['print', 'printing', 'طباعة', 'طبع'],
  ['export', 'import', 'تصدير', 'استيراد'],
  ['protect', 'protection', 'حماية', 'قفل'],
  ['macro', 'macros', 'ماكرو', 'ماكروهات'],
  ['project', 'مشروع', 'المشروع النهائي'],
];
