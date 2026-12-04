import type { Lang, TFunc } from '../types';

interface AboutProps {
  lang: Lang;
  t: TFunc;
}

const AR = {
  title: 'عن مسار',
  intro:
    'مسار منصة تعليمية عربية مجانية لتعلم Excel وتحليل البيانات. الدروس قصيرة وعملية، بنراجع الشرح على توثيق Microsoft، وبتشتغل على داتا حقيقية، وفي آخر كل درس تمارين واختبار قصير.',
  how: 'مفيش حساب ومفيش دفع. تقدمك بيتحفظ في متصفحك، وتقدر تكمل من حيث وقفت في أي وقت.',
  certTitle: 'الشهادة',
  cert: 'بتطلع باسمك بعد ما تخلّص الدروس المتاحة، وبتطبعها أو تحفظها PDF.',
  indepTitle: 'الاستقلال والعلامات التجارية',
  indep:
    'مسار مشروع مستقل، مش تابع لـ Microsoft ولا eBay ولا معتمد منهم. Excel علامة تجارية مسجّلة لشركة Microsoft Corporation. أسماء المنتجات والشركات التانية المذكورة هنا ملك أصحابها.',
  dataTitle: 'الداتا والترخيص',
  contactTitle: 'تواصل',
  contact: 'لو لقيت غلط في أي درس أو عندك اقتراح، اكتب لنا على',
};

const EN = {
  title: 'About Masar',
  intro:
    'Masar is a free Arabic learning platform for Excel and data analysis. Lessons are short and practical, checked against Microsoft documentation, and work on real data, with an exercise and a short quiz at the end of each lesson.',
  how: 'No account and no payment. Your progress is saved in your browser, and you can pick up where you stopped at any time.',
  certTitle: 'The certificate',
  cert: 'It is issued in your name once you finish the available lessons, and you can print it or save it as a PDF.',
  indepTitle: 'Independence and trademarks',
  indep:
    'Masar is an independent project. It is not affiliated with or endorsed by Microsoft or eBay. Excel is a registered trademark of Microsoft Corporation. Other product and company names mentioned here belong to their owners.',
  dataTitle: 'Data and license',
  contactTitle: 'Contact',
  contact: 'If you find a mistake in a lesson, or have a suggestion, write to',
};

export default function About({ lang, t }: AboutProps) {
  const c = lang === 'ar' ? AR : EN;
  return (
    <article className="lesson about">
      <h1>{c.title}</h1>
      <p>{c.intro}</p>
      <p>{c.how}</p>
      <h2>{c.certTitle}</h2>
      <p>{t('disc')} {c.cert}</p>
      <h2>{c.indepTitle}</h2>
      <p>{c.indep}</p>
      <h2>{c.dataTitle}</h2>
      <p>
        Perfume E-Commerce Dataset 2024 by kanchana1990, Kaggle,{' '}
        <a href="https://opendatacommons.org/licenses/by/1-0/" target="_blank" rel="noopener">ODC-By 1.0</a>.{' '}
        {lang === 'ar'
          ? 'الملفات منشورة هنا زي ما هي من غير تعديل، ومصدرها صفحة الداتا على Kaggle.'
          : 'The files are hosted here unmodified; the source is the dataset page on Kaggle.'}{' '}
        <a href="https://www.kaggle.com/datasets/kanchana1990/perfume-e-commerce-dataset-2024" target="_blank" rel="noopener">
          {lang === 'ar' ? 'صفحة الداتا' : 'Dataset page'}
        </a>
      </p>
      <h2>{c.contactTitle}</h2>
      <p>
        {c.contact}{' '}
        <a href="mailto:masarfordata@gmail.com" dir="ltr">masarfordata@gmail.com</a>{' '}
        {lang === 'ar' ? 'أو من قناة اليوتيوب' : 'or on the YouTube channel'}{' '}
        <a href="https://www.youtube.com/@MasarforData" target="_blank" rel="noopener">@MasarforData</a>.
      </p>
    </article>
  );
}
