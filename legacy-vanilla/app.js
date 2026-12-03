(function(){
var q=new URLSearchParams(location.search),C=window.COURSE,S={lang:q.get('lang')||localStorage.getItem('m_lang')||'ar',theme:q.get('theme')||localStorage.getItem('m_theme')||'light'};
var P=JSON.parse(localStorage.getItem('m_prog')||'{"done":{},"name":""}');
var T={
 name:{ar:"مسار",en:"Masar"},
 start:{ar:"ابدأ التعلم",en:"Start learning"},cont:{ar:"كمّل من حيث وقفت",en:"Continue"},
 lessons:{ar:"الدروس",en:"Lessons"},min:{ar:"دقيقة",en:"min"},soon:{ar:"قريبًا",en:"Soon"},done:{ar:"تم",en:"Done"},
 free:{ar:"مجاني",en:"Free"},nosign:{ar:"من غير تسجيل",en:"No sign-up"},prog:{ar:"تقدمك",en:"Progress"},
 ex:{ar:"تمرين",en:"Exercise"},quiz:{ar:"اختبر نفسك",en:"Quick quiz"},mark:{ar:"خلصت الدرس",en:"Mark as done"},
 next:{ar:"الدرس التالي",en:"Next"},back:{ar:"كل الدروس",en:"All lessons"},cert:{ar:"شهادة إتمام",en:"Completion certificate"},
 foot:{ar:"نسخة تجريبية محلية. التقدم محفوظ على جهازك فقط.",en:"Local preview. Progress is saved on this device only."},
 score:{ar:"النتيجة",en:"Score"},nm:{ar:"اكتب اسمك",en:"Your name"},print:{ar:"اطبع / احفظ PDF",en:"Print / Save as PDF"},
 certTxt:{ar:"تشهد منصة مسار بأن",en:"Masar certifies that"},certDone:{ar:"أتمّ دروس الدورة المتاحة:",en:"completed the available lessons of:"},
 disc:{ar:"شهادة شخصية ذاتية الإصدار، غير معتمدة رسميًا.",en:"Self-issued personal certificate, not officially accredited."},
 vid:{ar:'أنصحك تتفرج على',en:'I suggest you watch'},vch:{ar:'تمت مراجعته',en:'Reviewed'},vcn:{ar:'مرشّح، لسه بيتراجع',en:'Candidate, being reviewed'},ar_:{ar:'شرح بالعربي',en:'Arabic'},en_:{ar:'شرح بالإنجليزي',en:'English'},ask:{ar:'اسأل مساعد ذكاء اصطناعي',en:'Ask an AI helper'},askph:{ar:'اكتب اللي مش فاهمه...',en:'Type what you do not understand...'},copy:{ar:'انسخ السؤال',en:'Copy prompt'},copied:{ar:'اتنسخ، الصقه في المساعد',en:'Copied, paste it in the helper'},askn:{ar:'بنجهّز سؤالك مع سياق الدرس. الصقه في ChatGPT أو Gemini. متكتبش فيه بيانات عملاء.',en:'We prepare your question with the lesson context. Paste it into ChatGPT or Gemini. Never include customer data.'},
 askai:{ar:'اسأل المساعد',en:'Ask the helper'},aiwait:{ar:'بفكر...',en:'Thinking...'},ailim:{ar:'المساعد وصل للحد اليومي. استخدم زر النسخ.',en:'Daily helper limit reached. Use the copy button.'},aierr:{ar:'المساعد مش متاح دلوقتي. استخدم زر النسخ.',en:'Helper unavailable. Use the copy button.'},aibot:{ar:'المساعد',en:'Helper'},aihi:{ar:'أهلاً! اسألني عن أي حاجة مش فاهمها في الدرس ده.',en:'Hi! Ask me anything you do not understand in this lesson.'},aisend:{ar:'إرسال',en:'Send'},aiclose:{ar:'إغلاق',en:'Close'},aiopen:{ar:'اسأل المساعد',en:'Ask the helper'},aioff:{ar:'المساعد الذكي مش مفعّل لسه. جهّزتلك سؤالك مع سياق الدرس، انسخه والصقه في ChatGPT أو Gemini.',en:'The built-in helper is not switched on yet. I prepared your question with the lesson context. Copy it and paste it into ChatGPT or Gemini.'},aicopy:{ar:'انسخ السؤال',en:'Copy question'},aiwarn:{ar:'ممكن يغلط، راجع الدرس.',en:'It can be wrong, check the lesson.'},
 src:{ar:'المصدر الرسمي (Microsoft)',en:'Official source (Microsoft)'},

 nav_me:{ar:'بروفايلي',en:'My profile'},
 me_lvl:{ar:'المستوى',en:'Level'},me_xp:{ar:'نقطة خبرة',en:'XP'},
 me_streak:{ar:'يوم متتابع',en:'day streak'},me_mins:{ar:'دقيقة مذاكرة',en:'min studied'},
 me_lessons:{ar:'درس مكتمل',en:'lessons done'},me_acc:{ar:'دقة الاختبارات',en:'quiz accuracy'},
 me_skills:{ar:'مستواك في كل مجال',en:'Your level in each area'},
 me_act:{ar:'نشاطك في آخر 12 أسبوع',en:'Your activity, last 12 weeks'},
 me_badges:{ar:'الشارات',en:'Badges'},me_next:{ar:'الخطوة الجاية',en:'Next step'},
 me_go:{ar:'كمّل الدرس',en:'Continue lesson'},me_none:{ar:'لسه',en:'Not yet'},
 me_doneonly:{ar:'خلصت الدرس',en:'Lesson done'},me_name:{ar:'اسمك (اختياري)',en:'Your name (optional)'},
 me_cert:{ar:'الشهادة',en:'Certificate'},
 me_nodata:{ar:'لسه مفيش نشاط. أول درس بيبدأ العد.',en:'No activity yet. Your first lesson starts the count.'},
 b1:{ar:'أول درس',en:'First lesson'},b2:{ar:'3 دروس',en:'3 lessons'},b3:{ar:'اختبار كامل',en:'Perfect quiz'},
 b4:{ar:'3 أيام متتابعة',en:'3-day streak'},b5:{ar:'أسبوع متتابع',en:'7-day streak'},b6:{ar:'الشهادة',en:'Certificate'},
 nav_home:{ar:'الرئيسية',en:'Home'},nav_course:{ar:'الدورة',en:'Course'},nav_contact:{ar:'تواصل معنا',en:'Contact'},nav_priv:{ar:'الخصوصية',en:'Privacy'},
 copyr:{ar:'© 2026 مسار. صنع بواسطة خالد سامي',en:'© 2026 Masar. Created by Khalid Samy'},
 h_t:{ar:'اتعلم Excel وتحليل البيانات بالعربي، خطوة بخطوة وببلاش',en:'Learn data analysis, free, one step at a time'},
 h_s:{ar:'دروس عملية، 30 دقيقة للدرس، مبنية على شروحات Microsoft الرسمية، مع تمارين واختبارات وشهادة إتمام.',en:'Short lessons in Arabic and English based on official sources, with exercises, quizzes and a completion certificate. No account, no fees.'},
 h_cta2:{ar:'شوف المنهج',en:'See the course'},
 st1:{ar:'مجاني 100%',en:'100% free'},st2:{ar:'عربي وإنجليزي',en:'Arabic and English'},st3:{ar:'درس جديد كل يوم',en:'A new lesson every day'},st4:{ar:'شهادة إتمام',en:'Completion certificate'},
 how_h:{ar:'تبدأ في 3 خطوات',en:'How it works'},
 how1t:{ar:'اختار الدرس',en:'Pick a lesson'},how1d:{ar:'كل درس حوالي 30 دقيقة، وفيه شرح خطوة بخطوة.',en:'Each lesson takes about 30 minutes, with step by step instructions.'},
 how2t:{ar:'طبّق بإيدك',en:'Practice'},how2d:{ar:'حمّل بيانات حقيقية من Kaggle وطبّق عليها في Excel. التحميل من Kaggle بيحتاج حساب مجاني هناك.',en:'Download a real dataset from Kaggle and work on it in Excel as you learn.'},
 how3t:{ar:'اختبر نفسك واستلم شهادتك',en:'Test yourself and get your certificate'},how3d:{ar:'أسئلة سريعة بعد كل درس، وفي الآخر شهادة تطبعها أو تحفظها كـ PDF.',en:'Quick questions after each lesson, then a certificate you can print or save as PDF.'},
 crs_h:{ar:'الدورة المتاحة',en:'Available course'},crs_more:{ar:'دورات جديدة جاية',en:'More courses coming'},
 why_h:{ar:'ليه مسار؟',en:'Why Masar'},
 w1t:{ar:'مصادر رسمية',en:'Official sources'},w1d:{ar:'الشرح مبني على صفحات Microsoft Support وبنحط لينكها في آخر كل درس.',en:'Explanations follow Microsoft Support pages, linked at the end of every lesson.'},
 w2t:{ar:'مساعد ذكي جوه الدرس',en:'AI helper inside the lesson'},w2d:{ar:'اسأل عن اللي مش فاهمه وتاخد إجابة بسيطة خلال ثواني. ممكن يغلط، فراجع الدرس.',en:'Ask what you do not understand and get a simple answer in seconds. It can be wrong, so check the lesson.'},
 w3t:{ar:'خصوصيتك محفوظة',en:'Your privacy'},w3d:{ar:'مفيش تسجيل. تقدمك بيتحفظ على جهازك بس.',en:'No sign up. Your progress stays on your device.'},
 w4t:{ar:'بيتحدث كل يوم',en:'Updated daily'},w4d:{ar:'درس جديد كل يوم صغير يناسب وقتك.',en:'A new, small lesson every day that fits your schedule.'},
 data_h:{ar:'داتا للتمرين من Kaggle',en:'Practice datasets from Kaggle'},data_n:{ar:'مسار مبيرفعش الداتا. بتحمّلها بنفسك من Kaggle وبتراجع الترخيص في صفحتها.',en:'Masar does not host the data. You download it from Kaggle and check the license on its page.'},
 faq_h:{ar:'أسئلة شائعة',en:'FAQ'},
 q1:{ar:'هل المنصة مجانية فعلًا؟',en:'Is it really free?'},a1:{ar:'أيوه. من غير حساب ومن غير دفع.',en:'Yes. No account and no payment.'},
 q2:{ar:'هل الشهادة معتمدة؟',en:'Is the certificate accredited?'},a2:{ar:'لا. هي شهادة إتمام ذاتية من مسار، مش معتمدة رسميًا.',en:'No. It is a self-issued completion certificate from Masar, not officially accredited.'},
 q3:{ar:'فين بيتحفظ تقدمي؟',en:'Where is my progress saved?'},a3:{ar:'على متصفحك بس. لو مسحت بيانات المتصفح هيضيع.',en:'Only in your browser. Clearing browser data removes it.'},
 q4:{ar:'المساعد الذكي بيحفظ أسئلتي؟',en:'Does the AI helper store my questions?'},a4:{ar:'سؤالك بيتبعت لخدمة Cloudflare Workers AI عشان تاخد رد، ومحدش غيرك بيشوفه. المحادثة بتتحفظ في متصفحك إنت بس عشان تقدر ترجع لها، وممكن تمسحها من زرار المحادثات. متكتبش بيانات شخصية أو بيانات عملاء.',en:'Your question is sent to Cloudflare Workers AI to get a reply, and nobody else sees it. The chat is saved in your browser only so you can come back to it, and you can delete it from the Chats button. Do not include personal or customer data.'},
 q5:{ar:'مين اللي عمل المنصة؟',en:'Who made Masar?'},a5:{ar:'خالد سامي. تقدر تتواصل معاه من صفحة تواصل معنا.',en:'Khalid Samy. You can reach him from the Contact page.'},
 ct_h:{ar:'تواصل معنا',en:'Contact us'},ct_d:{ar:'عندك اقتراح أو لقيت غلطة في درس؟ تواصل مع خالد سامي من صفحته على GitHub، وهتلاقي هناك طرق التواصل.',en:'Have a suggestion or found a mistake in a lesson? Reach Khalid Samy through his GitHub profile, where you will find ways to contact him.'},ct_b:{ar:'افتح صفحة خالد على GitHub',en:"Open Khalid's GitHub profile"},
 pv_h:{ar:'الخصوصية',en:'Privacy'},pv_l:{ar:['مسار مفيهوش تسجيل ومبنطلبش اسمك أو إيميلك.','تقدمك واسمك على الشهادة بيتحفظوا في متصفحك بس (localStorage) وممكن تمسحهم في أي وقت.','المساعد الذكي بيبعت سؤالك مع اسم الدرس لخدمة Cloudflare Workers AI عشان يرد عليك. المحادثة بتتحفظ في متصفحك (localStorage) عشان تقدر ترجع لها وتنظمها، وممكن تمسحها من زرار المحادثات أو بمسح بيانات المتصفح. بنعد بس كام سؤال اتسأل في اليوم.','لينكات الفيديوهات والمصادر بتفتح مواقع خارجية ليها سياساتها.'],en:['Masar has no sign up and does not ask for your name or email.','Your progress and the name on your certificate are saved in your browser only (localStorage). You can clear them any time.','The AI helper sends your question and the lesson name to Cloudflare Workers AI to get a reply. The chat is saved in your browser (localStorage) so you can come back to it and organize it, and you can delete it from the Chats button or by clearing browser data. It only counts how many questions were asked per day.','Video and source links open external sites with their own policies.']},
 aicpl:{ar:'انسخ لينك الفيديو',en:'Copy video link'},ainew:{ar:'شات جديد',en:'New chat'},aihist:{ar:'المحادثات',en:'Chats'},ainohist:{ar:'مفيش محادثات محفوظة لسه',en:'No saved chats yet'},aidel:{ar:'امسح المحادثة',en:'Delete chat'},aidelc:{ar:'تمسح المحادثة دي؟ مش هترجع تاني.',en:'Delete this chat? This cannot be undone.'},
 lsn_open:{ar:'افتح الدورة',en:'Open course'},
 lock:{ar:"خلّص الدروس المتاحة الأول",en:"Finish the available lessons first"}
};
function t(k){return T[k][S.lang]}function L(o){return o[S.lang]}
function save(){localStorage.setItem('m_prog',JSON.stringify(P))}
function apply(){var h=document.documentElement;h.lang=S.lang;h.dir=S.lang=='ar'?'rtl':'ltr';h.dataset.theme=S.theme;
 document.getElementById('brandName').textContent=t('name');document.getElementById('langBtn').textContent=S.lang=='ar'?'EN':'عربي';
 document.getElementById('foot').innerHTML='<div>'+t('copyr')+'</div><div class="fl"><a href="#/contact">'+t('nav_contact')+'</a> · <a href="#/privacy">'+t('nav_priv')+'</a></div>';var nv=document.getElementById('mainNav');if(nv)nv.innerHTML='<a href="#/">'+t('nav_home')+'</a><a href="#/course">'+t('nav_course')+'</a><a href="#/me">'+t('nav_me')+'</a><a href="#/contact">'+t('nav_contact')+'</a>';document.title=t('name')}
function esc(s){return s.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
function ready(){return C.lessons.filter(function(l){return l.ready})}
function pct(){var r=ready();var d=r.filter(function(l){return P.done[l.id]}).length;return Math.round(100*d/r.length)}
function course(){var first=ready().find(function(l){return !P.done[l.id]})||ready()[0];
 var h='<section class="hero"><h1>'+esc(L(C.title))+'</h1><p>'+esc(L(C.sub))+'</p><div class="meta"><span>'+t('free')+'</span><span>'+t('nosign')+'</span><span>'+C.lessons.length+' '+(S.lang=='ar'?'دروس':'lessons')+'</span></div>'+
 '<div class="bar"><i style="width:'+pct()+'%"></i></div><p style="margin:8px 0 18px;font-size:14px">'+t('prog')+': '+pct()+'%</p><a class="btn" href="#/l/'+first.id+'">'+(pct()?t('cont'):t('start'))+'</a></section><h2>'+t('lessons')+'</h2><div class="list">';
 C.lessons.forEach(function(l,i){var on=l.ready;h+='<a class="row '+(P.done[l.id]?'done ':'')+(on?'':'off')+'" '+(on?'href="#/l/'+l.id+'"':'')+'><span class="num">'+(P.done[l.id]?'✓':i+1)+'</span><span><b>'+esc(L(l.title))+'</b><small>'+l.mins+' '+t('min')+'</small></span><span class="tag">'+(on?(P.done[l.id]?t('done'):''):t('soon'))+'</span></a>'});
 h+='</div><p style="margin-top:24px"><a class="btn alt" href="#/cert">'+t('cert')+'</a></p>';return h}
function lesson(id){var l=C.lessons.find(function(x){return x.id==id});if(!l||!l.ready)return course();
 var h='<article class="lesson"><small>'+l.mins+' '+t('min')+'</small><h1>'+esc(L(l.title))+'</h1>';
 L(l.body).forEach(function(b){if(b[0]=='h')h+='<h2>'+esc(b[1])+'</h2>';else if(b[0]=='p')h+='<p>'+esc(b[1])+'</p>';else if(b[0]=='note')h+='<p class="note">'+esc(b[1])+'</p>';else h+='<ol>'+b[1].map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ol>'});
 if(l.videos&&l.videos.length){h+='<h2>'+t('vid')+'</h2><div class="list">'+l.videos.map(function(v){return '<div class="row"><span class="num">'+(v.lang=='ar'?'ع':'EN')+'</span><span><b>'+(v.url?'<a href="'+v.url+'" target="_blank" rel="noopener" style="color:inherit">'+esc(v.title)+'</a>':'...')+'</b><small>'+esc(L(v.note))+'</small></span><span class="tag">'+(v.checked?t('vch'):t('vcn'))+'</span></div>'}).join('')+'</div>'}
 h+='<div class="ex"><b>'+t('ex')+':</b> '+esc(L(l.exercise))+'</div><h2>'+t('quiz')+'</h2><div id="quiz"></div><div id="score"></div>';
 h+='<h2>'+t('src')+'</h2><ul>'+l.sources.map(function(x){return'<li><a href="'+x.url+'" target="_blank" rel="noopener" style="color:var(--teal)">'+esc(L(x.t))+'</a></li>'}).join('')+'</ul>';
 h+='<div class="nav noprint"><a class="btn alt" href="#/course">'+t('back')+'</a><button class="btn" id="doneBtn">'+(P.done[l.id]?'✓ ':'')+t('mark')+'</button></div></article>';
 setTimeout(function(){quiz(l)},0);return h}
function quiz(l){var el=document.getElementById('quiz'),ok=0,n=0;
 l.quiz.forEach(function(q){var d=document.createElement('div');d.className='q';d.innerHTML='<b>'+esc(L(q.q))+'</b>';
  L(q.o).forEach(function(o,i){var b=document.createElement('button');b.className='opt';b.textContent=o;b.onclick=function(){if(d.dataset.a)return;d.dataset.a=1;n++;
   var bs=d.querySelectorAll('.opt');bs[q.a].classList.add('good');if(i==q.a)ok++;else b.classList.add('bad');
   var e=document.createElement('div');e.className='exp';e.textContent=L(q.e);d.appendChild(e);
   if(n==l.quiz.length){P.q=P.q||{};P.q[l.id]={ok:ok,n:n};save();document.getElementById('score').innerHTML='<p><b>'+t('score')+': '+ok+'/'+n+'</b></p>'}};d.appendChild(b)});el.appendChild(d)});
 document.getElementById('doneBtn').onclick=function(){P.done[l.id]=1;save();location.hash='#/course'}}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).toUpperCase().padStart(8,'0').slice(0,6)}
function certSVG(){var pts=[],n=32,cx=0,cy=0,R1=50,R2=44;for(var k=0;k<n*2;k++){var r=k%2?R2:R1,an=Math.PI*k/n;pts.push((cx+r*Math.cos(an)).toFixed(2)+','+(cy+r*Math.sin(an)).toFixed(2))}
 var corner='<g fill="none" stroke="#b9822a" stroke-width=".35"><path d="M0 0 Q14 0 14 14 Q0 14 0 0Z"/><path d="M0 0 Q9 0 9 9 Q0 9 0 0Z"/><circle cx="4.5" cy="4.5" r="1.1" fill="#b9822a"/><path d="M16 0 H30 M0 16 V30" /><path d="M18 2 H26 M2 18 V26"/></g>';
 var c4='<g transform="translate(10 10)">'+corner+'</g><g transform="translate(287 10) scale(-1 1)">'+corner+'</g><g transform="translate(10 200) scale(1 -1)">'+corner+'</g><g transform="translate(287 200) scale(-1 -1)">'+corner+'</g>';
 var lines='';for(var q=0;q<60;q++){var x=45+q*3.45;lines+='<circle cx="'+x.toFixed(1)+'" cy="10" r=".45" fill="#b9822a"/><circle cx="'+x.toFixed(1)+'" cy="200" r=".45" fill="#b9822a"/>'}
 return '<svg class="cbg" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4d58a"/><stop offset=".5" stop-color="#c8923a"/><stop offset="1" stop-color="#8f5f17"/></linearGradient><pattern id="pt" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 L3 0 L6 3 L3 6Z" fill="none" stroke="#0f6b63" stroke-opacity=".06" stroke-width=".3"/></pattern></defs>'+
 '<rect width="297" height="210" fill="#fffdf6"/><rect width="297" height="210" fill="url(#pt)"/>'+
 '<rect x="6" y="6" width="285" height="198" fill="none" stroke="#0f6b63" stroke-width="2.2"/><rect x="9" y="9" width="279" height="192" fill="none" stroke="#b9822a" stroke-width=".6"/><rect x="11.5" y="11.5" width="274" height="187" fill="none" stroke="#0f6b63" stroke-width=".3"/>'+c4+lines+
 '<g transform="translate(148.5 158)"><path d="M-9 14 L-13 33 L-7 29 L-3 35 L1 16Z" fill="#0a4a45"/><path d="M9 14 L13 33 L7 29 L3 35 L-1 16Z" fill="#0f6b63"/><polygon points="'+pts.join(' ')+'" transform="scale(.42)" fill="url(#gd)"/><circle r="17.5" fill="none" stroke="#fff6d8" stroke-width=".5"/><circle r="15" fill="#0f6b63"/><circle r="13.4" fill="none" stroke="#f4d58a" stroke-width=".4"/><text y="3.2" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f4d58a" font-family="Georgia,serif">م</text><text y="10" text-anchor="middle" font-size="3" letter-spacing=".5" fill="#f4d58a" font-family="Georgia,serif">MASAR</text></g></svg>'}
function todayKey(d){d=d||new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function addTime(sec){P.act=P.act||{};var k=todayKey();P.act[k]=(P.act[k]||0)+sec;save()}
function streakDays(){P.act=P.act||{};var d=new Date();if(!P.act[todayKey(d)])d.setDate(d.getDate()-1);var n=0;while(P.act[todayKey(d)]&&n<2000){n++;d.setDate(d.getDate()-1)}return n}
function totalMins(){P.act=P.act||{};var s=0;for(var k in P.act)s+=P.act[k];return Math.round(s/60)}
function quizAcc(){P.q=P.q||{};var ok=0,n=0;for(var k in P.q){ok+=P.q[k].ok;n+=P.q[k].n}return n?Math.round(100*ok/n):null}
function xp(){var r=ready(),d=r.filter(function(l){return P.done[l.id]}).length;P.q=P.q||{};var q=0;for(var k in P.q)q+=P.q[k].ok;return d*100+q*10+streakDays()*5}
function lvl(){var x=xp();return {n:1+Math.floor(x/300),cur:x%300,need:300}}
function ringSVG(p){var r=34,c=2*Math.PI*r;return '<svg class="ring" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true"><circle cx="40" cy="40" r="'+r+'" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="40" cy="40" r="'+r+'" fill="none" stroke="var(--teal)" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+(c*(100-p)/100).toFixed(1)+'" transform="rotate(-90 40 40)"/><text x="40" y="46" text-anchor="middle" font-size="17" font-weight="700" fill="var(--ink)">'+p+'%</text></svg>'}
function heat(){P.act=P.act||{};var out=[],d=new Date();d.setDate(d.getDate()-83);
 for(var i=0;i<84;i++){var k=todayKey(d),m=(P.act[k]||0)/60,v=m<=0?0:(m<10?1:(m<25?2:(m<45?3:4)));
  out.push('<i class="hm v'+v+'" title="'+k+' · '+Math.round(m)+' '+t('min')+'"></i>');d.setDate(d.getDate()+1)}
 return '<div class="hmg" aria-label="'+t('me_act')+'">'+out.join('')+'</div>'}
function skillsHTML(){P.q=P.q||{};return ready().map(function(l){var q=P.q[l.id],p=q?Math.round(100*q.ok/q.n):(P.done[l.id]?100:0);
 var lab=q?(q.ok+'/'+q.n):(P.done[l.id]?t('me_doneonly'):t('me_none'));
 return '<div class="skl"><div class="skh"><b>'+esc(L(l.title))+'</b><small>'+lab+'</small></div><div class="skb"><span style="width:'+p+'%"></span></div></div>'}).join('')}
function badgesHTML(){var r=ready(),d=r.filter(function(l){return P.done[l.id]}).length;P.q=P.q||{};var perfect=false;
 for(var k in P.q)if(P.q[k].n>0&&P.q[k].ok==P.q[k].n)perfect=true;
 var st=streakDays(),all=(r.length>0&&d==r.length);
 return [[t('b1'),d>=1],[t('b2'),d>=3],[t('b3'),perfect],[t('b4'),st>=3],[t('b5'),st>=7],[t('b6'),all]]
  .map(function(x){return '<span class="bdg'+(x[1]?' on':'')+'">'+esc(x[0])+'</span>'}).join('')}
function me(){var r=ready(),d=r.filter(function(l){return P.done[l.id]}).length,p=pct(),L2=lvl(),st=streakDays(),acc=quizAcc();
 var nx=r.find(function(l){return !P.done[l.id]}),nm=(P.name||'').trim(),ini=nm?nm.slice(0,1).toUpperCase():'م';
 var h='<section class="mehero"><div class="meav">'+esc(ini)+'</div><div class="mei"><input id="meName" class="menin" placeholder="'+t('me_name')+'" value="'+esc(P.name||'')+'" maxlength="24" aria-label="'+t('me_name')+'"><div class="memeta"><span class="pill2">'+t('me_lvl')+' '+L2.n+'</span><span class="pill2">'+xp()+' '+t('me_xp')+'</span>'+(st?'<span class="pill2 fire">'+st+' '+t('me_streak')+'</span>':'')+'</div><div class="mebar"><span style="width:'+Math.round(100*L2.cur/L2.need)+'%"></span></div><small class="memut">'+L2.cur+' / '+L2.need+' '+t('me_xp')+'</small></div><div class="mering">'+ringSVG(p)+'<small>'+t('me_cert')+'</small></div></section>';
 h+='<section class="mestats"><div class="mstat"><b>'+d+'/'+r.length+'</b><small>'+t('me_lessons')+'</small></div><div class="mstat"><b>'+totalMins()+'</b><small>'+t('me_mins')+'</small></div><div class="mstat"><b>'+(acc===null?'—':acc+'%')+'</b><small>'+t('me_acc')+'</small></div><div class="mstat"><b>'+st+'</b><small>'+t('me_streak')+'</small></div></section>';
 h+='<h2 class="sh">'+t('me_skills')+'</h2><div class="skls">'+skillsHTML()+'</div>';
 h+='<h2 class="sh">'+t('me_act')+'</h2>'+(totalMins()?heat():'<p class="exp">'+t('me_nodata')+'</p>');
 h+='<h2 class="sh">'+t('me_badges')+'</h2><div class="bdgs">'+badgesHTML()+'</div>';
 h+='<h2 class="sh">'+t('me_next')+'</h2>'+(nx?'<a class="ccard" href="#/l/'+nx.id+'"><div><b>'+esc(L(nx.title))+'</b><small>'+esc(L(nx.goal||nx.title))+'</small></div><span class="btn">'+t('me_go')+'</span></a>':'<a class="ccard" href="#/cert"><div><b>'+t('cert')+'</b></div><span class="btn">'+t('cert')+'</span></a>');
 setTimeout(function(){var i=document.getElementById('meName');if(i){i.oninput=function(){P.name=i.value;save()};i.onblur=function(){P.name=i.value;save();var v=(P.name||'').trim(),a=document.querySelector('.meav');if(a)a.textContent=v?v.slice(0,1).toUpperCase():'م'}}},0);
 return h}
function certHTML(){var ar=S.lang=='ar',nm=P.name||'..........',id='MSR-'+P.certDate.replace(/-/g,'')+'-'+hash((P.name||'')+P.certDate+C.id),d=new Date(P.certDate+'T12:00:00');
 var ds=d.toLocaleDateString(ar?'ar-EG':'en-GB',{year:'numeric',month:'long',day:'numeric'});
 return '<div class="certpage" dir="'+(ar?'rtl':'ltr')+'" lang="'+S.lang+'">'+certSVG()+'<div class="ctext"><div class="c1">'+(ar?'مسار':'MASAR')+' · '+(ar?'Masar':'مسار')+'</div><div class="c2">'+(ar?'شهادة إتمام':'Certificate of Completion')+'</div><div class="c3">'+t('certTxt')+'</div><div class="c4">'+esc(nm)+'</div><div class="c3">'+t('certDone')+'</div><div class="c5">'+esc(L(C.title))+'</div>'+
 '<div class="csig"><div><i></i><span>'+(ar?'توقيع المتعلم':'Learner signature')+'</span></div><div class="cspace"></div><div><b>'+ds+'</b><i></i><span>'+(ar?'التاريخ':'Date')+'</span></div></div>'+
 '<div class="cid">'+(ar?'رقم الشهادة':'Certificate ID')+': '+id+' · '+t('disc')+'</div></div></div>'}
function cert(){var r=ready(),all=r.every(function(l){return P.done[l.id]});
 if(!all)return'<p class="note">'+t('lock')+'</p><a class="btn" href="#/course">'+t('back')+'</a>';
 if(!P.certDate){P.certDate=new Date().toISOString().slice(0,10);save()}
 setTimeout(function(){var i=document.getElementById('nm');if(i)i.oninput=function(){P.name=i.value;save();document.getElementById('certWrap').innerHTML=certHTML()}},0);
 return'<div class="noprint"><p><input class="nmin" id="nm" placeholder="'+t('nm')+'" value="'+esc(P.name)+'"></p></div><div id="certWrap" class="certwrap">'+certHTML()+'</div><p class="noprint"><button class="btn" onclick="window.print()">'+t('print')+'</button></p>'}

var AIH=[];
function aiPrompt(l,q){return 'I am a beginner learning Excel data analysis. Lesson: '+l.title.en+'. Explain simply, in '+(S.lang=='ar'?'Egyptian Arabic':'English')+', step by step with a small example. My question: '+q}
function widget(l){var old=document.getElementById('aiW');if(old)old.remove();if(!l)return;
 var ROBOT='<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><line x1="16" y1="3.5" x2="16" y2="8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="3" r="1.8" fill="currentColor"/><rect x="5" y="8" width="22" height="17" rx="6" fill="currentColor"/><rect x="2" y="14" width="3" height="6" rx="1.5" fill="currentColor"/><rect x="27" y="14" width="3" height="6" rx="1.5" fill="currentColor"/><circle cx="11.5" cy="15.5" r="2.6" fill="var(--rb,#0f6b63)"/><circle cx="20.5" cy="15.5" r="2.6" fill="var(--rb,#0f6b63)"/><path d="M11 21 Q16 24 21 21" stroke="var(--rb,#0f6b63)" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
 var w=document.createElement('div');w.id='aiW';
 w.innerHTML='<button id="aiFab" class="aifab" aria-label="'+t('aiopen')+'" title="'+t('aiopen')+'">'+ROBOT+'</button><section id="aiWin" class="aiwin" hidden role="dialog" aria-label="'+t('aibot')+'"><header><span class="aiav">'+ROBOT+'</span><b>'+t('aibot')+'</b><small>'+esc(L(l.title))+'</small><button id="aiNew" class="aihb" type="button" aria-label="'+t('ainew')+'" title="'+t('ainew')+'"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><button id="aiHistBtn" class="aihb" type="button" aria-label="'+t('aihist')+'" title="'+t('aihist')+'"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><button id="aiX" aria-label="'+t('aiclose')+'">×</button></header><div id="aiMsgs" class="aimsgs" aria-live="polite"></div><div id="aiHist" class="aihist" hidden></div><p class="aiwarn">'+t('aiwarn')+'</p><form id="aiForm"><textarea id="aiIn" rows="1" maxlength="500" placeholder="'+t('askph')+'"></textarea><button class="aisend" type="submit" aria-label="'+t('aisend')+'"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 11.5 21 3l-5.5 18-3.5-7.5z" fill="currentColor"/></svg></button></form></section>';
 document.body.appendChild(w);
 var win=document.getElementById('aiWin'),msgs=document.getElementById('aiMsgs'),inp=document.getElementById('aiIn'),busy=false;
 var HKEY='m_ai_chats_v1',H={c:[],a:null};
 try{var h0=JSON.parse(localStorage.getItem(HKEY)||'null');if(h0&&Object.prototype.toString.call(h0.c)=='[object Array]')H=h0}catch(e){}
 function saveH(){try{localStorage.setItem(HKEY,JSON.stringify(H))}catch(e){if(H.c.length>3){H.c=H.c.slice(0,3);try{localStorage.setItem(HKEY,JSON.stringify(H))}catch(e2){}}}}
 function curChat(){for(var i=0;i<H.c.length;i++)if(H.c[i].id===H.a)return H.c[i];return null}
 function ensure(){var c=curChat();if(!c){c={id:'c'+Date.now().toString(36),lid:l.id,ts:Date.now(),m:[]};H.c.unshift(c);H.a=c.id}return c}
 function push(e){var c=ensure();c.m.push(e);c.ts=Date.now();if(c.m.length>40)c.m=c.m.slice(-40);if(H.c.length>20)H.c=H.c.slice(0,20);saveH()}
 function renderChat(){msgs.innerHTML='';var c=curChat();if(!c||!c.m.length){add('bot',t('aihi'));return}c.m.forEach(function(e){if(e[0]=='me')add('me',e[1]);else addBot(e[1],e[2])})}
 function buildHist(){var el=document.getElementById('aiHist');if(!el)return;el.innerHTML='';var hs=H.c.filter(function(c){return c.m.length});
  if(!hs.length){el.innerHTML='<p class="aihempty">'+t('ainohist')+'</p>';return}
  hs.forEach(function(c){var row=document.createElement('div');row.className='aihrow';
   var b=document.createElement('button');b.type='button';b.className='aihopen';
   var fm=c.m.filter(function(e){return e[0]=='me'})[0];var first=fm?fm[1]:t('ainew');
   var les=C.lessons.filter(function(x){return x.id==c.lid})[0];
   var b1=document.createElement('b');b1.textContent=first.slice(0,48);var sm=document.createElement('small');
   sm.textContent=(les?L(les.title):'')+' · '+new Date(c.ts).toLocaleDateString(S.lang=='ar'?'ar-EG':'en-GB');
   b.appendChild(b1);b.appendChild(sm);
   b.onclick=function(){H.a=c.id;saveH();renderChat();el.hidden=true};
   var d=document.createElement('button');d.type='button';d.className='aihdel';d.textContent='✕';d.setAttribute('aria-label',t('aidel'));
   d.onclick=function(){if(!confirm(t('aidelc')))return;var was=H.a==c.id;H.c=H.c.filter(function(x){return x.id!=c.id});if(was)H.a=H.c.length?H.c[0].id:null;saveH();buildHist();if(was)renderChat()};
   row.appendChild(b);row.appendChild(d);el.appendChild(row)})}
 function add(cls,txt){var d=document.createElement('div');d.className='aim '+cls;if(cls=='bot'&&txt.indexOf('**')>-1){txt.replace(/\n{3,}/g,'\n\n').split('**').forEach(function(seg,i){if(!seg)return;if(i%2){var b=document.createElement('b');b.textContent=seg;d.appendChild(b)}else d.appendChild(document.createTextNode(seg))})}else d.textContent=txt;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;return d}

function ytId(u){var m=String(u).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);return m?m[1]:null}
function vidTitle(u){var ls=(window.COURSE&&window.COURSE.lessons)||[];for(var i=0;i<ls.length;i++){var v=ls[i].videos||[];for(var j=0;j<v.length;j++){if(v[j].url===u)return v[j].title}}return null}
function addVid(url,ttl){var id=ytId(url);if(!id)return;
 var wrap=document.createElement('div');wrap.className='aivw';
 var a=document.createElement('a');a.className='aivid';a.href=url;a.target='_blank';a.rel='noopener';
 var im=document.createElement('img');im.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';im.alt='';im.loading='lazy';a.appendChild(im);
 var pl=document.createElement('span');pl.className='aivp';pl.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';a.appendChild(pl);
 var sp=document.createElement('span');sp.className='aividt';sp.textContent=(ttl||vidTitle(url)||'YouTube');a.appendChild(sp);
 var c=document.createElement('button');c.type='button';c.className='aivc';c.textContent=t('aicpl');
 c.onclick=function(){var done=function(){c.textContent=t('copied');setTimeout(function(){c.textContent=t('aicpl')},1800)};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(done,function(){window.open(url,'_blank')})}else{window.open(url,'_blank')}};
 wrap.appendChild(a);wrap.appendChild(c);msgs.appendChild(wrap);msgs.scrollTop=msgs.scrollHeight}
function addBot(txt,vids){var urls=(String(txt).match(/https?:\/\/[^\s)]+/g)||[]).filter(function(u){return ytId(u)});var clean=String(txt);urls.forEach(function(u){clean=clean.split(u).join('')});clean=clean.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();add('bot',clean);if(vids&&vids.length){vids.forEach(function(v){addVid(v.url,v.title)})}else{urls.forEach(function(u){addVid(u)})}}
 function fb(q){var d=document.createElement('div');d.className='aim bot';var pr=aiPrompt(l,q);
  var c=document.createElement('button');c.type='button';c.className='aib';c.textContent=t('aicopy');c.onclick=function(){(navigator.clipboard?navigator.clipboard.writeText(pr):Promise.reject()).then(function(){c.textContent=t('copied')},function(){prompt('',pr)})};
  d.appendChild(c);[['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/']].forEach(function(x){var a=document.createElement('a');a.className='aib';a.target='_blank';a.rel='noopener';a.href=x[1];a.textContent=x[0];d.appendChild(a)});msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight}
 function open(o){win.hidden=!o;document.getElementById('aiFab').style.display=o?'none':'';if(o){if(!msgs.children.length)renderChat();var hb=document.getElementById('aiHist');if(hb)hb.hidden=true;setTimeout(function(){inp.focus()},50)}}
 document.getElementById('aiNew').onclick=function(){var c=curChat();if(!c||c.m.length){var n={id:'c'+Date.now().toString(36),lid:l.id,ts:Date.now(),m:[]};H.c.unshift(n);H.a=n.id;saveH()}renderChat();var hb=document.getElementById('aiHist');if(hb)hb.hidden=true;inp.focus()};
 document.getElementById('aiHistBtn').onclick=function(){var el=document.getElementById('aiHist');if(el.hidden){buildHist();el.hidden=false}else el.hidden=true};
 document.getElementById('aiFab').onclick=function(){open(true)};document.getElementById('aiX').onclick=function(){open(false)};
 document.addEventListener('keydown',function(e){if(e.key=='Escape'&&!win.hidden)open(false)});
 inp.onkeydown=function(e){if(e.key=='Enter'&&!e.shiftKey){e.preventDefault();document.getElementById('aiForm').requestSubmit()}};
 document.getElementById('aiForm').onsubmit=function(e){e.preventDefault();var q=inp.value.trim().slice(0,500);if(!q||busy)return;inp.value='';add('me',q);push(['me',q]);
  if(!window.MASAR_AI){add('bot',t('aioff'));push(['bot',t('aioff')]);fb(q);return}
  busy=true;var ty=document.createElement('div');ty.className='aim bot typing';ty.setAttribute('aria-label',t('aiwait'));ty.innerHTML='<i></i><i></i><i></i>';msgs.appendChild(ty);msgs.scrollTop=msgs.scrollHeight;
  fetch(window.MASAR_AI,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,lang:S.lang,lesson:l.id})}).then(function(r){return r.json().then(function(j){return{s:r.status,j:j}})}).then(function(x){ty.remove();busy=false;if(x.s==200){addBot(x.j.answer,x.j.videos);push(['bot',x.j.answer,x.j.videos||null])}else{var m=x.j.error=='daily_limit'?t('ailim'):t('aierr');add('bot',m);push(['bot',m]);fb(q)}}).catch(function(){ty.remove();busy=false;var m=t('aierr');add('bot',m);push(['bot',m]);fb(q)})}}

