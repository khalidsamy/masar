import type { Block, Lang } from '../../types';

const body: Record<Lang, Block[]> = {
       ar:[
        ["note","الدرس ده 3 دقايق. محتاجه قبل أي درس تاني، ومش لازم تعرف أي حاجة عن Excel."],
        ["h","هدف الدرس"],
        ["p","في آخر الدرس هتكون فتحت ملف في Excel، وعرفت فيه كام صف، ورتّبت الأسعار من الأعلى للأقل، وعرفت أغلى عطر في الملف. ده أول مكسب حقيقي ليك."],
        ["h","محتاج إيه؟"],
        ["ul",["جهاز فيه متصفح. الكمبيوتر أو اللابتوب أسهل من الموبايل في الدرس ده.","Excel للويب: محتاج حساب Microsoft مجاني (Hotmail أو Outlook). الحساب مجاني ومش بيطلب دفع.","بدائل من غير حساب: Google Sheets، أو LibreOffice Calc لو منزّل على جهازك. الخطوات قريبة، بس الأزرار وأسماء القوائم مختلفة، والدورة مشروحة على Excel للويب.","ملف التدريب: lesson0-sample.xlsx في كارت آخر الدرس."]],
        ["h","الخطوة 1: نزّل الملف"],
        ["p","اضغط حمّل الملف من هنا تحت. الملف 20 صف بس، وبياناته مصطنعة معمولة للتدريب، مش داتا حقيقية."],
        ["h","الخطوة 2: افتحه في Excel للويب"],
        ["ol",["افتح onedrive.com من المتصفح وسجّل دخول بحساب Microsoft المجاني.","اضغط Upload واختار ملف lesson0-sample.xlsx من جهازك.","بعد ما يترفع، اضغط عليه مرتين، وهيفتح في Excel للويب."]],
        ["h","الخطوة 3: اعرف فيه كام صف"],
        ["p","دوس على أي خلية في الداتا. على شمال شريط الصيغة فوق فيه خانة الاسم (Name Box) بتوريك عنوان الخلية اللي مختارها، زي A1. اختار آخر خلية في الداتا بالماوس، وهتشوف رقم الصف في خانة الاسم. آخر صف في الملف ده 21، وأول صف عناوين الأعمدة، يعني 20 صف داتا."],
        ["h","الخطوة 4: رتّب السعر من الأعلى للأقل"],
        ["ol",["دوس على سهم الفلتر جنب اسم العمود price.","اختار Sort Largest to Smallest.","اضغط تأكيد/Apply أو OK حسب النسخة."]],
        ["h","أول مكسب"],
        ["p","أغلى عطر في الملف هو Layla Rose 30ml بسعر 187.50. لو مش أول صف بعد الترتيب، يبقى فيه خلية سعر متخزّنة كنص لخبطت الترتيب، وهنشوف إزاي نصلحها في درس التنضيف."],
        ["p","خلصت الخطوات دي؟ يبقى انت جاهز تبدأ الدرس الأول."],
        ["data",{title:"lesson0-sample.xlsx", downloadUrl:"/data/lesson0-sample.xlsx", downloadName:"lesson0-sample.xlsx", note:{ar:"ملف تدريب صغير: 20 صف و8 أعمدة، بيانات مصطنعة مش حقيقية، وفيه مشاكل متعمّدة هنتعلم نصلحها. مفيش فيه أي داتا حقيقية ولا بيانات أشخاص.", en:"A small training file: 20 rows and 8 columns, synthetic data, with planted problems we learn to fix. No real data and no personal data in it."}}]
       ],
       en:[
        ["note","This lesson takes 3 minutes. Do it before any other lesson, and you need no Excel knowledge."],
        ["h","Goal"],
        ["p","By the end you will have opened a file in Excel, found how many rows it has, sorted prices from highest to lowest, and named the most expensive perfume in the file. That is your first real win."],
        ["h","What you need"],
        ["ul",["A device with a browser. A computer or laptop is easier than a phone for this lesson.","Excel for the web: needs a free Microsoft account (Hotmail or Outlook). The account is free and asks for no payment.","No-account alternatives: Google Sheets, or LibreOffice Calc if it is installed on your machine. The steps are close, but the buttons and menu names differ, and this course is written for Excel for the web.","The training file: lesson0-sample.xlsx, in the card at the end of this lesson."]],
        ["h","Step 1: download the file"],
        ["p","Press the download link below. The file is only 20 rows, and its data is synthetic, made for practice. It is not real data."],
        ["h","Step 2: open it in Excel for the web"],
        ["ol",["Open onedrive.com in the browser and sign in with the free Microsoft account.","Press Upload and pick lesson0-sample.xlsx from your machine.","Once it uploads, open it and it opens in Excel for the web."]],
        ["h","Step 3: find how many rows"],
        ["p","Click any cell in the data. Above, to the left of the formula bar, the Name Box shows the address of the selected cell, like A1. Click the last cell of the data with the mouse and read the row number in the Name Box. The last row in this file is 21, and the first row is the column names, so there are 20 data rows."],
        ["h","Step 4: sort price from highest to lowest"],
        ["ol",["Click the filter arrow beside the price column name.","Choose Sort Largest to Smallest.","Press confirm/Apply or OK, depending on the version."]],
        ["h","First win"],
        ["p","The most expensive perfume in the file is Layla Rose 30ml at 187.50. If it is not the first row after sorting, then a price cell is stored as text and has thrown the sort off; we fix that in the cleaning lesson."],
        ["p","Done with these steps? You are ready for lesson one."],
        ["data",{title:"lesson0-sample.xlsx", downloadUrl:"/data/lesson0-sample.xlsx", downloadName:"lesson0-sample.xlsx", note:{ar:"ملف تدريب صغير: 20 صف و8 أعمدة، بيانات مصطنعة مش حقيقية، وفيه مشاكل متعمّدة هنتعلم نصلحها. مفيش فيه أي داتا حقيقية ولا بيانات أشخاص.", en:"A small training file: 20 rows and 8 columns, synthetic data, with planted problems we learn to fix. No real data and no personal data in it."}}]
       ]};

export default body;
