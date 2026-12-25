import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AI, tr, ytId } from '../lib/store';
import Robot from './Robot';
import { isVerifiedVideo, visibleVideos } from '../lib/videos';
import type { AiVideo, Block, Chat, ChatMsg, ChatSection, ChatStore, Lang, Lesson as LessonData } from '../types';
import { note } from '../lib/ui';
import { bodyFor } from '../data/lessonBody';
import { bestSection, excerpt, sectionsOf } from '../lib/sections';

const HKEY = 'm_ai_chats_v1';
const MAX_CHATS = 20;
const MAX_MSGS = 40;

function loadChats(): ChatStore {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(HKEY) ?? 'null');
    if (raw && typeof raw === 'object' && 'c' in raw && Array.isArray((raw as ChatStore).c)) {
      return raw as ChatStore;
    }
  } catch {
    /* corrupt store: start empty */
  }
  return { c: [], a: null };
}

interface TutorStep {
  title: string;
  lines: string[];
}

/** Turn a lesson body into one step per heading, with the text that follows it. */
function buildSteps(blocks: Block[]): TutorStep[] {
  const steps: TutorStep[] = [];
  for (const block of blocks) {
    const [kind, value] = block;
    if (kind === 'h') {
      steps.push({ title: String(value), lines: [] });
      continue;
    }
    const target = steps[steps.length - 1];
    if (!target) continue;
    if (kind === 'p' || kind === 'note') target.lines.push(String(value));
    else if ((kind === 'ol' || kind === 'ul') && Array.isArray(value)) {
      value.forEach((item, index) => target.lines.push(`${index + 1}. ${String(item)}`));
    }
  }
  return steps;
}

const SUGGEST: Record<string, { ar: string[]; en: string[] }> = {
  l1: {
    ar: ['ازاي أثبّت الصف الأول؟', 'الأرقام متحاذية شمال، معناها إيه؟', 'الحروف العربي ظاهرة غريبة، أعمل إيه؟'],
    en: ['How do I freeze the top row?', 'Numbers are aligned left. What does that mean?', 'Arabic letters look broken. What do I do?'],
  },
  l2: {
    ar: ['ليه المسافة الزيادة بتبوّظ الفلتر؟', 'أشوف التكرار إزاي من غير ما أمسحه؟', 'أتعامل إزاي مع الخلايا الفاضية؟'],
    en: ['Why do extra spaces break the filter?', 'How do I see duplicates without deleting them?', 'How do I handle empty cells?'],
  },
  l3: {
    ar: ['إيه الفرق بين SUM و SUMIF؟', 'ليه المعادلة رجّعت خطأ؟', 'أستخدم IF إزاي؟'],
    en: ['What is the difference between SUM and SUMIF?', 'Why did my formula return an error?', 'How do I use IF?'],
  },
  general: {
    ar: ['أبدأ منين؟', 'الدورة دي هتعلّمني إيه؟'],
    en: ['Where do I start?', 'What will this course teach me?'],
  },
};

interface HelperProps {
  lesson: LessonData | undefined;
  lang: Lang;
}