function landing(){var first=ready().find(function(l){return !P.done[l.id]})||ready()[0],ar=S.lang=='ar';
 var h='<section class="lhero"><div class="lh1"><span class="pill">'+t('free')+' · '+t('nosign')+'</span><h1>'+t('h_t')+'</h1><p>'+t('h_s')+'</p><p><a class="btn" href="#/l/'+first.id+'">'+(pct()?t('cont'):t('start'))+'</a> <a class="btn alt" href="#/course">'+t('h_cta2')+'</a></p></div>'+
 '<div class="lh2" aria-hidden="true"><svg viewBox="0 0 320 240" width="100%"><rect x="10" y="14" width="300" height="212" rx="14" fill="var(--card)" stroke="var(--line)" stroke-width="2"/><rect x="10" y="14" width="300" height="30" rx="14" fill="var(--teal)"/><rect x="10" y="30" width="300" height="14" fill="var(--teal)"/><circle cx="28" cy="29" r="4" fill="#fff" opacity=".8"/><circle cx="42" cy="29" r="4" fill="#fff" opacity=".6"/><circle cx="56" cy="29" r="4" fill="#fff" opacity=".4"/>'+
 [0,1,2,3,4].map(function(r){return [0,1,2,3].map(function(c){return '<rect x="'+(26+c*68)+'" y="'+(58+r*28)+'" width="60" height="22" rx="4" fill="'+(r==0?'var(--gold)':(c==0?'var(--teal)':'var(--bg)'))+'" opacity="'+(r==0?1:(c==0?.35:1))+'" stroke="var(--line)"/>'}).join('')}).join('')+
 '<g transform="translate(236 168)"><rect width="64" height="48" rx="10" fill="var(--teal2)"/><path d="M14 36 L24 22 L34 30 L50 12" stroke="var(--gold)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg></div></section>'+
 '<section class="stats">'+['st1','st2','st3','st4'].map(function(k){return '<div>'+t(k)+'</div>'}).join('')+'</section>'+
 '<h2 class="sh">'+t('how_h')+'</h2><div class="grid3">'+[1,2,3].map(function(i){return '<div class="card"><span class="num">'+i+'</span><h3>'+t('how'+i+'t')+'</h3><p>'+t('how'+i+'d')+'</p></div>'}).join('')+'</div>'+
 '<h2 class="sh">'+t('crs_h')+'</h2><a class="ccard" href="#/course"><div><b>'+esc(L(C.title))+'</b><small>'+esc(L(C.sub))+'</small><small>'+ready().length+' '+(ar?'درس متاح':'lesson(s) available')+' · '+C.lessons.length+' '+(ar?'في الخطة':'planned')+'</small></div><span class="btn">'+t('lsn_open')+'</span></a><p class="exp">'+t('crs_more')+'</p>'+
 '<h2 class="sh">'+t('why_h')+'</h2><div class="grid2">'+[1,2,3,4].map(function(i){return '<div class="card"><h3>'+t('w'+i+'t')+'</h3><p>'+t('w'+i+'d')+'</p></div>'}).join('')+'</div>'+
 '<h2 class="sh">'+t('data_h')+'</h2><p class="exp">'+t('data_n')+'</p><div class="list">'+C.datasets.map(function(d){return '<a class="row" target="_blank" rel="noopener" href="'+d.url+'"><span class="num">K</span><span><b>'+esc(d.name)+'</b><small>'+esc(L(d.why))+'</small></span><span class="tag">'+esc(d.lic)+'</span></a>'}).join('')+'</div>'+
 '<h2 class="sh">'+t('faq_h')+'</h2><div class="faq">'+[1,2,3,4,5].map(function(i){return '<details><summary>'+t('q'+i)+'</summary><p>'+t('a'+i)+'</p></details>'}).join('')+'</div>';
 return h}
