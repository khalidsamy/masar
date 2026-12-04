import { esc } from './store';
import type { Lang, TFunc } from '../types';

export interface CertOptions {
  lang: Lang;
  name: string;
  certDate: string;
  courseId: string;
  title: string;
  t: TFunc;
}

function shortHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6);
}

function starburst(): string {
  const points: string[] = [];
  const count = 32;
  const outer = 50;
  const inner = 44;
  for (let i = 0; i < count * 2; i += 1) {
    const radius = i % 2 ? inner : outer;
    const angle = (Math.PI * i) / count;
    points.push(`${(radius * Math.cos(angle)).toFixed(2)},${(radius * Math.sin(angle)).toFixed(2)}`);
  }
  return points.join(' ');
}

function certSVG(): string {
  const corner =
    '<g fill="none" stroke="#b9822a" stroke-width=".35"><path d="M0 0 Q14 0 14 14 Q0 14 0 0Z"/><path d="M0 0 Q9 0 9 9 Q0 9 0 0Z"/><circle cx="4.5" cy="4.5" r="1.1" fill="#b9822a"/><path d="M16 0 H30 M0 16 V30" /><path d="M18 2 H26 M2 18 V26"/></g>';
  const corners =
    '<g transform="translate(10 10)">' + corner + '</g>' +
    '<g transform="translate(287 10) scale(-1 1)">' + corner + '</g>' +
    '<g transform="translate(10 200) scale(1 -1)">' + corner + '</g>' +
    '<g transform="translate(287 200) scale(-1 -1)">' + corner + '</g>';

  let border = '';
  for (let i = 0; i < 60; i += 1) {
    const x = (45 + i * 3.45).toFixed(1);
    border += `<circle cx="${x}" cy="10" r=".45" fill="#b9822a"/><circle cx="${x}" cy="200" r=".45" fill="#b9822a"/>`;
  }

  return (
    '<svg class="cbg" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4d58a"/><stop offset=".5" stop-color="#c8923a"/><stop offset="1" stop-color="#8f5f17"/></linearGradient>' +
    '<pattern id="pt" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 L3 0 L6 3 L3 6Z" fill="none" stroke="#0f6b63" stroke-opacity=".06" stroke-width=".3"/></pattern></defs>' +
    '<rect width="297" height="210" fill="#fffdf6"/><rect width="297" height="210" fill="url(#pt)"/>' +
    '<rect x="6" y="6" width="285" height="198" fill="none" stroke="#0f6b63" stroke-width="2.2"/>' +
    '<rect x="9" y="9" width="279" height="192" fill="none" stroke="#b9822a" stroke-width=".6"/>' +
    '<rect x="11.5" y="11.5" width="274" height="187" fill="none" stroke="#0f6b63" stroke-width=".3"/>' +
    corners + border +
    '<g transform="translate(148.5 150) scale(.88)"><path d="M-9 14 L-13 33 L-7 29 L-3 35 L1 16Z" fill="#0a4a45"/>' +
    '<path d="M9 14 L13 33 L7 29 L3 35 L-1 16Z" fill="#0f6b63"/>' +
    '<polygon points="' + starburst() + '" transform="scale(.42)" fill="url(#gd)"/>' +
    '<circle r="17.5" fill="none" stroke="#fff6d8" stroke-width=".5"/><circle r="15" fill="#0f6b63"/>' +
    '<circle r="13.4" fill="none" stroke="#f4d58a" stroke-width=".4"/>' +
    '<text y="3.2" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f4d58a" font-family="Georgia,serif">م</text>' +
    '<text y="10" text-anchor="middle" font-size="3" letter-spacing=".5" fill="#f4d58a" font-family="Georgia,serif">MASAR</text></g></svg>'
  );
}

export function certId(name: string, certDate: string, courseId: string): string {
  return 'MSR-' + certDate.replace(/-/g, '') + '-' + shortHash((name || '') + certDate + courseId);
}

export function buildCertHTML({ lang, name, certDate, courseId, title, t }: CertOptions): string {
  const ar = lang === 'ar';
  const holder = name || '..........';
  const id = certId(name, certDate, courseId);
  const date = new Date(certDate + 'T12:00:00');
  const printed = date.toLocaleDateString(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    '<div class="certpage" dir="' + (ar ? 'rtl' : 'ltr') + '" lang="' + lang + '">' + certSVG() +
    '<div class="ctext"><img class="cbrand" src="/brand/lockup-light.svg" alt="' + (ar ? 'مسار الداتا' : 'Masar for Data') + '" />' +
    '<div class="c2">' + (ar ? 'شهادة إتمام' : 'Certificate of Completion') + '</div>' +
    '<div class="c3">' + t('certTxt') + '</div><div class="c4">' + esc(holder) + '</div>' +
    '<div class="c3">' + t('certDone') + '</div><div class="c5">' + esc(title) + '</div>' +
    '<div class="csig"><div><i></i><span>' + (ar ? 'توقيع المتعلم' : 'Learner signature') + '</span></div><div class="cspace"></div>' +
    '<div><b>' + printed + '</b><i></i><span>' + (ar ? 'التاريخ' : 'Date') + '</span></div></div>' +
    '<div class="cid">' + (ar ? 'رقم مرجعي' : 'Reference') + ': ' + id + ' · ' + t('disc') + '<br>' + (ar ? 'مسار مشروع مستقل وغير تابع لشركة Microsoft' : 'Masar is independent and not affiliated with Microsoft') + '</div></div></div>'
  );
}
