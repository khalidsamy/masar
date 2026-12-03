import { useEffect, useRef, useState } from 'react';
import { AI, tr, ytId } from '../lib/store.js';
import Robot from './Robot.jsx';

const HKEY = 'm_ai_chats_v1';
const load = () => { try { const h = JSON.parse(localStorage.getItem(HKEY) || 'null'); if (h && Array.isArray(h.c)) return h; } catch (e) {} return { c: [], a: null }; };

export default function Helper({ lesson, lang }) {
  const lid = lesson ? lesson.id : 'general';
  const lname = lesson ? lesson.title : { ar: 'المنصة', en: 'the platform' };
  const [open, setOpen] = useState(false);
  const [H, setH] = useState(load);
  const [busy, setBusy] = useState(false);
  const [showHist, setShowHist] = useState(false);
  const [q, setQ] = useState('');
  const boxRef = useRef(null);

  useEffect(() => { try { localStorage.setItem(HKEY, JSON.stringify(H)); } catch (e) {} }, [H]);
  useEffect(() => { if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight; }, [H, open, busy]);

  const cur = H.c.find((c) => c.id === H.a) || null;
  const msgs = cur ? cur.m : [];
  const t = (ar, en) => (lang === 'ar' ? ar : en);

  function push(entry) {
    setH((h) => {
      let c = h.c.find((x) => x.id === h.a);
      let list = h.c, id = h.a;
      if (!c) { id = 'c' + Date.now().toString(36); c = { id, lid, ts: Date.now(), m: [] }; list = [c, ...h.c]; }
      const m = [...c.m, entry].slice(-40);
      const upd = { ...c, m, ts: Date.now() };
      return { a: id, c: [upd, ...list.filter((x) => x.id !== id)].slice(0, 20) };
    });
  }

  function send(e) {
    e.preventDefault();
    const text = q.trim().slice(0, 500);
    if (!text || busy) return;
    setQ(''); push(['me', text]); setBusy(true);
    fetch(AI, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: text, lang, lesson: lid }) })
      .then((r) => r.json().then((j) => ({ s: r.status, j })))
      .then((x) => {
        setBusy(false);
        if (x.s === 200) push(['bot', x.j.answer, x.j.videos || null]);
        else push(['bot', x.j.error === 'daily_limit' ? t('وصلنا للحد اليومي، جرّب بكرة.', 'Daily limit reached, try tomorrow.') : t('حصلت مشكلة، جرّب تاني.', 'Something went wrong, try again.')]);
      })
      .catch(() => { setBusy(false); push(['bot', t('حصلت مشكلة، جرّب تاني.', 'Something went wrong, try again.')]); });
  }

  function newChat() {
    setH((h) => { const c = h.c.find((x) => x.id === h.a); if (c && !c.m.length) return h; const id = 'c' + Date.now().toString(36); return { a: id, c: [{ id, lid, ts: Date.now(), m: [] }, ...h.c].slice(0, 20) }; });
    setShowHist(false);
  }

  return (
    <div id="aiW">
      {!open && <button className="aifab" aria-label={t('افتح المساعد', 'Open helper')} onClick={() => setOpen(true)}><Robot /></button>}
      {open && (
        <section className="aiwin" role="dialog" aria-label={t('المساعد', 'Helper')}>
          <header>
            <span className="aiav"><Robot size={22} /></span>
            <b>{t('المساعد', 'Helper')}</b>
            <small>{tr(lname, lang)}</small>
            <button className="aihb" onClick={newChat} title={t('شات جديد', 'New chat')} aria-label={t('شات جديد', 'New chat')}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            </button>
            <button className="aihb" onClick={() => setShowHist((s) => !s)} title={t('المحادثات', 'Chats')} aria-label={t('المحادثات', 'Chats')}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            </button>
            <button onClick={() => setOpen(false)} aria-label={t('اقفل', 'Close')}>×</button>
          </header>
          <div className="aimsgs" ref={boxRef} aria-live="polite">
            {!msgs.length && <div className="aim bot">{t('أهلاً! اسألني عن أي حاجة مش فاهمها في الدرس ده.', 'Hi! Ask me anything you did not get in this lesson.')}</div>}
            {msgs.map((m, i) => m[0] === 'me'
              ? <div key={i} className="aim me">{m[1]}</div>
              : <BotMsg key={i} text={m[1]} videos={m[2]} lang={lang} />)}
            {busy && <div className="aim bot typing"><i /><i /><i /></div>}
          </div>
          {showHist && (
            <div className="aihist">
              {!H.c.filter((c) => c.m.length).length && <p className="aihempty">{t('مفيش محادثات محفوظة لسه', 'No saved chats yet')}</p>}
              {H.c.filter((c) => c.m.length).map((c) => (
                <div className="aihrow" key={c.id}>
                  <button className="aihopen" onClick={() => { setH((h) => ({ ...h, a: c.id })); setShowHist(false); }}>
                    <b>{((c.m.find((m) => m[0] === 'me') || [])[1] || t('شات جديد', 'New chat')).slice(0, 48)}</b>
                    <small>{new Date(c.ts).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}</small>
                  </button>
                  <button className="aihdel" aria-label={t('امسح', 'Delete')} onClick={() => { if (!confirm(t('تمسح المحادثة دي؟', 'Delete this chat?'))) return; setH((h) => ({ a: h.a === c.id ? (h.c.find((x) => x.id !== c.id) || {}).id || null : h.a, c: h.c.filter((x) => x.id !== c.id) })); }}>✕</button>
                </div>
              ))}
            </div>
          )}
          <p className="aiwarn">{t('المساعد ممكن يغلط. راجع الدرس أو مصدر Microsoft.', 'The helper can be wrong. Check the lesson or the Microsoft source.')}</p>
          <form onSubmit={send}>
            <textarea rows="1" maxLength="500" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('اكتب اللي مش فاهمه...', 'Ask what you did not get...')} />
            <button className="aisend" type="submit" aria-label={t('ابعت', 'Send')}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 11.5 21 3l-5.5 18-3.5-7.5z" fill="currentColor" /></svg>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

function BotMsg({ text, videos, lang }) {
  const clean = String(text || '').replace(/https?:\/\/[^\s)]+/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const parts = clean.split('**');
  return (
    <>
      <div className="aim bot">{parts.map((s, i) => (i % 2 ? <b key={i}>{s}</b> : s))}</div>
      {(videos || []).map((v, i) => <VideoCard key={i} v={v} lang={lang} />)}
    </>
  );
}

function VideoCard({ v, lang }) {
  const id = ytId(v.url);
  const [copied, setCopied] = useState(false);
  if (!id) return null;
  return (
    <div className="aivw">
      <a className="aivid" href={v.url} target="_blank" rel="noopener">
        <img src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'} alt="" loading="lazy" />
        <span className="aivp"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>
        <span className="aividt">{v.title}</span>
      </a>
      <button type="button" className="aivc" onClick={() => { navigator.clipboard?.writeText(v.url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }, () => window.open(v.url, '_blank')); }}>
        {copied ? (lang === 'ar' ? 'اتنسخ' : 'Copied') : (lang === 'ar' ? 'انسخ لينك الفيديو' : 'Copy video link')}
      </button>
    </div>
  );
}
