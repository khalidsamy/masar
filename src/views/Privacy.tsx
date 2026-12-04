import type { Lang, TFunc } from '../types';

interface PrivacyProps {
  lang: Lang;
  t: TFunc;
}

const AR = [
  'مسار مفيهوش تسجيل ولا حساب، ومش بنطلب اسمك. الإيميل اختياري وبس لو حبيت الدروس توصلك على بريدك.',
  'لو اشتركت في إيميل الدروس، عنوانك بيتحفظ عند Buttondown (مزوّد خدمة الإيميل) عشان يبعتلك الدروس، وتقدر تلغي في أي وقت من اللينك اللي في آخر كل إيميل.',
  'تقدمك واسمك على الشهادة ومحادثات المساعد بيتحفظوا في متصفحك بس (localStorage)، وممكن تمسحهم في أي وقت من البروفايل. كود نقل التقدم (في البروفايل) مفيهوش اسمك ومش بيتبعت لأي سيرفر، بينتقل بالنسخ واللصق بس.',
  'الخطوط والأيقونات وكل ملفات الموقع بتتحمّل من الموقع نفسه. مفيش تحليلات (analytics) ولا إعلانات ولا تتبّع.',
  'الموقع شغال على Cloudflare، وبيشوف بيانات الطلب العادية زي عنوان الـ IP.',
  'لو استخدمت المساعد، سؤالك واسم الدرس بيتبعتوا لخدمة Cloudflare Workers AI عشان يرد، وبيتحفظ عدد الأسئلة في اليوم بس.',
  'فيديو الدرس (لو الدرس فيه فيديو) بيتحمّل من YouTube (بنطاق youtube-nocookie.com) بس لما تضغط تشغيل، وساعتها YouTube بيشوف طلبك زي أي موقع تاني وليه سياسته. قبل الضغط مفيش أي طلب بيروح لـ YouTube، لأن صورة فيديو الدرس موجودة على الموقع نفسه. أما قسم "فيديوهات" فبيحمّل صور الفيديوهات المقترحة المصغّرة من i.ytimg.com، وأي لينك فيديو أو مصدر بتفتحه بيفتح على موقع خارجي ليه سياسته.',
];

const EN = [
  'Masar has no sign up and no account, and we do not ask for your name. Email is optional, only if you want lessons by mail.',
  'If you subscribe to the lesson emails, your address is stored by Buttondown (our email provider) so we can send you lessons. You can unsubscribe any time from the link in every email.',
  'Your progress, your certificate name and helper chats are saved in your browser only (localStorage), and you can clear them any time from the profile. The progress code (on the profile page) has no name and is never sent to a server. It only moves by copy and paste.',
  'The fonts, icons and every file of the site load from the site itself. No analytics, no ads, no tracking.',
  'The site runs on Cloudflare, which sees ordinary request data such as the IP address.',
  'If you use the helper, your question and the lesson name go to Cloudflare Workers AI to get a reply; only the daily question count is kept.',
  'A lesson video (when the lesson has one) loads from YouTube (youtube-nocookie.com) only after you press play, and then YouTube sees your request like any website and has its own policy. Before that nothing is requested from YouTube, because the lesson video image is hosted on this site. The Videos tab, though, loads the thumbnails of suggested videos from i.ytimg.com. Any video or source link opens an external site with its own policy.',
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
