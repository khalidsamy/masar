import { esc } from './store.js';
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16).toUpperCase().padStart(8,'0').slice(0,6)}
function certSVG(){var pts=[],n=32,cx=0,cy=0,R1=50,R2=44;for(var k=0;k<n*2;k++){var r=k%2?R2:R1,an=Math.PI*k/n;pts.push((cx+r*Math.cos(an)).toFixed(2)+','+(cy+r*Math.sin(an)).toFixed(2))}
 var corner='<g fill="none" stroke="#b9822a" stroke-width=".35"><path d="M0 0 Q14 0 14 14 Q0 14 0 0Z"/><path d="M0 0 Q9 0 9 9 Q0 9 0 0Z"/><circle cx="4.5" cy="4.5" r="1.1" fill="#b9822a"/><path d="M16 0 H30 M0 16 V30" /><path d="M18 2 H26 M2 18 V26"/></g>';
 var c4='<g transform="translate(10 10)">'+corner+'</g><g transform="translate(287 10) scale(-1 1)">'+corner+'</g><g transform="translate(10 200) scale(1 -1)">'+corner+'</g><g transform="translate(287 200) scale(-1 -1)">'+corner+'</g>';
 var lines='';for(var q=0;q<60;q++){var x=45+q*3.45;lines+='<circle cx="'+x.toFixed(1)+'" cy="10" r=".45" fill="#b9822a"/><circle cx="'+x.toFixed(1)+'" cy="200" r=".45" fill="#b9822a"/>'}
 return '<svg class="cbg" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4d58a"/><stop offset=".5" stop-color="#c8923a"/><stop offset="1" stop-color="#8f5f17"/></linearGradient><pattern id="pt" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 L3 0 L6 3 L3 6Z" fill="none" stroke="#0f6b63" stroke-opacity=".06" stroke-width=".3"/></pattern></defs>'+
 '<rect width="297" height="210" fill="#fffdf6"/><rect width="297" height="210" fill="url(#pt)"/>'+
 '<rect x="6" y="6" width="285" height="198" fill="none" stroke="#0f6b63" stroke-width="2.2"/><rect x="9" y="9" width="279" height="192" fill="none" stroke="#b9822a" stroke-width=".6"/><rect x="11.5" y="11.5" width="274" height="187" fill="none" stroke="#0f6b63" stroke-width=".3"/>'+c4+lines+
 '<g transform="translate(148.5 158)"><path d="M-9 14 L-13 33 L-7 29 L-3 35 L1 16Z" fill="#0a4a45"/><path d="M9 14 L13 33 L7 29 L3 35 L-1 16Z" fill="#0f6b63"/><polygon points="'+pts.join(' ')+'" transform="scale(.42)" fill="url(#gd)"/><circle r="17.5" fill="none" stroke="#fff6d8" stroke-width=".5"/><circle r="15" fill="#0f6b63"/><circle r="13.4" fill="none" stroke="#f4d58a" stroke-width=".4"/><text y="3.2" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f4d58a" font-family="Georgia,serif">م</text><text y="10" text-anchor="middle" font-size="3" letter-spacing=".5" fill="#f4d58a" font-family="Georgia,serif">MASAR</text></g></svg>'}
export function buildCertHTML({ lang, name, certDate, courseId, title, t }) {
  const ar = lang === 'ar';
  const nm = name || '..........';
  const id = 'MSR-' + String(certDate).replace(/-/g, '') + '-' + hash((name || '') + certDate + courseId);
  const d = new Date(certDate + 'T12:00:00');
  const ds = d.toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
  return '<div class="certpage" dir="' + (ar ? 'rtl' : 'ltr') + '" lang="' + lang + '">' + certSVG() +
    '<div class="ctext"><div class="c1">' + (ar ? 'مسار' : 'MASAR') + ' · ' + (ar ? 'Masar' : 'مسار') + '</div>' +
    '<div class="c2">' + (ar ? 'شهادة إتمام' : 'Certificate of Completion') + '</div>' +
    '<div class="c3">' + t('certTxt') + '</div><div class="c4">' + esc(nm) + '</div>' +
    '<div class="c3">' + t('certDone') + '</div><div class="c5">' + esc(title) + '</div>' +
    '<div class="csig"><div><i></i><span>' + (ar ? 'توقيع المتعلم' : 'Learner signature') + '</span></div><div class="cspace"></div><div><b>' + ds + '</b><i></i><span>' + (ar ? 'التاريخ' : 'Date') + '</span></div></div>' +
    '<div class="cid">' + (ar ? 'رقم الشهادة' : 'Certificate ID') + ': ' + id + ' · ' + t('disc') + '</div></div></div>';
}
