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
      right: { ar: '1001 صف، وده اللي بيأكد إن الملف كامل.', en: '1001 rows, which is what tells you the file is complete.' },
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
      value: 300,
      tolerance: 0,
      unit: { ar: 'عطر', en: 'perfumes' },
      show: { ar: '300 عطر: 285 مكتوبين Eau de Parfum و15 Eau De Parfum، والفلتر بيحسب الكتابتين واحدة.', en: '300 perfumes: 285 spelled Eau de Parfum and 15 spelled Eau De Parfum, and the filter counts the two spellings as one.' },
      right: { ar: '300 عطر من نوع Eau de Parfum، لأن الفلتر بيجمع الكتابتين في بعض.', en: '300 perfumes of type Eau de Parfum, because the filter counts both spellings together.' },
      wrong: [
        {
          match: '285',
          why: { ar: '285 هي الكتابة Eau de Parfum لوحدها، وفيه 15 صف كمان مكتوبين Eau De Parfum والفلتر بيحسبهم معاها.', en: '285 is the Eau de Parfum spelling alone, and 15 more rows are spelled Eau De Parfum, which the filter counts with it.' },
        },
        {
          match: '454',
          why: { ar: '454 هو عدد Eau de Toilette. النوعين متشابهين في الاسم ومختلفين في الرقم.', en: '454 is the Eau de Toilette count. The two names look alike and the numbers are different.' },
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
      right: { ar: '67 عطر فوق 100.', en: '67 perfumes above 100.' },
      wrong: [
        {
          match: '66',
          why: { ar: '66 هو عدد Unbranded و As Shown في عمود brand، وده سؤال تاني في الدرس. متخلطهمش.', en: '66 is the Unbranded and As Shown count in brand, a different question in this lesson. Keep them apart.' },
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
      right: { ar: 'Creed Aventus بسعر 259.09.', en: 'Creed Aventus at 259.09.' },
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
        ar: '66 عطر: Unbranded 39، و17 مكتوبين as show و10 as shown. وفيه 3 كمان مكتوبين as showed؛ لو علّمتهم كلهم تبقوا 69. وده أول دليل إن فيه قيم مش أسماء براندات حقيقية، وهنشيلها في درس التنظيف.',
        en: '66 perfumes: Unbranded 39, 17 spelled as show and 10 as shown. Three more are spelled as showed, so ticking everything gives 69. That is the first sign some values are not real brand names, and we remove them in the cleaning lesson.',
      },
      right: { ar: '66 عطر، ودي أول مشكلة حقيقية في الداتا.', en: '66 perfumes, and that is the first real problem in the data.' },
      wrong: [
        {
          match: '111',
          why: { ar: '111 هي الخانات الفاضية في available، مش قيم البراند.', en: '111 is the empty cells in available, not brand values.' },
        },
        {
          match: '69',
          why: { ar: 'إنت حسبت كمان 3 مكتوبين as showed. السؤال بيعد Unbranded و as show و as shown بس، يعني 66.', en: 'You also counted the 3 spelled as showed. The question counts Unbranded, as show and as shown only, which is 66.' },
        },
      ],
      fallback: {
        ar: 'الفلتر على brand، وشوف القيمتين دول، أو ابحث عنهم في العمود.',
        en: 'Filter on brand and look for those two values, or search the column for them.',
      },
      step: { ar: 'الخطوة 4: نوع كل عمود', en: 'Step 4: Each column type' },
    },
  ],
  l2: [
    {
      id: 'l2-dior',
      q: {
        ar: 'كتبت في 4 صفوف Dior و Dior بمسافة في الآخر و DIOR و Christian Dior، وعملت Pivot على العمود. كام عنصر هيطلع؟',
        en: 'You put Dior, Dior with a trailing space, DIOR and Christian Dior in four rows, then pivot the column. How many items appear?',
      },
      kind: 'number',
      value: 3,
      tolerance: 0,
      unit: { ar: 'عنصر', en: 'items' },
      show: {
        ar: '3 عناصر: Dior و DIOR بيتحسبوا واحد، و«Dior » بالمسافة عنصر لوحده، و«Christian Dior» عنصر لوحده.',
        en: '3 items: Dior and DIOR count as one, Dior with the trailing space is its own item, and Christian Dior is its own.',
      },
      right: {
        ar: '3 عناصر، وده بيثبت إن المسافة الزيادة بتعمل قيمة جديدة في الفلتر والـ Pivot.',
        en: '3 items, which proves an extra space makes a new value in a filter and a pivot.',
      },
      wrong: [
        {
          match: '4',
          why: {
            ar: 'الـ Pivot بيعتبر Dior و DIOR نفس القيمة، فالاتنين بيتحسبوا عنصر واحد. جرّبها في عمود وشوف.',
            en: 'The pivot treats Dior and DIOR as the same value, so the two of them count as one item. Try it in a column and see.',
          },
        },
        {
          match: '2',
          why: {
            ar: '«Dior » بمسافة مش نفس «Dior»، فبيتحسب عنصر تالت لوحده.',
            en: 'Dior with a trailing space is not the same as Dior, so it is a third item on its own.',
          },
        },
      ],
      fallback: {
        ar: 'اعمل Pivot على العمود بعد ما تكتب الأربع صفوف، وشوف كام صف ظهر تحته.',
        en: 'Pivot the column after you type the four rows, and count the rows that appear under it.',
      },
      step: { ar: 'الخطوة 2: نظّف المسافات وحوّل الأرقام', en: 'Step 2: Trim spaces and convert numbers' },
    },
    {
      id: 'l2-dup',
      q: {
        ar: 'Remove Duplicates على العمودين title و brand في ملف الدرس: كام صف بيتشال؟',
        en: 'Remove Duplicates on the title and brand columns in the lesson file: how many rows go?',
      },
      kind: 'number',
      value: 30,
      tolerance: 0,
      unit: { ar: 'صف', en: 'rows' },
      show: {
        ar: '30 صف بيتشالوا، ويفضل 970. Excel بيقارن النص من غير ما يفرّق بين الحروف الكبيرة والصغيرة، فالعنوان اللي متكرر بنفس البراند بيتشال.',
        en: '30 rows go, and 970 stay. Excel compares text without caring about upper and lower case, so a title that repeats with the same brand is removed.',
      },
      right: {
        ar: '30 صف، ويفضل 970. والرقم ده اللي تكتبه في ورقة الـ Log.',
        en: '30 rows, leaving 970. That is the number you write on the Log sheet.',
      },
      wrong: [
        {
          match: '970',
          why: {
            ar: '970 هو عدد الصفوف اللي بتفضل بعد الحذف، والسؤال على اللي بيتشال.',
            en: '970 is the number of rows left after the removal, and the question asks how many go.',
          },
        },
        {
          match: '34',
          why: {
            ar: '34 هو التكرار في عمود title لوحده. مع brand كمان بيدّوا 30، لأن بعض العناوين المتكررة ليها براندات مختلفة.',
            en: '34 is the repetition in the title column alone. With brand as well the answer is 30, because some repeated titles have different brands.',
          },
        },
        {
          match: '1000',
          why: {
            ar: '1000 هو عدد الصفوف كلها، يعني كأن مفيش ولا صف اتشال.',
            en: '1000 is every row, which would mean nothing was removed at all.',
          },
        },
      ],
      fallback: {
        ar: 'شغّل Remove Duplicates على العمودين، وExcel بيقولك في الرسالة كام صف اتشال وكام فضل.',
        en: 'Run Remove Duplicates on the two columns, and the message tells you how many went and how many stayed.',
      },
      step: { ar: 'الخطوة 3: شوف التكرار قبل ما تمسحه', en: 'Step 3: Review duplicates before removing them' },
    },
    {
      id: 'l2-blank',
      q: {
        ar: 'فلتر Blanks على عمود available: كام خلية فاضية؟',
        en: 'Filter Blanks on the available column: how many empty cells are there?',
      },
      kind: 'number',
      value: 111,
      tolerance: 0,
      unit: { ar: 'خلية', en: 'cells' },
      show: {
        ar: '111 خلية فاضية في available، وشريط الحالة بيقول 111 of 1000 records found.',
        en: '111 empty cells in available, and the status bar says 111 of 1000 records found.',
      },
      right: {
        ar: '111 خلية، وده الرقم اللي بيثبت إن العمود ناقص جزء كبير منه.',
        en: '111 cells, which shows a big part of the column is missing.',
      },
      wrong: [
        {
          match: '889',
          why: {
            ar: '889 هو عدد الخلايا اللي فيها قيمة، والسؤال على الخلايا الفاضية.',
            en: '889 is the number of cells with a value, and the question asks about the empty ones.',
          },
        },
        {
          match: '1000',
          why: {
            ar: '1000 هو كل الصفوف، يعني العمود كله فاضي، وده مش صحيح.',
            en: '1000 is every row, which would mean the whole column is empty, and it is not.',
          },
        },
      ],
      fallback: {
        ar: 'من سهم الفلتر اختار Blanks، واقرا العدد من شريط الحالة تحت.',
        en: 'Pick Blanks from the filter arrow and read the count from the status bar at the bottom.',
      },
      step: { ar: 'الخطوة 4: الخلايا الفاضية', en: 'Step 4: Empty cells' },
    },
    {
      id: 'l2-lastupd',
      q: {
        ar: 'نفس الفلتر على عمود lastUpdated: كام خلية فاضية؟',
        en: 'The same filter on the lastUpdated column: how many empty cells are there?',
      },
      kind: 'number',
      value: 53,
      tolerance: 0,
      unit: { ar: 'خلية', en: 'cells' },
      show: {
        ar: '53 خلية فاضية في lastUpdated، وأقل من available بكتير، فعمود التاريخ ناقص في 53 صف بس.',
        en: '53 empty cells in lastUpdated, far fewer than available, so the date column is missing in only 53 rows.',
      },
      right: {
        ar: '53 خلية، وده اللي بيوريك إن كل عمود ليه نسبة نقص مختلفة.',
        en: '53 cells, which shows every column has a different amount missing.',
      },
      wrong: [
        {
          match: '111',
          why: {
            ar: '111 هو عدد الفاضي في عمود available، و lastUpdated فيه 53.',
            en: '111 is the empty count in the available column, and lastUpdated has 53.',
          },
        },
        {
          match: '947',
          why: {
            ar: '947 هو عدد الخلايا اللي فيها قيمة، والسؤال على الفاضي.',
            en: '947 is the number of cells that hold a value, and the question asks about the empty ones.',
          },
        },
      ],
      fallback: {
        ar: 'كرر نفس فلتر Blanks على العمود التاني، والعدد بيتغيّر مع كل عمود.',
        en: 'Repeat the same Blanks filter on the other column, and the count changes with each column.',
      },
      step: { ar: 'الخطوة 4: الخلايا الفاضية', en: 'Step 4: Empty cells' },
    },
    {
      id: 'l2-count',
      q: {
        ar: 'بعد ما تلف عمود price بـ TRIM وتستبدل القيم، \u2066=COUNT\u2069 على العمود بيرجّع كام؟',
        en: 'After you fill the price column with TRIM and swap the values in, what does =COUNT return on that column?',
      },
      kind: 'number',
      value: 0,
      tolerance: 0,
      show: {
        ar: 'صفر. TRIM بترجّع نص، والـ COUNT بيعد الأرقام بس. وتغيير Number Format مش بيحوّل النص لرقم، لأنه بيغيّر الشكل مش نوع القيمة. التحويل الحقيقي بـ Text to Columns أو \u2066=VALUE\u2069 أو إنك تضرب العمود في 1، وبعدها COUNT بيرجع 1000 على صفوف الداتا من غير صف العناوين، ويساوي COUNTA.',
        en: 'Zero. TRIM returns text, and COUNT counts numbers only. Changing Number Format does not turn text into a number, because it changes the look, not the type. A real conversion needs Text to Columns, =VALUE, or multiplying the column by 1, and only then does COUNT return 1000 over the data rows without the header, matching COUNTA.',
      },
      right: {
        ar: 'صفر، وده الفرق اللي بيوقف SUM والـ Pivot على عمود نص.',
        en: 'Zero, and that is the difference that stops SUM and a pivot working on a text column.',
      },
      wrong: [
        {
          match: '1000',
          why: {
            ar: '1000 دي نتيجة COUNTA، لأنها بتعد كل خلية مش فاضية حتى لو نص. COUNT بتعد الأرقام بس، والعمود لسه نص بعد TRIM.',
            en: '1000 is what COUNTA returns, because it counts every non-empty cell even when it is text. COUNT counts numbers only, and the column is still text after TRIM.',
          },
        },
        {
          match: '1',
          why: {
            ar: 'العمود كله بقى نص، فمفيش ولا رقم يتعد. الرقم اللي متوقع تشوفه هو صفر.',
            en: 'The whole column is text, so there is no number to count. The number you should expect is zero.',
          },
        },
      ],
      fallback: {
        ar: 'حط \u2066=COUNT\u2069 و \u2066=COUNTA\u2069 جنب بعض على العمود. غيّر الشكل من Number Format وشوف إن الرقمين لسه 0 و1000، وبعدين حوّل القيم فعلاً بـ Text to Columns وشوف إنهم اتساووا.',
        en: 'Put =COUNT and =COUNTA side by side on the column. Change the format with Number Format and watch the two stay 0 and 1000, then convert the values for real with Text to Columns and watch them match.',
      },
      step: { ar: 'الخطوة 2: نظّف المسافات وحوّل الأرقام', en: 'Step 2: Trim spaces and convert numbers' },
    },
  ],
};
