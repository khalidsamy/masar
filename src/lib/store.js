export const C = window.COURSE;
export const AI = 'https://masar-ai.masarlearn.workers.dev/';
export const tr = (o, lang) => (o && typeof o === 'object' ? o[lang] : o);
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const PKEY = 'm_prog';
export function loadProg() {
  try { const p = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (p && p.done) return p; } catch (e) {}
  return { done: {}, name: '' };
}
export function saveProg(p) { try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) {} }

export function todayKey(d = new Date()) {
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}
export function addTime(p, sec) {
  const next = { ...p, act: { ...(p.act || {}) } };
  const k = todayKey();
  next.act[k] = (next.act[k] || 0) + sec;
  saveProg(next);
  return next;
}
export function streakDays(p) {
  const a = p.act || {};
  const d = new Date();
  if (!a[todayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (a[todayKey(d)] && n < 2000) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function totalMins(p) {
  const a = p.act || {};
  return Math.round(Object.keys(a).reduce((s, k) => s + a[k], 0) / 60);
}
export function quizAcc(p) {
  const q = p.q || {};
  let ok = 0, n = 0;
  for (const k in q) { ok += q[k].ok; n += q[k].n; }
  return n ? Math.round((100 * ok) / n) : null;
}
export const ytId = (u) => { const m = String(u).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/); return m ? m[1] : null; };