function contact(){return '<article class="lesson"><h1>'+t('ct_h')+'</h1><p>'+t('ct_d')+'</p><p><a class="btn" target="_blank" rel="noopener" href="https://github.com/khalidsamy">'+t('ct_b')+'</a></p></article>'}
function privacy(){return '<article class="lesson"><h1>'+t('pv_h')+'</h1><ul>'+L(T.pv_l).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></article>'}
function route(){var h=location.hash||'#/',a=document.getElementById('app'),m;
 if(m=h.match(/^#\/l\/(\w+)/))a.innerHTML=lesson(m[1]);else if(h=='#/cert'){a.innerHTML=cert()}else if(h=='#/course')a.innerHTML=course();else if(h=='#/contact')a.innerHTML=contact();else if(h=='#/privacy')a.innerHTML=privacy();else if(h=='#/me')a.innerHTML=me();else a.innerHTML=landing();
 apply();window.scrollTo(0,0);var mm=h.match(/^#\/l\/(\w+)/),ll=mm&&C.lessons.find(function(x){return x.id==mm[1]&&x.ready});if(window.__mt)clearInterval(window.__mt);window.__mt=null;if(ll)window.__mt=setInterval(function(){addTime(15)},15000);widget(ll||null)}
document.getElementById('langBtn').onclick=function(){S.lang=S.lang=='ar'?'en':'ar';localStorage.setItem('m_lang',S.lang);route()};
document.getElementById('themeBtn').onclick=function(){S.theme=S.theme=='light'?'dark':'light';localStorage.setItem('m_theme',S.theme);apply()};
window.onhashchange=route;route();
})();
