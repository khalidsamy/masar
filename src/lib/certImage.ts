import type { Lang } from '../types';

export interface CertImageOptions {
  lang: Lang;
  name: string;
  certDate: string;
  title: string;
  id: string;
}

const W = 2339;
const H = 1654; // A4 landscape at 200 dpi
const FONT = '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif';

const TEAL = '#0f6b63';
const DEEP = '#0a4a45';
const GOLD = '#b9822a';
const GOLD_DARK = '#8f5f17';

function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, maxWidth: number): void {
  let px = size;
  ctx.font = `${weight} ${px}px ${FONT}`;
  while (ctx.measureText(text).width > maxWidth && px > 24) {
    px -= 2;
    ctx.font = `${weight} ${px}px ${FONT}`;
  }
}

function line(ctx: CanvasRenderingContext2D, text: string, y: number, weight: number, size: number, color: string, maxWidth = W - 360): void {
  ctx.fillStyle = color;
  fit(ctx, text, weight, size, maxWidth);
  ctx.fillText(text, W / 2, y);
}

function frame(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 14;
  ctx.strokeRect(50, 50, W - 100, H - 100);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.strokeRect(74, 74, W - 148, H - 148);
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 2;
  ctx.strokeRect(92, 92, W - 184, H - 184);
}

function seal(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  const grad = ctx.createLinearGradient(cx - 100, cy - 100, cx + 100, cy + 100);
  grad.addColorStop(0, '#f4d58a');
  grad.addColorStop(0.5, '#c8923a');
  grad.addColorStop(1, '#8f5f17');
  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i < 64; i += 1) {
    const r = i % 2 ? 92 : 104;
    const a = (Math.PI * i) / 32;
    ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4d58a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f4d58a';
  ctx.font = `700 76px ${FONT}`;
  ctx.fillText('م', cx, cy + 8);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillText('MASAR', cx, cy + 46);
}

/** Draw the certificate on a canvas with the real page fonts, so Arabic letters join correctly. */
export async function renderCertCanvas(opts: CertImageOptions): Promise<HTMLCanvasElement> {
  const ar = opts.lang === 'ar';
  const holder = opts.name.trim() || '..........';
  const heading = ar ? 'شهادة إتمام' : 'Certificate of Completion';
  const lead = ar ? 'تشهد منصة مسار بأن' : 'Masar certifies that';
  const done = ar ? 'أتمّ دروس الدورة المتاحة:' : 'completed the available lessons of:';
  const disclaimer = ar
    ? 'شهادة إتمام ذاتية غير معتمدة'
    : 'Self-issued completion certificate, not accredited';
  const date = new Date(opts.certDate + 'T12:00:00').toLocaleDateString(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  const affil = ar ? 'مسار مشروع مستقل وغير تابع لشركة Microsoft' : 'Masar is independent and not affiliated with Microsoft';
  const sample = [affil, heading, lead, done, holder, opts.title, disclaimer, date, 'مسار'].join(' ');
  await Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 40px "IBM Plex Sans Arabic"`, sample)));
  await document.fonts.ready;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.direction = ar ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  frame(ctx);
  line(ctx, ar ? 'مسار' : 'Masar', 240, 700, 78, TEAL);
  line(ctx, heading, 420, 700, 150, DEEP);
  line(ctx, lead, 540, 400, 52, '#5a5a50');
  line(ctx, holder, 700, 700, 130, GOLD_DARK, W - 520);
  ctx.strokeStyle = '#c8923a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 600, 740);
  ctx.lineTo(W / 2 + 600, 740);
  ctx.stroke();
  line(ctx, done, 850, 400, 52, '#5a5a50');
  line(ctx, opts.title, 960, 700, 84, DEEP, W - 520);

  seal(ctx, W / 2, 1180);
  // date block on one side, signature line on the other (mirrored for RTL)
  const sideA = ar ? W - 560 : 560;
  const sideB = ar ? 560 : W - 560;
  ctx.strokeStyle = '#5a5a50';
  ctx.lineWidth = 3;
  for (const x of [sideA, sideB]) {
    ctx.beginPath();
    ctx.moveTo(x - 260, 1215);
    ctx.lineTo(x + 260, 1215);
    ctx.stroke();
  }
  ctx.fillStyle = '#1d2b2a';
  fit(ctx, date, 600, 44, 500);
  ctx.fillText(date, sideA, 1190);
  ctx.fillStyle = '#5a5a50';
  ctx.font = `400 34px ${FONT}`;
  ctx.fillText(ar ? 'التاريخ' : 'Date', sideA, 1268);
  ctx.fillText(ar ? 'توقيع المتعلم' : 'Learner signature', sideB, 1268);

  line(ctx, disclaimer, 1375, 700, 46, DEEP, W - 520);
  line(ctx, ar ? 'مسار مشروع مستقل وغير تابع لشركة Microsoft' : 'Masar is independent and not affiliated with Microsoft', 1435, 400, 32, '#5a5a50', W - 520);
  line(ctx, (ar ? 'رقم مرجعي: ' : 'Reference: ') + opts.id, 1490, 400, 28, '#7a7568', W - 520);
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
  });
}
