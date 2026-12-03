# مسار | Masar

منصة عربية مجانية لتعلم Excel وتحليل البيانات، خطوة بخطوة، بدون تسجيل.

**الموقع:** https://masar.masarlearn.workers.dev/
**المساعد الذكي:** https://masar-ai.masarlearn.workers.dev/ (Cloudflare Workers AI)

## المميزات
- 3 دروس منشورة الآن (فتح الداتا، تنضيف الداتا، المعادلات الأساسية) وخطة لـ 6 دروس.
- كل درس: شرح بالعربي والإنجليزي، فيديوهات متحقَّق منها، مصادر Microsoft الرسمية، تمرين، واختبار سريع.
- بروفايل: نقاط خبرة، مستوى، سلسلة أيام، خريطة نشاط 12 أسبوع، شارات، وشهادة إتمام قابلة للطباعة PDF.
- مساعد ذكي داخل كل درس يجاوب بالعربي ويرشّح فيديوهات، مع حفظ المحادثات في المتصفح.
- وضع ليلي، تبديل عربي/إنجليزي، وتصميم موبايل أولًا.
- مفيش تسجيل ومفيش إيميل: التقدم بيتحفظ في متصفح المستخدم بس (localStorage).

## التقنية
- React 19 + Vite 8 + `vite-plugin-singlefile` (البناء ملف HTML واحد).
- النشر: Cloudflare Worker باسم `masar` بيرجّع الملف الواحد (الخطة المجانية).
- المساعد: Cloudflare Worker باسم `masar-ai` على Workers AI.

## البناء والنشر
```bash
npm install
npm run build      # -> dist/index.html (ملف واحد)
```
النشر تلقائي: أي push على فرع `main` بيشغّل Cloudflare Workers Builds (build: `npm run build`، deploy: `npx wrangler deploy`)، و`wrangler.toml` بينشر مجلد `dist` كأصول الـ Worker `masar` على نفس اللينك https://masar.masarlearn.workers.dev/
مفيش توكنات ولا لصق يدوي في الـ dashboard.

## الملفات
- `src/App.jsx` — الهيكل والراوتر وصفحات الرئيسية/الدورة/الشهادة/الخصوصية/التواصل.
- `src/components/` — `Lesson`, `Profile`, `Helper` (المساعد), `Robot`.
- `src/lib/` — `store.js` (التقدم في localStorage), `i18n.js` (النصوص), `cert.js` (الشهادة).
- `src/data/content.js` — محتوى الدروس والفيديوهات والمصادر.
- `src/design.css` + `src/cert.css` — التصميم وشاشة الشهادة.
- `tools/` — سكربتات البناء والصور التجريبية.
- `legacy-vanilla/` — النسخة القديمة (JavaScript عادي) للرجوع لو احتجنا.

## الرخصة والمصادر
شرح الدروس مبني على توثيق Microsoft الرسمي (اللينكات جوه كل درس). بيانات Kaggle المستخدمة في التمارين بترخيصها الأصلي وبتتفتح من Kaggle مباشرة.
