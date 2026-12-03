import type { Lang, TFunc } from '../types';

interface PrivacyProps {
  lang: Lang;
  t: TFunc;
}

const AR = [
  'مسار مفيهوش تسجيل ومش لازم تدينا اسمك. الإيميل اختياري، وبس لو حبيت الدروس توصلك على بريدك.',
  'لو اشتركت في إيميل الدروس، عنوانك بيتحفظ عند Buttondown (مزوّد خدمة الإيميل) عشان يبعتلك الدروس، وتقدر تلغي في أي وقت من اللينك اللي في آخر أي إيميل.',
  'تقدمك واسمك على الشهادة بيتحفظوا في متصفحك بس (localStorage) وممكن تمسحهم في أي وقت.',
  'المحادثات مع المساعد بتتحفظ في متصفحك عشان تقدر ترجع لها، وممكن تمسحها من زرار المحادثات.',
  'المساعد بيبعت سؤالك مع اسم الدرس لخدمة Cloudflare Workers AI عشان يرد عليك، وبيتحفظ عدد الأسئلة في اليوم بس.',
  'لينكات الفيديوهات والمصادر بتفتح مواقع خارجية ليها سياساتها.',
];

const EN = [
  'Masar has no sign up and does not need your name. Email is optional, only if you want lessons by mail.',
  'If you subscribe to the lesson emails, your address is stored by Buttondown (our email provider) so we can send you lessons. You can unsubscribe any time from the link in every email.',
  'Your progress and certificate name are saved in your browser only (localStorage), and you can clear them any time.',
  'Helper chats are saved in your browser so you can come back to them, and you can delete them from the Chats button.',
  'The helper sends your question and the lesson name to Cloudflare Workers AI to get a reply; only the daily question count is kept.',
  'Video and source links open external sites with their own policies.',
];

export default function Privacy({ lang, t }: PrivacyProps) {
  const items = lang === 'ar' ? AR : EN;
  return (
    <article className="lesson">
      <h1>{t('pv_h')}</h1>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </article>
  );
}
