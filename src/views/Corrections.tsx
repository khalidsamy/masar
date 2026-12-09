import type { Lang, TFunc } from '../types';

interface CorrectionsProps {
  lang: Lang;
  t: TFunc;
}

const AR = {
  title: 'التصحيحات',
  intro:
    'الصفحة دي بتسجّل التصحيحات اللي بتتعمل في محتوى مسار، عشان تعرف إيه اللي اتغير. لو لقيت حاجة غلط، ابعتها من لينك «في حاجة غلط في الدرس؟» اللي في آخر كل درس.',
  winTitle: 'خطوات نسخة Windows',
  winBody:
    'الخطوات اللي مكتوب عليها «Excel for Microsoft 365 على Windows» مصدرها توثيق Microsoft Support الرسمي، ومش جرّبناها كلها بنفسنا على نسخة Windows. بنجرّب اللي بنقدر عليه على نسخة الويب، وكل بلوك فيه لينك المصدر جنبه. لو خطوة مش مطابقة للنسخة اللي عندك، ابعتها من لينك «في حاجة غلط في الدرس؟» اللي في آخر كل درس، وهنصححها.',
  items: [
    'لينكات الداتا والرخصة في الدرس الأول: بقى فيها لينك لصفحة الداتا على Kaggle ولينك لرخصة ODC-By، بدل لينك نصي واحد كان بيتقطع على شاشة الموبايل.',
    'ملفات الداتا بقت على الموقع: ملفين CSV بتحمّلهم بضغطة من غير حساب، ومكتوب جنبهم اسم المصدر والرخصة إن الملفات زي ما هي من غير تعديل.',
    'نطاق المعادلات في الدرس 3: المعادلات بقت بتغطي لحد آخر صف في الملف النضيف، يعني 970 صف داتا زائد صف العناوين، فآخر صف هو 971، بدل نطاق أقصر كان هيسيب صفوف من غير حساب. والدرس 4 والدرس 5 بيقروا نفس الملف وبيعدّوا 970 صف. ولو ملفك طلع برقم مختلف، حط آخر صف عندك مكان 971 في معادلات الدرس 3.',
    'VLOOKUP: البحث بقى على عمود الاسم title، والمفتاح اللي بتكتبه في G هو اسم العطر، بدل ما كان بيبحث في عمود غلط.',
    'اختصارات Ctrl: الدرس بقى بيقول صريح إن Ctrl + السهم لتحت بيوقف عند أول خلية فاضية، وإن العد المضمون بقراءة رقم آخر صف من خانة الاسم (Name Box).',
    'كارت داتا Superstore: اتشال، لأن رخصته على Kaggle مكتوبة Other ومش رخصة مفتوحة واضحة.',
    'الخطوط: الصفحة بقت بتحمّل خطوطها من السيرفر نفسه، ومفيش أي طلب لـ Google Fonts، وده اللي مكتوب في صفحة الخصوصية.',
    'تحميل من الحساب: الجملة اللي كانت بتقول حمّل الداتا من حسابك اتشالت من الدرس الأول، لأن التحميل بقى من الموقع نفسه من غير حساب.',
  ],
};

const EN = {
  title: 'Corrections',
  intro:
    'This page records corrections made to Masar content, so you can see what changed. If you find a mistake, send it from the "Something wrong in this lesson?" link at the end of every lesson.',
  winTitle: 'The Windows steps',
  winBody:
    'Steps marked «Excel for Microsoft 365 on Windows» come from Microsoft Support documentation. We have not run every one of them on Windows ourselves. We test what we can on the web version, and every block carries its source link next to it. If a step does not match the version you have, send it from the «Something wrong in this lesson?» link at the end of the lesson and we will correct it.',
  items: [
    'Dataset and license links in lesson one: the card now links the Kaggle dataset page and the ODC-By license instead of one plain-text URL that wrapped and broke on a phone screen.',
    'The data files are on the site: two CSVs download in one click with no account, with the source and license next to them and a note that the files are unmodified.',
    'Formula ranges in lesson 3: the formulas now cover up to the last row in the cleaned file, row 971, which is 970 data rows plus the header row, instead of a shorter range that left rows uncounted. Lessons 4 and 5 read the same file and count 970 rows. If your own file ends on a different row, put your last row in place of 971 in every formula.',
    'VLOOKUP: the lookup is keyed on the title column, and the key you type in G is the perfume name, instead of a wrong column.',
    'Ctrl shortcuts: the lesson now says plainly that Ctrl + Down Arrow stops at the first empty cell, and that the reliable count is the last row number read from the Name Box.',
    'The Superstore dataset card: removed, because its Kaggle license reads Other, which is not a clear open license.',
    'Fonts: the site now loads its fonts from its own server, with no Google Fonts request at all, which is what the privacy page says.',
    'Downloading from an account: the line telling you to download the data from your account is gone from lesson one, because the download now comes from this site with no account.',
  ],
};

export default function Corrections({ lang, t }: CorrectionsProps) {
  const c = lang === 'ar' ? AR : EN;
  return (
    <article className="lesson about corr">
      <h1>{c.title}</h1>
      <p>{c.intro}</p>
      <h2 id="windows">{c.winTitle}</h2>
      <p>{c.winBody}</p>
      <ul>{c.items.map((item) => <li key={item}>{item}</li>)}</ul>
      <p><a href="/course/">{lang === 'ar' ? 'ارجع للدورة' : 'Back to the course'}</a> · {t('nav_contact')}: <a href="mailto:masarfordata@gmail.com" dir="ltr">masarfordata@gmail.com</a></p>
    </article>
  );
}