export default function Helper({ lesson, lang }: HelperProps) {
  const lid = lesson ? lesson.id : 'general';
  const lname = lesson ? lesson.title : { ar: 'المنصة', en: 'the platform' };
  const [open, setOpen] = useState(false);
  const [chats, setChats] = useState<ChatStore>(loadChats);
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [draft, setDraft] = useState('');
  const [tutor, setTutor] = useState(false);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);

  useEffect(() => {
    try {
      localStorage.setItem(HKEY, JSON.stringify(chats));
    } catch {
      /* storage blocked: chats stay for this visit */
    }
  }, [chats]);

  const msgsLen = (chats.c.find((chat) => chat.id === chats.a)?.m ?? []).length;
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = msgsLen ? boxRef.current.scrollHeight : 0;
  }, [chats, open, busy]);

  const current = chats.c.find((chat) => chat.id === chats.a) ?? null;
  const msgs = current ? current.m : [];
  const blocks = (bodyFor(lesson?.id) ?? lesson?.body)?.[lang] ?? [];
  const steps = buildSteps(blocks);
  const sections = sectionsOf(blocks, lang);
  const stepIndex = Math.min(step, Math.max(0, steps.length - 1));
  const active = steps[stepIndex];

  function push(entry: ChatMsg): void {
    setChats((store) => {
      const existing = store.c.find((chat) => chat.id === store.a);
      let list = store.c;
      let id = store.a;
      let chat = existing;
      if (!chat) {
        id = 'c' + Date.now().toString(36);
        chat = { id, lid, ts: Date.now(), m: [] };
        list = [chat, ...store.c];
      }
      const m = [...chat.m, entry].slice(-MAX_MSGS);
      const updated: Chat = { ...chat, m, ts: Date.now() };
      return { a: id, c: [updated, ...list.filter((item) => item.id !== id)].slice(0, MAX_CHATS) };
    });
  }

  function send(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    ask(draft);
  }

  /**
   * The part of this lesson that covers the question, when the lesson itself says something about
   * it. The helper is a shortcut into the lesson, never a replacement for it: an answer a student
   * can read on the page is worth more than one they have to trust.
   */
  function lessonPart(question: string): ChatSection | undefined {
    const hit = sections.length ? bestSection(sections, question) : null;
    return hit ? { l: lid, i: hit.index, t: hit.title } : undefined;
  }

  /** The lesson's own words, for when the AI cannot answer at all. */
  function fromLesson(question: string): string {
    const hit = bestSection(sections, question);
    const lines = hit ? excerpt(hit, hit.at) : '';
    return bi(
      `المساعد مش متاح دلوقتي، بس الجزء ده من الدرس ممكن يساعدك:\n\n${lines}`,
      `The helper is not available right now, but this part of the lesson may help:\n\n${lines}`,
    );
  }

  /** Send the student to that part of the page, with the helper out of the way. */
  function openSection(part: ChatSection): void {
    setOpen(false);
    window.dispatchEvent(new CustomEvent('masar:show-section', { detail: part }));
  }

  function ask(raw: string, isRetry = false): void {
    const text = raw.trim().slice(0, 500);
    if (!text || busy) return;
    setDraft('');
    setFailed(null);
    if (!isRetry) push(['me', text]);
    setBusy(true);
    fetch(AI, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: text, lang, lesson: lid }),
    })
      .then((response) => response.json().then((body: unknown) => ({ status: response.status, body })))
      .then(({ status, body }) => {
        setBusy(false);
        const data = body as { answer?: string; videos?: AiVideo[]; error?: string };
        if (status === 200 && data.answer) {
          push(['bot', data.answer, data.videos ?? null, lessonPart(text)]);
        } else {
          if (data.error !== 'daily_limit') setFailed(text);
          const part = lessonPart(text);
          if (part) {
            push(['bot', fromLesson(text), null, part]);
          } else {
            push(['bot', data.error === 'daily_limit'
              ? bi('وصلنا للحد اليومي، جرّب بكرة.', 'Daily limit reached, try tomorrow.')
              : bi('حصلت مشكلة، جرّب تاني.', 'Something went wrong, try again.')]);
          }
        }
      })
      .catch(() => {
        setBusy(false);
        setFailed(text);
        const part = lessonPart(text);
        if (part) push(['bot', fromLesson(text), null, part]);
        else push(['bot', bi('حصلت مشكلة، جرّب تاني.', 'Something went wrong, try again.')]);
      });
  }

  function newChat(): void {
    setChats((store) => {
      const existing = store.c.find((chat) => chat.id === store.a);
      if (existing && !existing.m.length) return store;
      const id = 'c' + Date.now().toString(36);
      return { a: id, c: [{ id, lid, ts: Date.now(), m: [] }, ...store.c].slice(0, MAX_CHATS) };
    });
    setShowHistory(false);
  }

  return (
    <div id="aiW">
      {!open && (
        <button className="aifab" aria-label={bi('افتح المساعد', 'Open helper')} onClick={() => setOpen(true)}>
          <Robot />
        </button>
      )}
      {open && (
        <section className="aiwin" role="dialog" aria-label={bi('المساعد', 'Helper')}>
          <header>
            <span className="aiav"><Robot size={22} /></span>
            <b>{bi('المساعد', 'Helper')}</b>
            <small>{tr(lname, lang)}</small>
            <button className="aihb" onClick={newChat} title={bi('شات جديد', 'New chat')} aria-label={bi('شات جديد', 'New chat')}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            </button>
            <button
              className={'aihb' + (tutor ? ' on' : '')}
              onClick={() => { setTutor((value) => !value); setStep(0); }}
              title={bi('اشرحلي خطوة خطوة', 'Walk me through')}
              aria-label={bi('اشرحلي خطوة خطوة', 'Walk me through')}
              disabled={!steps.length}
            >
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 7h10M4 12h13M4 17h7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            </button>
            <button className="aihb" onClick={() => setShowHistory((value) => !value)} title={bi('المحادثات', 'Chats')} aria-label={bi('المحادثات', 'Chats')}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
            </button>
            <button onClick={() => setOpen(false)} aria-label={bi('اقفل', 'Close')}>×</button>
          </header>
          {tutor && active ? (
            <div className="aitutor" aria-live="polite">
              <div className="aitbar">
                {/* Built per language, never assembled around a slash: two numbers with spaces
                    around a slash swap order in a right-to-left line. */}
                <span>{bi(`الخطوة ${stepIndex + 1} من ${steps.length}`, `Step ${stepIndex + 1} of ${steps.length}`)}</span>
                <div className="aitprog"><span style={{ width: Math.round(((stepIndex + 1) / steps.length) * 100) + '%' }} /></div>
              </div>
              <h4>{active.title}</h4>
              {active.lines.map((line) => <p key={line}>{line}</p>)}
              <div className="aitnav">
                <button type="button" className="btn alt" onClick={() => setStep(Math.max(0, stepIndex - 1))} disabled={stepIndex === 0}>
                  {bi('اللي قبله', 'Back')}
                </button>
                <button
                  type="button"
                  className="btn next"
                  onClick={() => setStep(Math.min(steps.length - 1, stepIndex + 1))}
                  disabled={stepIndex >= steps.length - 1}
                >
                  {bi('عملتها، الخطوة اللي بعدها', 'Done, next step')}
                </button>
              </div>
              {stepIndex >= steps.length - 1 && (
                <p className={note}>{bi('خلصت كل خطوات الدرس. جرّب الاختبار تحت، أو اسألني في الشات.', 'That is every step. Try the quiz below, or ask me in the chat.')}</p>
              )}
            </div>
          ) : (
          <div className="aimsgs" ref={boxRef} aria-live="polite">
            {!msgs.length && (
              <>
                <div className="aim bot">
                  {lesson
                    ? bi('أهلاً! اسألني عن أي حاجة مش فاهمها في الدرس ده.', 'Hi! Ask me anything you did not get in this lesson.')
                    : bi('أهلاً! اسألني عن الدورة أو عن Excel.', 'Hi! Ask me about the course or Excel.')}
                </div>
                <div className="aisug" role="group" aria-label={bi('أسئلة مقترحة', 'Suggested questions')}>
                  {(SUGGEST[lid] ?? SUGGEST.general)![lang].map((question) => (
                    <button key={question} type="button" className="aichip" onClick={() => ask(question)}>{question}</button>
                  ))}
                </div>
                {visibleVideos(lesson?.videos ?? []).slice(0, 2).map((video) => (
                  <VideoCard key={video.url} video={{ url: video.url, title: video.title }} lang={lang} />
                ))}
              </>
            )}
            {msgs.map((msg, index) => (msg[0] === 'me'
              ? <div key={index} className="aim me">{msg[1]}</div>
              : (
                <BotMsg
                  key={index}
                  text={msg[1]}
                  videos={msg[2]}
                  section={msg[3] && msg[3].l === lid
                    ? { ...msg[3], t: sections[msg[3].i]?.title ?? msg[3].t }
                    : undefined}
                  onOpen={openSection}
                  lang={lang}
                />
              )))}
            {busy && <div className="aim bot typing"><i /><i /><i /></div>}
            {failed && !busy && (
              <button type="button" className="airetry" onClick={() => ask(failed, true)}>{bi('جرّب السؤال تاني', 'Try the question again')}</button>
            )}
          </div>
          )}
          {showHistory && (
            <div className="aihist">
              {!chats.c.filter((chat) => chat.m.length).length && (
                <p className="aihempty">{bi('مفيش محادثات محفوظة لسه', 'No saved chats yet')}</p>
              )}
              {chats.c.filter((chat) => chat.m.length).map((chat) => {
                const firstMine = chat.m.find((msg) => msg[0] === 'me');
                const label = (firstMine ? firstMine[1] : bi('شات جديد', 'New chat')).slice(0, 48);
                return (
                  <div className="aihrow" key={chat.id}>
                    <button className="aihopen" onClick={() => { setChats((store) => ({ ...store, a: chat.id })); setShowHistory(false); }}>
                      <b>{label}</b>
                      <small>{new Date(chat.ts).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB')}</small>
                    </button>
                    <button
                      className="aihdel"
                      aria-label={bi('امسح', 'Delete')}
                      onClick={() => {
                        if (!window.confirm(bi('تمسح المحادثة دي؟', 'Delete this chat?'))) return;
                        setChats((store) => {
                          const remaining = store.c.filter((item) => item.id !== chat.id);
                          const nextActive = store.a === chat.id ? remaining[0]?.id ?? null : store.a;
                          return { a: nextActive, c: remaining };
                        });
                      }}
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <p className="aiwarn">
            {bi('المساعد ممكن يغلط. راجع الدرس أو مصدر Microsoft.', 'The helper can be wrong. Check the lesson or the Microsoft source.')}
          </p>
          <form onSubmit={send}>
            <textarea
              rows={1}
              maxLength={500}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={bi('اكتب اللي مش فاهمه...', 'Ask what you did not get...')}
            />
            <button className="aisend" type="submit" aria-label={bi('ابعت', 'Send')}>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 11.5 21 3l-5.5 18-3.5-7.5z" fill="currentColor" /></svg>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

interface BotMsgProps {
  text: string;
  videos: AiVideo[] | null | undefined;
  section: ChatSection | undefined;
  onOpen: (part: ChatSection) => void;
  lang: Lang;
}

function BotMsg({ text, videos, section, onOpen, lang }: BotMsgProps) {
  const clean = String(text || '')
    .replace(/https?:\/\/[^\s)]+/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const parts = clean.split('**');
  return (
    <>
      <div className="aim bot">{parts.map((part, index) => (index % 2 ? <b key={index}>{part}</b> : part))}</div>
      {section && (
        <button type="button" className="aisec" onClick={() => onOpen(section)}>
          {lang === 'ar' ? 'الجزء اللي بيشرح ده في الدرس' : 'The part of this lesson that covers this'}: <b>{section.t}</b>
        </button>
      )}
      {(videos ?? []).filter((video) => isVerifiedVideo(video.url)).map((video) => <VideoCard key={video.url} video={video} lang={lang} />)}
    </>
  );
}

interface VideoCardProps {
  video: AiVideo;
  lang: Lang;
}

function VideoCard({ video, lang }: VideoCardProps) {
  const id = ytId(video.url);
  const [copied, setCopied] = useState(false);
  if (!id) return null;
  return (
    <div className="aivw">
      <a className="aivid" href={video.url} target="_blank" rel="noopener">
        <img src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'} alt="" loading="lazy" />
        <span className="aivp"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>
        <span className="aividt">{video.title}</span>
      </a>
      <button
        type="button"
        className="aivc"
        onClick={() => {
          navigator.clipboard?.writeText(video.url).then(
            () => { setCopied(true); setTimeout(() => setCopied(false), 1800); },
            () => window.open(video.url, '_blank'),
          );
        }}
      >
        {copied ? (lang === 'ar' ? 'اتنسخ' : 'Copied') : (lang === 'ar' ? 'انسخ لينك الفيديو' : 'Copy video link')}
      </button>
    </div>
  );
}
