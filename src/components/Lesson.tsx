import { useCallback, useEffect, useLayoutEffect, useRef, useState, useMemo } from 'react';
import type { ReactNode } from 'react';
import { addTime, saveProg, tr, trList, ytId } from '../lib/store';
import { navigate, pathForLesson, withLang } from '../lib/routes';
import { WATCH_TARGET, addPlayed, loadLegacyDeclared, loadTries, loadWatch, isPracticeLocked, mergeWatch, saveTries, saveWatch, watchedFraction } from '../lib/watch';
import { emptyRecord, loadPractice, summarize, type PracticeRecord } from '../lib/practice';
import { PRACTICE } from '../data/practice';
import { bodyFor, loadLessonBody } from '../data/lessonBody';
import { COURSE } from '../data/content';
import Practice from './Practice';
import Drills from './Drills';
import { visibleVideos } from '../lib/videos';
import { hasAlt, loadPlatform, platformHintSeen, savePlatform } from '../lib/platform';
import type { AltBlock, Platform } from '../lib/platform';
import type { Block, Lang, Lesson as LessonData, Progress, SetProg } from '../types';
import { note } from '../lib/ui';

interface LessonProps {
  lesson: LessonData;
  lang: Lang;
  prog: Progress;
  setProg: SetProg;
}

type SectionId = 'learn' | 'practice' | 'quiz' | 'videos' | 'sources';

interface YTPlayer {
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getPlaybackRate: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (el: HTMLElement, options: Record<string, unknown>) => YTPlayer;
}

let ytApi: Promise<YTNamespace> | null = null;

/** The player API is fetched the first time a student presses play, and it can fail: say so. */
function loadYT(): Promise<YTNamespace> {
  if (ytApi) return ytApi;
  ytApi = new Promise<YTNamespace>((resolve, reject) => {
    const host = window as unknown as { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };
    if (host.YT?.Player) {
      resolve(host.YT);
      return;
    }
    const fail = (): void => {
      ytApi = null;
      reject(new Error('player api unavailable'));
    };
    const timer = window.setTimeout(fail, 15000);
    const previous = host.onYouTubeIframeAPIReady;
    host.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timer);
      if (typeof previous === 'function') previous();
      if (host.YT) resolve(host.YT);
      else fail();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timer);
      fail();
    };
    document.head.appendChild(script);
  });
  return ytApi;
}

/** A walkthrough film served from this site: poster first, captions as a track, no third party. */
function LessonFilm({
  film,
  lessonId,
  lang,
  onWatch,
}: {
  film: { src: string; poster: string; captions?: string };
  lessonId: string;
  lang: Lang;
  onWatch: (fraction: number) => void;
}) {
  const box = useRef<HTMLVideoElement | null>(null);
  const report = useRef(onWatch);
  report.current = onWatch;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const id = film.src;
    let state = loadWatch(lessonId, id);
    report.current(watchedFraction(state));
    let last: { at: number; wall: number } | null = null;
    // Only visible playback counts. A jump forward is a seek, and a seek earns nothing, so a
    // stretch only counts when the position advanced at roughly playback speed. The window is
    // looser than the YouTube path because a native player reports its position less evenly.
    const tick = (): void => {
      const d = el.duration;
      if (document.hidden || el.paused || !Number.isFinite(d) || d <= 0) {
        last = null;
        return;
      }
      const at = el.currentTime;
      const now = Date.now();
      if (last && at > last.at) {
        const wall = (now - last.wall) / 1000;
        if (at - last.at <= wall + 0.6) {
          const next = addPlayed(state, id, d, last.at, Math.min(at, last.at + wall + 0.2));
          state = next.state;
          if (next.changed) {
            saveWatch(lessonId, state);
            report.current(watchedFraction(state));
          }
        }
      }
      last = { at, wall: now };
    };
    const reset = (): void => {
      last = null;
    };
    el.addEventListener('timeupdate', tick);
    el.addEventListener('play', reset);
    el.addEventListener('seeked', reset);
    return () => {
      el.removeEventListener('timeupdate', tick);
      el.removeEventListener('play', reset);
      el.removeEventListener('seeked', reset);
    };
  }, [film.src, lessonId]);
  return (
    <figure className="lvid">
      <h3 className="lvid-h">{lang === 'ar' ? 'شوف الدرس بالفيديو' : 'Watch the lesson'}</h3>
      <div className="lvbox">
        {failed ? (
          <div className="lvfail">
            <img className="lfilm-poster" src={film.poster} alt="" />
            <p>
              {lang === 'ar'
                ? 'المتصفح مش قادر يشغّل الفيلم. الصورة اللي فوق أول لقطة منه، والدرس كامل من غيره.'
                : 'This browser cannot play the film. The picture above is its first frame, and the lesson is complete without it.'}
            </p>
          </div>
        ) : (
          <video
            className="lfilm"
            ref={box}
            controls
            playsInline
            preload="metadata"
            poster={film.poster}
            onError={() => setFailed(true)}
          >
            <source src={film.src} type="video/mp4" />
            {film.captions && (
              <track
                kind="captions"
                src={film.captions}
                srcLang="ar"
                label={lang === 'ar' ? 'العربية' : 'Arabic'}
                default
              />
            )}
          </video>
        )}
      </div>
      <figcaption>
        <span className="lvid-note">
          {lang === 'ar' ? 'الفيلم من إنتاج مسار وبيشتغل من الموقع نفسه.' : 'The film is Masar’s own and plays from this site.'}
        </span>
      </figcaption>
    </figure>
  );
}

function LessonVideo({
  id,
  lessonId,
  note,
  lang,
  onWatch,
  onSelfDeclared,
}: {
  id: string;
  lessonId: string;
  note: string;
  lang: Lang;
  onWatch: (fraction: number) => void;
  onSelfDeclared: () => void;
}) {
  const [play, setPlay] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Real failures only, kept across a reload: the escape line needs two of them, and a successful
  // load clears the count so a slow moment weeks ago cannot resurface as a failure today.
  const [failures, setFailures] = useState(() => loadTries(lessonId));
  const [failed, setFailed] = useState(false);
  const holder = useRef<HTMLDivElement | null>(null);
  const report = useRef(onWatch);
  report.current = onWatch;
  const watch = 'https://www.youtube.com/watch?v=' + id;

  useEffect(() => {
    if (!play) return;
    const element = holder.current;
    if (!element) return;
    let player: YTPlayer | null = null;
    let timer = 0;
    let ready = false;
    // A request that hangs rather than fails would leave a student on a spinner with no way out.
    // Nothing ready after this long counts as a failed player, which offers the retry and the
    // self-declared line behind it.
    let readyWaited = 0;
    let readyTick = Date.now();
    const readyTimer = window.setInterval(() => {
      const now = Date.now();
      // Capped: a laptop waking from sleep can report one huge gap, and that gap is not the
      // student staring at a spinner. Floored at zero because a clock correction can also make
      // the gap negative.
      if (!ready && !document.hidden) readyWaited += Math.max(0, Math.min(2000, now - readyTick));
      readyTick = now;
      if (!ready && !gone && readyWaited >= 20000) {
        window.clearInterval(readyTimer);
        giveUp();
      }
    }, 1000);
    let counted = false;
    let onVisible: (() => void) | null = null;
    let last: number | null = null;
    let lastAt = 0;
    let state = loadWatch(lessonId, id);
    let savedFraction = state?.f ?? 0;
    let gone = false;
    report.current(watchedFraction(state));
    /**
     * YouTube's API can refuse to build a player: a blocked script, a widget that never loads, a
     * player that answers nothing. Whatever the cause, a student pressing play must end up with a
     * video, so after a few seconds with no frame in the box the lesson falls back to a plain
     * embed. That embed cannot be measured, so the practice opens on the student's word and the
     * record says so, which is the same honest escape the failure box offers.
     */
    let fellBack = false;
    const fallback = (): void => {
      if (gone || fellBack) return;
      fellBack = true;
      window.clearInterval(readyTimer);
      window.clearInterval(timer);
      if (!element.isConnected) return;
      element.textContent = '';
      const frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?rel=0&playsinline=1';
      frame.title = lang === 'ar' ? 'فيديو الدرس' : 'The lesson video';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      frame.loading = 'lazy';
      element.appendChild(frame);
      onSelfDeclared();
    };
    const giveUp = (): void => {
      ytApi = null;
      if (!counted) {
        counted = true;
        setFailures((count) => {
          const next = count + 1;
          saveTries(lessonId, next);
          return next;
        });
      }
      setFailed(true);
    };
    void loadYT()
      .then((YT) => {
        if (gone) return;
        // The API replaced the box with its own frame when it worked; an empty, still-connected
        // box a few seconds later means it did not.
        window.setTimeout(() => {
          if (!gone && !ready && !fellBack && element.isConnected && element.children.length === 0) fallback();
        }, 5000);
        player = new YT.Player(element, {
          videoId: id,
          host: 'https://www.youtube-nocookie.com',
          playerVars: { rel: 0, playsinline: 1 },
          events: {
            onError: () => {
              if (!gone) giveUp();
            },
            onReady: () => {
              ready = true;
              window.clearInterval(readyTimer);
              // Ready but never playing is its own dead end: the player loaded, the media never
              // starts, no error fires. A watchdog on a position that never moves closes it.
              let waitMs = 0;
              let tick = Date.now();
              let started = false;
              // A ready player takes a failure box away, but it does not clear the failure count:
              // ready fires even when the media never starts, so clearing here would make every
              // watchdog failure read as the first one and the line would never appear. The count
              // clears on real playback instead, further down.
              setFailed(false);
              onVisible = (): void => {
                tick = Date.now();
              };
              document.addEventListener('visibilitychange', onVisible);
              timer = window.setInterval(() => {
                const current = player;
                if (!current || typeof current.getCurrentTime !== 'function') return;
                const at = current.getCurrentTime();
                if (at > 0.5 && !started) {
                  started = true;
                  // Real playback: no earlier failure counts any more.
                  saveTries(lessonId, 0);
                  setFailures(0);
                }
                const tickNow = Date.now();
                if (!started) {
                  const playerState = typeof current.getPlayerState === 'function' ? current.getPlayerState() : 0;
                  // Only playing or buffering with a position that never moves is stuck. Unstarted,
                  // cued, paused or ended means the student is in control of a working player, so
                  // the stalled time goes back to zero rather than counting against them.
                  if (playerState === 1 || playerState === 3) {
                    // A hidden tab is not a stalled player, and the tab can also throttle this
                    // timer, so only visible seconds count towards the stalled time.
                    // Capped at two seconds a tick: a laptop waking from sleep, or a phone that
                    // suspends without a clean visibilitychange, can report one huge gap, and that
                    // gap is not a stalled player. Floored at zero for the same reason: a clock
                    // correction must not push the stalled time backwards.
                    if (typeof document === 'undefined' || !document.hidden) waitMs += Math.max(0, Math.min(2000, tickNow - tick));
                    // Buffering gets a longer window than playing: a slow connection is not a
                    // failure yet, and the escape line should not appear for one. The limit is the
                    // state at check time on purpose: a player flapping between buffering and
                    // playing with nothing played is a fault (flapping at zero is a fault), so it
                    // fails on the playing limit.
                    const limit = playerState === 3 ? 60000 : 30000;
                    if (waitMs >= limit) {
                      window.clearInterval(timer);
                      if (!gone) giveUp();
                      return;
                    }
                  } else {
                    waitMs = 0;
                  }
                }
                tick = tickNow;
                const now = Date.now();
                const playing = typeof current.getPlayerState === 'function' && current.getPlayerState() === 1;
                if (playing && last !== null && at > last) {
                  const rawRate = typeof current.getPlaybackRate === 'function' ? current.getPlaybackRate() : 1;
                  const rate = Number.isFinite(rawRate) && rawRate > 0 ? Math.min(4, Math.max(0.25, rawRate)) : 1;
                  const wall = (now - lastAt) / 1000;
                  const expected = wall * rate;
                  // A position that moved further than real playback could have is a seek, and a
                  // seek earns nothing: only a stretch that advanced at playback speed is credited,
                  // and never more of it than the clock allows. A throttled timer in a background
                  // tab is safe, because its wall gap grows with the position.
                  if (at - last <= expected + 0.4) {
                    const to = Math.min(at, last + expected + 0.2);
                    const next = addPlayed(state, id, current.getDuration(), last, to);
                    state = next.state;
                    // Persist the fraction too, not only the seconds that completed a slot, so a
                    // reload does not throw away most of a second on every visit.
                    if (next.changed || Math.abs(state.f - savedFraction) >= 0.2) {
                      state = mergeWatch(state, loadWatch(lessonId, id)) ?? state;
                      savedFraction = state.f;
                      saveWatch(lessonId, state);
                      report.current(watchedFraction(state));
                    }
                  } else {
                    state = state ? { ...state, f: 0 } : null;
                  }
                }
                last = at;
                lastAt = now;
              }, 1000);
            },
          },
        });
      })
      .catch(() => {
        // The API itself would not load. The video still has to play, and the fallback already
        // opened the practice on the student's word, so there is no failure box to show.
        fallback();
      });
    return () => {
      gone = true;
      window.clearInterval(readyTimer);
      window.clearInterval(timer);
      if (onVisible) document.removeEventListener('visibilitychange', onVisible);
      try {
        player?.destroy();
      } catch {
        /* the player never got as far as a frame: nothing to tear down */
      }
    };
  }, [play, id, lessonId, attempt]);

  return (
    <figure className="lvid">
      <h3 className="lvid-h">{lang === 'ar' ? 'شوف الدرس بالفيديو' : 'Watch the lesson'}</h3>
      <div className="lvbox">
        {failed ? (
          <div className="lvfail">
            <p>{lang === 'ar' ? 'الفيديو مش راضي يفتح. اتأكد من النت وجرّب تاني.' : 'The video will not load. Check your connection and try again.'}</p>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                setFailed(false);
                setAttempt((count) => count + 1);
              }}
            >
              {lang === 'ar' ? 'جرّب تاني' : 'Try again'}
            </button>
            {/* Offered only after a retry has failed too: a slow player must never show this, and a
                student whose video will not load must not be locked out of the lesson for good. */}
            {failures >= 2 && (
              <button type="button" className="plink" onClick={onSelfDeclared}>
                {lang === 'ar' ? 'الفيديو مش راضي يشتغل وعايز أكمل' : 'The video will not play and I want to continue'}
              </button>
            )}
            {failures >= 2 && (
              <p className="lvnote">
                {lang === 'ar'
                  ? 'لو دوست على السطر ده، التدريب هيفتح بكلامك إنت، مش بقياس من الصفحة، والكلام ده بيتحفظ في سجل تقدمك وبيتنقل مع كود التقدم.'
                  : 'If you take that line, the practice opens on your word rather than on anything this page measured, and that is kept on this device only.'}
              </p>
            )}
          </div>
        ) : play ? (
          <div className="lvframe">
            <div className="lvholder" ref={holder} />
          </div>
        ) : (
          <button type="button" className="lvplay" onClick={() => setPlay(true)} aria-label={lang === 'ar' ? 'شغّل فيديو الدرس' : 'Play the lesson video'}>
            <img
              src={'/video-' + id + '.jpg'}
              alt=""
              loading="lazy"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <span aria-hidden="true">▶</span>
          </button>
        )}
      </div>
      <figcaption>
        <span className="lvid-note">{note}</span>
        <a className="tap" href={watch} target="_blank" rel="noopener">{lang === 'ar' ? 'افتحه على YouTube' : 'Open on YouTube'}</a>
      </figcaption>
    </figure>
  );
}

/** A block payload only renders when it is a non-empty string. */
function textOf(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}

export default function Lesson({ lesson, lang, prog, setProg }: LessonProps) {
  const bi = (ar: string, en: string): string => (lang === 'ar' ? ar : en);
  const videoId = lesson.embed?.id ?? lesson.film?.src ?? '';
  // The fraction is kept with the lesson it belongs to, so a lesson change can never inherit the
  // previous lesson's percentage for a render and open its practice step by mistake.
  const [watch, setWatch] = useState<{ id: string; fraction: number }>({ id: lesson.id, fraction: 0 });
  const [storageOk, setStorageOk] = useState(true);
  const report = useCallback((fraction: number) => setWatch({ id: lesson.id, fraction }), [lesson.id]);
  useEffect(() => {
    setWatch({ id: lesson.id, fraction: watchedFraction(loadWatch(lesson.id, videoId)) });
    try {
      localStorage.setItem('m_watch_probe', '1');
      localStorage.removeItem('m_watch_probe');
      setStorageOk(true);
    } catch {
      setStorageOk(false);
    }
  }, [lesson.id, videoId]);
  useEffect(() => {
    const onStorage = (event: StorageEvent): void => {
      if (event.key !== 'm_watch_' + lesson.id) return;
      const fraction = watchedFraction(loadWatch(lesson.id, videoId));
      setWatch((prev) => (prev.id === lesson.id ? { id: lesson.id, fraction } : prev));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [lesson.id, videoId]);
  /**
   * A link can name a part of this lesson (#part-3). The body is its own chunk and can mount after
   * the route, so the browser's own jump may find nothing. The lesson moves to the part when the
   * heading appears, and watches for it rather than waiting a fixed time: a slow connection is
   * exactly when the jump matters, so there is no deadline to miss. The watch ends when the
   * student leaves this lesson or the page.
   */
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const jump = (): boolean => {
      const heading = document.getElementById(hash);
      if (!heading) return false;
      heading.scrollIntoView();
      return true;
    };
    if (jump()) return;
    const scope = document.getElementById('sec-learn') ?? document.body;
    const observer = new MutationObserver(() => {
      if (jump()) observer.disconnect();
    });
    observer.observe(scope, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [lesson.id]);

  /**
   * The helper answers in its own window, but the part of the lesson that covers the question is
   * written on the page. It asks for that part by its heading, so the student reads the lesson
   * rather than taking the chat's word for it: the explanation opens, the heading scrolls into
   * view and is marked for a moment, in whichever language the page is in.
   */
  useEffect(() => {
    const show = (event: Event): void => {
      const part = (event as CustomEvent<{ i?: number; t?: string }>).detail ?? {};
      const title = String(part.t ?? '').trim();
      const index = typeof part.i === 'number' ? part.i : -1;
      setSection('learn');
      window.setTimeout(() => {
        const headings = Array.from(document.querySelectorAll<HTMLElement>('#sec-learn h2'));
        // The heading by its words, or by its place in the body when the student has switched
        // language since the answer was written and the words no longer match.
        const byPosition = index >= 0 ? headings[index] : undefined;
        const target = byPosition && title && (byPosition.textContent ?? '').trim() === title
          ? byPosition
          : headings.find((heading) => title && (heading.textContent ?? '').trim() === title) ?? byPosition;
        if (!target) return;
        // Two bars stay on top of the page while it scrolls: the header and the lesson tabs. The
        // heading lands under them unless the scroll leaves room for both.
        const bars = [document.querySelector('header'), document.querySelector('.ltabs')];
        const offset = bars.reduce((total, bar) => total + (bar instanceof HTMLElement ? bar.offsetHeight : 0), 0) + 16;
        target.style.scrollMarginBlockStart = offset + 'px';
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
        target.classList.add('h-flash');
        window.setTimeout(() => target.classList.remove('h-flash'), 1800);
      }, 80);
    };
    window.addEventListener('masar:show-section', show);
    return () => window.removeEventListener('masar:show-section', show);
  }, []);
  const watched = watch.id === lesson.id ? watch.fraction : 0;
  const watchedPct = Math.min(100, Math.floor((watched * 100) / 5) * 5);
  const targetPct = Math.round(WATCH_TARGET * 100);
  const selfDeclared = Boolean(prog.decl?.[lesson.id]);
  // A marker left by the older device-only version is folded into the record, so a student who
  // declared before the flag became part of progress keeps their unlock.
  useEffect(() => {
    if (!loadLegacyDeclared(lesson.id) || prog.decl?.[lesson.id]) return;
    setProg((prev) => {
      if (prev.decl?.[lesson.id]) return prev;
      const next: Progress = { ...prev, decl: { ...(prev.decl ?? {}), [lesson.id]: true } };
      saveProg(next);
      return next;
    });
  }, [lesson.id, prog.decl, setProg]);
  const measuredWatch = watched >= WATCH_TARGET;
  // A student whose player will not load is never locked out: their own word opens the practice,
  // and the page says the unlock is self-declared rather than measured.
  const locked = isPracticeLocked({
    videoId,
    done: Boolean(prog.done[lesson.id]),
    declared: selfDeclared,
    fraction: watched,
  });
  const [tip, setTip] = useState<{ id: SectionId; label: string; x: number; y: number } | null>(null);
  const practiceItems = PRACTICE[lesson.id] ?? [];
  const [practiceStore, setPracticeStore] = useState<{
    id: string;
    rec: PracticeRecord;
    broken: boolean;
    legacy: boolean;
    unsavable: boolean;
  }>({ id: lesson.id, rec: emptyRecord(), broken: false, legacy: false, unsavable: false });
  const [practiceUnsaved, setPracticeUnsaved] = useState(false);
  useEffect(() => {
    const loaded = loadPractice(lesson.id);
    setPracticeStore({
      id: lesson.id,
      rec: loaded.record,
      broken: loaded.broken,
      legacy: loaded.legacy,
      unsavable: loaded.unsavable,
    });
    setPracticeUnsaved(false);
  }, [lesson.id]);
  // Only trust the stored practice for the lesson on screen: a stale record from the previous
  // lesson must never open this lesson's quiz.
  const practiceNow = practiceStore.id === lesson.id
    ? practiceStore
    : { id: lesson.id, rec: emptyRecord(), broken: false, legacy: false, unsavable: false };
  const practiceSummary = summarize(
    practiceItems,
    practiceNow.rec,
    practiceNow.broken,
    practiceNow.legacy,
    practiceNow.unsavable || (practiceStore.id === lesson.id && practiceUnsaved),
  );
  const practiceDone = Boolean(prog.done[lesson.id]) || practiceSummary.done;
  const setPracticeRecord = (next: PracticeRecord): void => {
    setPracticeStore({
      id: lesson.id,
      rec: next,
      broken: false,
      legacy: practiceNow.legacy,
      unsavable: practiceNow.unsavable,
    });
  };
  useEffect(() => {
    if (!tip) return;
    const clear = (): void => setTip(null);
    // Capture phase: the tab strip is its own scroll container, and a scroll inside it does not
    // bubble to the window, so a plain window listener would leave the popover behind at a stale spot.
    document.addEventListener('scroll', clear, { passive: true, capture: true });
    window.addEventListener('resize', clear);
    return () => {
      document.removeEventListener('scroll', clear, { capture: true });
      window.removeEventListener('resize', clear);
    };
  }, [tip]);
  const practiceLocked = locked;
  const quizLocked = locked || !practiceDone;
  const isLockedTab = (id: SectionId): boolean =>
    (id === 'practice' && practiceLocked) || (id === 'quiz' && quizLocked);
  const lockLabel = (id: SectionId): string =>
    id === 'quiz' && !locked ? bi('أكمل التدريب', 'Finish the practice') : bi('أكمل الشرح', 'Finish the explanation');
  const showTip = (id: SectionId, el: HTMLElement): void => {
    const rect = el.getBoundingClientRect();
    const edge = 96;
    const x = Math.min(Math.max(rect.left + rect.width / 2, edge), Math.max(edge, window.innerWidth - edge));
    setTip({ id, label: lockLabel(id), x, y: rect.bottom + 8 });
  };
  const openSection = (next: SectionId): void => {
    if (isLockedTab(next)) return;
    setTip(null);
    setSection(next);
  };
  const storeNote = storageOk
    ? ''
    : bi(
        ' المتصفح عندك مش بيحفظ تقدم الفيديو، فلو عملت تحديث للصفحة هتحتاج تتفرج تاني.',
        ' This browser is not saving your video progress, so a page reload means watching again.',
      );
  // The lesson body is its own chunk; it is primed before mount on its own page,
  // and this effect covers the cases where it is not (client-side navigation).
  const [, setBodyTick] = useState(0);
  useEffect(() => {
    if (bodyFor(lesson.id)) return;
    let live = true;
    loadLessonBody(lesson.id).then(() => {
      if (live) setBodyTick((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [lesson.id]);
  const blocks = (bodyFor(lesson.id) ?? lesson.body)?.[lang] ?? [];
  /**
   * The lesson's own headings, in order. They are the lesson's table of contents and the places
   * the helper points at, so they carry a stable id each: part-1, part-2, and so on. A lesson is a
   * long page, and on a phone the only way back to a step was to scroll for it.
   */
  const headings = useMemo(() => {
    const out: { index: number; title: string }[] = [];
    blocks.forEach((block, index) => {
      if (block[0] !== 'h') return;
      const title = (textOf(block[1]) ?? '').trim();
      if (title) out.push({ index, title });
    });
    return out;
  }, [blocks]);
  const headingId = (blockIndex: number): string | undefined => {
    const at = headings.findIndex((heading) => heading.index === blockIndex);
    return at < 0 ? undefined : 'part-' + (at + 1);
  };
  const lessonUrl = typeof window === 'undefined' ? '' : window.location.origin + pathForLesson(lesson.id);
  const reportHref =
    'mailto:masarfordata@gmail.com?subject=' +
    encodeURIComponent((lang === 'ar' ? 'خطأ في درس: ' : 'Error in lesson: ') + lesson.title.ar) +
    '&body=' +
    encodeURIComponent(
      (lang === 'ar' ? 'الدرس: ' : 'Lesson: ') + lessonUrl + '\n\n' + (lang === 'ar' ? 'اللي لقيت غلط: ' : 'What is wrong: '),
    );
  const shareLesson = async (): Promise<void> => {
    const url = window.location.origin + pathForLesson(lesson.id);
    const title = tr(lesson.title, lang);
    const text = bi('درس مجاني بالعربي على مسار: ', 'A free Arabic lesson on Masar: ') + title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
      } catch {
        /* user closed the share sheet */
      }
      return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank', 'noopener');
  };
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const [section, setSection] = useState<SectionId>('learn');
  const [platform, setPlatform] = useState<Platform>('web');
  const [hintSeen, setHintSeen] = useState(true);
  const switchRef = useRef<HTMLDivElement>(null);
  const anchorTop = useRef<number | null>(null);
  useEffect(() => {
    setPlatform(loadPlatform());
    setHintSeen(platformHintSeen());
  }, []);
  useLayoutEffect(() => {
    if (anchorTop.current === null || !switchRef.current) return;
    const diff = switchRef.current.getBoundingClientRect().top - anchorTop.current;
    anchorTop.current = null;
    if (diff) window.scrollBy(0, diff);
  }, [platform]);
  const choosePlatform = (next: Platform): void => {
    anchorTop.current = switchRef.current ? switchRef.current.getBoundingClientRect().top : null;
    setPlatform(next);
    setHintSeen(true);
    savePlatform(next);
  };
  const hasPlatforms = hasAlt(blocks);
  const quiz = lesson.quiz ?? [];
  const videos = visibleVideos(lesson.videos ?? []);
  const sources = lesson.sources ?? [];

  useEffect(() => {
    setAnswers({});
    setGraded(false);
    setSection('learn');
    const timer = setInterval(() => setProg((prev) => addTime(prev, 15)), 15000);
    return () => clearInterval(timer);
  }, [lesson.id, setProg]);

  const answered = Object.keys(answers).length;
  const right = quiz.reduce((total, question, index) => total + (answers[index] === question.a ? 1 : 0), 0);
  const allAnswered = answered === quiz.length;

  useEffect(() => {
    if (!allAnswered || graded) return;
    setGraded(true);
    setProg((prev) => {
      const next: Progress = { ...prev, q: { ...(prev.q ?? {}), [lesson.id]: { ok: right, n: quiz.length } } };
      saveProg(next);
      return next;
    });
  }, [allAnswered, graded, right, lesson.id, quiz.length, setProg]);

  // "Quiz done" is every question answered, which the site already records in prog.q so it survives
  // a reload. Passing 75% stays the separate rule for the "I can" list.
  const savedQuiz = prog.q?.[lesson.id];
  const quizDone = quiz.length > 0 && (allAnswered || Boolean(savedQuiz && savedQuiz.n === quiz.length));
  const lessonReady = !locked && practiceDone && quizDone;
  /**
   * The next lesson a student can actually open. Finishing a lesson used to drop them back on the
   * course list and leave the next step as a decision; the end of a lesson now offers the next one
   * directly, and marking the lesson done takes them there.
   */
  const nextLesson = useMemo(() => {
    const at = COURSE.lessons.findIndex((item) => item.id === lesson.id);
    return at < 0 ? undefined : COURSE.lessons.slice(at + 1).find((item) => item.ready);
  }, [lesson.id]);
  const missingSteps: string[] = [
    ...(locked ? [bi(`الفيديو (${watchedPct}% من ${targetPct}%)`, `the video (${watchedPct}% of ${targetPct}%)`)] : []),
    ...(practiceDone ? [] : [bi('التدريب', 'the practice')]),
    ...(quizDone ? [] : [bi('الاختبار', 'the quiz')]),
  ];

  const sections: { id: SectionId; label: string; count?: number }[] = [
    { id: 'learn', label: bi('الشرح', 'Lesson') },
    { id: 'practice', label: bi('تدريب', 'Practice') },
    { id: 'quiz', label: bi('اختبار', 'Quiz'), count: quiz.length },
    { id: 'videos', label: bi('فيديوهات', 'Videos'), count: videos.length },
    { id: 'sources', label: bi('مصادر', 'Sources'), count: sources.length },
  ];

  const renderBlock = (block: Block, index: number, top = true): ReactNode => {
    const [kind, value] = block;
    if (kind === 'alt') {
      const alt = value as AltBlock;
      return (
        <div key={index} className="altbox">
          {alt.web.length > 0 && (
          <div className="alt" hidden={platform !== 'web'}>
            {alt.web.map((inner, i) => renderBlock(inner, i, false))}
          </div>
          )}
          {alt.desktop.length > 0 && (
          <div className="alt" hidden={platform !== 'desktop'}>
            <p className="altlabel">
              {bi('Excel for Microsoft 365 على Windows — الخطوات من Microsoft Support، والنسخ الأقدم ممكن تختلف. ', 'Excel for Microsoft 365 on Windows — steps from Microsoft Support. Older versions may differ. ')}
              <a href="/corrections/#windows">{bi('إزاي بنكتب خطوات Windows', 'How we write the Windows steps')}</a>
            </p>
            {alt.desktop.map((inner, i) => renderBlock(inner, i, false))}
          </div>
          )}
          <p className="altsrc">
            {bi('المصدر', 'Source')}: <a href={alt.source.url} target="_blank" rel="noopener">{tr(alt.source.t, lang)}</a>
          </p>
        </div>
      );
    }

    if (kind === 'recap') {
      const recapText = textOf(value);
      if (!recapText) return null;
      return (
        <div key={index} className="bbox recap">
          <p className="bbox-k">{bi('قبل الدرس ده', 'Before this lesson')}</p>
          <p>{recapText}</p>
        </div>
      );
    }
    if (kind === 'steptext') {
      const st = value as { do?: string; steps?: string[]; why?: string; result?: string };
      const stepList = Array.isArray(st.steps) ? st.steps.filter((x) => typeof x === 'string' && x.trim() !== '') : [];
      return (
        <div key={index} className="steptext">
          {st.do ? <p><b>{bi('اعمل إيه', 'Do')}:</b> {st.do}</p> : null}
          {stepList.length > 0 ? (
            <ol className="steplist">{stepList.map((s, i) => <li key={i}>{s}</li>)}</ol>
          ) : null}
          {st.why ? <p><b>{bi('ليه', 'Why')}:</b> {st.why}</p> : null}
          {st.result ? <p><b>{bi('النتيجة المتوقعة', 'Expected result')}:</b> {st.result}</p> : null}
        </div>
      );
    }
    if (kind === 'brief') {
      const b = value as { title: string; desc: string; file: string; cols: string; q: string; expected: string };
      return (
        <div key={index} className="bbox brief">
          <p className="bbox-k">{bi('الداتا بتاعة الدرس ده', 'The data for this lesson')}</p>
          <p className="bbox-t">{b.title}</p>
          <p>{b.desc}</p>
          <p><b>{bi('الملف اللي بنشتغل عليه', 'The file we work on')}:</b> <code dir="ltr">{b.file}</code></p>
          <p>{b.cols}</p>
          <p><b>{bi('السؤال اللي بنجاوب عليه', 'The question we answer')}:</b> {b.q}</p>
          <p><b>{bi('النتيجة اللي متوقعينها', 'The result we expect')}:</b> {b.expected}</p>
        </div>
      );
    }
    if (kind === 'trap') {
      const t = value as { body: string; fix: string; extra: string };
      return (
        <div key={index} className="bbox trap">
          <p className="bbox-k">{bi('الفخ الشائع', 'The common trap')}</p>
          <p>{t.body}</p>
          <p><b>{bi('إزاي تصلحه', 'How to fix it')}:</b> {t.fix}</p>
          <p>{t.extra}</p>
        </div>
      );
    }
    if (kind === 'check') {
      const c = value as { items?: string[] };
      const items = Array.isArray(c.items) ? c.items : [];
      const checkLabel = bi('اتأكد إنك صح', 'Check that you are right');
      return (
        <div key={index} className="bbox check" role="group" aria-label={checkLabel}>
          <p className="bbox-k">{checkLabel}</p>
          <ol>{items.map((item, i) => <li key={i}>{item}</li>)}</ol>
        </div>
      );
    }
    const plain = textOf(value);
    // Only a top-level heading is a part of the lesson: a heading nested inside a platform block
    // is rendered twice and would share an id with the block at the same index.
    if (kind === 'h') return plain ? <h2 key={index} id={top ? headingId(index) : undefined}>{plain}</h2> : null;
    if (kind === 'p') return plain ? <p key={index}>{plain}</p> : null;
    if (kind === 'note') return plain ? <p key={index} className={note}>{plain}</p> : null;
    if (kind === 'data') {
      const d = value as { title: string; by?: string; pageUrl?: string; license?: string; licenseUrl?: string; files?: string[]; downloadUrl: string; downloadName: string; note: { ar: string; en: string } };
      return (
        <div key={index} className="dcard">
          <div className="dcard-h"><b>{d.title}</b>{d.by && <span className="dcard-by">{bi('بواسطة', 'by')} <bdi>{d.by}</bdi></span>}</div>
          <p className="dcard-note">{lang === 'ar' ? d.note.ar : d.note.en}</p>
          {d.files && d.files.length > 1 ? (
            <div className="dcard-dls">
              {d.files.map((f) => (
                <a key={f} className={f === d.downloadName ? 'dcard-dl' : 'dcard-dl alt'} href={'/data/' + f} download={f}>
                  <span>{bi('حمّل', 'Download')}</span> <code>{f}</code>
                </a>
              ))}
            </div>
          ) : (
            <a className="dcard-dl" href={d.downloadUrl} download={d.downloadName}>{bi('حمّل الملف من هنا', 'Download the file here')}{d.files && d.files.length ? ' · ' + d.downloadName : ''}</a>
          )}
          <p className="dcard-hint">{bi('لو الملف اتفتح كنص بدل ما يتحمّل، افتح الصفحة في متصفح عادي (Chrome أو Safari) وحمّله من هناك.', 'If the file opens as text instead of downloading, open this page in a regular browser (Chrome or Safari) and download it there.')}</p>
          {d.pageUrl && d.licenseUrl && <div className="dcard-links">
            <a href={d.pageUrl} target="_blank" rel="noopener">{bi('صفحة الداتا على Kaggle', 'Dataset page on Kaggle')}</a>
            <a href={d.licenseUrl} target="_blank" rel="noopener">{bi('رخصة ODC-By 1.0', 'ODC-By 1.0 license')}</a>
          </div>}
          {d.pageUrl && d.licenseUrl && <p className="dcard-attr">
            Perfume E-Commerce Dataset 2024 by kanchana1990, Kaggle,{' '}
            <a href={d.licenseUrl} target="_blank" rel="noopener">ODC-By 1.0</a>.{' '}
            {bi('الملفات زي ما هي من غير تعديل.', 'Files are unmodified.')}
          </p>}
        </div>
      );
    }
    if (kind === 'ol' || kind === 'ul') {
      const items = Array.isArray(value) ? value.map((item) => String(item)) : [];
      const List = kind === 'ol' ? 'ol' : 'ul';
      return <List key={index} className="blist">{items.map((item, i) => <li key={i}>{item}</li>)}</List>;
    }
    return null;
  };

  return (
    <article className="lesson">
      <header className="lhead">
        <a className="lback" href="/course/">← {bi('كل الدروس', 'All lessons')}</a>
        <h1>{tr(lesson.title, lang)}</h1>
        <p className="lmeta">{lesson.mins} {bi('دقيقة', 'min')} · {bi('الدرس', 'Lesson')} {lesson.id.replace('l', '')}</p>
        {lesson.testedOn && (
          <p className="ltested">{bi('اتجرّب على Excel للويب، ', 'Tested in Excel for the web, ')}{lesson.testedOn}</p>
        )}
        {hasPlatforms && (
          <div className="plat" ref={switchRef}>
            <span className="platq" id="platq">{bi('بتستخدم Excel على الكمبيوتر؟', 'Using desktop Excel?')}</span>
            <div className="platseg" role="group" aria-labelledby="platq">
              <button type="button" aria-pressed={platform === 'web'} onClick={() => choosePlatform('web')}>
                {bi('Excel للويب', 'Excel for the web')}
              </button>
              <button type="button" aria-pressed={platform === 'desktop'} onClick={() => choosePlatform('desktop')}>
                {bi('Excel على Windows', 'Excel on Windows')}
              </button>
            </div>
            {!hintSeen && (
              <p className="plathint">{bi('الدرس مكتوب على Excel للويب. اختار Excel على Windows عشان تشوف الخطوات المختلفة.', 'The lesson is written for Excel for the web. Pick Excel on Windows to see the steps that differ.')}</p>
            )}
          </div>
        )}
        {lesson.film ? (
          <LessonFilm film={lesson.film} lessonId={lesson.id} lang={lang} onWatch={report} />
        ) : lesson.embed ? (
          <LessonVideo
            id={lesson.embed.id}
            lessonId={lesson.id}
            note={tr(lesson.embed.note, lang)}
            lang={lang}
            onWatch={report}
            onSelfDeclared={() => {
              setProg((prev) => {
                if (prev.decl?.[lesson.id]) return prev;
                const next: Progress = { ...prev, decl: { ...(prev.decl ?? {}), [lesson.id]: true } };
                saveProg(next);
                return next;
              });
            }}
          />
        ) : lesson.videoPending ? (
          <p className="lvideo-pending">
            {bi(
              'شرح الدرس بالفيديو لسه بيتصوّر، وهياخد مكانه هنا أول ما ينزل. الدرس كامل من غيره، والخطوات والتمارين كلها مفتوحة.',
              'The walkthrough film for this lesson is still being recorded and will sit here when it lands. The lesson is complete without it, and every step and practice item is open.',
            )}
          </p>
        ) : null}
        <div className="lactions">
          <p className="lrep">
            <a href={reportHref}>{bi('بلّغ عن غلط في الدرس', 'Report a mistake in this lesson')}</a>
          </p>
          <button type="button" className="lshare" onClick={() => void shareLesson()}>
            {bi('شارك الدرس', 'Share lesson')}
          </button>
        </div>
      </header>

      <nav className="ltabs" aria-label={bi('أقسام الدرس', 'Lesson sections')}>
        {sections.map((item) => {
          const tabLocked = isLockedTab(item.id);
          return (
            <button
              key={item.id}
              className={'ltab' + (section === item.id ? ' on' : '') + (tabLocked ? ' locked' : '')}
              aria-current={section === item.id ? 'page' : undefined}
              aria-disabled={tabLocked || undefined}
              aria-describedby={tabLocked && tip?.id === item.id ? 'ltab-tip' : undefined}
              onMouseEnter={(event) => {
                if (tabLocked) showTip(item.id, event.currentTarget);
              }}
              onMouseLeave={() => setTip(null)}
              onFocus={(event) => {
                if (tabLocked) showTip(item.id, event.currentTarget);
              }}
              onBlur={() => setTip(null)}
              onClick={(event) => {
                if (tabLocked) {
                  showTip(item.id, event.currentTarget);
                  return;
                }
                openSection(item.id);
              }}
            >
              {item.label}
              {typeof item.count === 'number' && item.count > 0 && <span className="lcount">{item.count}</span>}
            </button>
          );
        })}
      </nav>

      {tip && (
        <span className="ltab-tip" id="ltab-tip" role="tooltip" style={{ left: tip.x, top: tip.y }}>
          {tip.label}
        </span>
      )}

      {section === 'learn' && (
        <section className="lsec" id="sec-learn">
          {headings.length > 2 && (
            <nav className="ltoc" aria-label={bi('اللي في الدرس ده', 'In this lesson')}>
              <p className="ltoc-h">{bi('اللي في الدرس ده', 'In this lesson')}</p>
              <ol>
                {headings.map((heading, at) => (
                  <li key={heading.index}><a href={'#part-' + (at + 1)}>{heading.title}</a></li>
                ))}
              </ol>
            </nav>
          )}
          {blocks.map((block, index) => renderBlock(block, index))}
          <div className="lnext">
            {locked ? (
              <p className="lwatch" id="lwatch-practice" aria-live="polite">
                {bi(
                  `زر التدريب بيفتح بعد ما تتفرج على ${targetPct}% من الفيديو. الوقت بيتحسب من التشغيل هنا في الصفحة، مش من النزول لآخر الدرس. إنت عند ${watchedPct}%.${storeNote}`,
                  `The practice step opens once you have watched ${targetPct}% of the video. Only time that plays here on the page counts, not scrolling to the end. You are at ${watchedPct}%.${storeNote}`,
                )}
              </p>
            ) : (
              <button type="button" className="btn next" onClick={() => openSection('practice')}>
                {bi('خلصت الشرح، نروح للتدريب', 'Done reading, go to practice')}
              </button>
            )}
          </div>
        </section>
      )}

      {section === 'practice' && (
        <section className="lsec" id="sec-practice">
          <h2>{bi('تمرين وتدريب', 'Exercise and practice')}</h2>
          {selfDeclared && !measuredWatch && (
            <p className="psum" role="status">
              {bi(
                'التدريب مفتوح لأنك قلت إن الفيديو مش راضي يشتغل وعايز تكمل. ده كلامك إنت، مش قياس من الصفحة.',
                'The practice is open because you said the video would not play and you wanted to continue. That is your word, not something this page measured.',
              )}
            </p>
          )}
          {lesson.exercise && (
            <div className="ex">
              <b>{bi('تمرين الدرس', 'Lesson exercise')}:</b> {tr(lesson.exercise, lang)}
            </div>
          )}
          {practiceItems.length > 0 ? (
            <Practice
              lessonId={lesson.id}
              lang={lang}
              items={practiceItems}
              record={practiceNow.rec}
              broken={practiceNow.broken}
              legacy={practiceNow.legacy}
              unsavable={practiceNow.unsavable || (practiceStore.id === lesson.id && practiceUnsaved)}
              setProg={setProg}
              onRecord={setPracticeRecord}
              onUnsaved={() => setPracticeUnsaved(true)}
            />
          ) : (
            <>
              {lesson.exerciseTasks && lesson.exerciseTasks.length > 0 && (
                <ol className="tasks">
                  {lesson.exerciseTasks.map((task, i) => <li key={i}>{tr(task, lang)}</li>)}
                </ol>
              )}
              {lesson.exerciseAnswers && lesson.exerciseAnswers.length > 0 && (
                <div className="bbox answers" role="group" aria-label={bi('الحل النهائي', 'The answers')}>
                  <p className="bbox-k">{bi('الحل النهائي', 'The answers')}</p>
                  <ol>{lesson.exerciseAnswers.map((item, i) => <li key={i}>{tr(item, lang)}</li>)}</ol>
                </div>
              )}
            </>
          )}
          <Drills lessonId={lesson.id} lang={lang} setProg={setProg} />
          <div className="lnext">
            <button
              type="button"
              className="btn next"
              aria-disabled={practiceDone ? undefined : true}
              onClick={() => {
                if (!practiceDone) return;
                setSection('quiz');
              }}
            >
              {practiceDone ? bi('دلوقتي اختبر نفسك', 'Now take the quiz') : bi('كمّل التدريب الأول', 'Finish the practice first')}
            </button>
          </div>
        </section>
      )}

      {section === 'quiz' && (
        <section className="lsec" id="sec-quiz">
          <h2>{bi('اختبر نفسك', 'Quick quiz')}</h2>
          {quiz.map((question, index) => (
            <div className="q" key={question.q.ar}>
              <b>{tr(question.q, lang)}</b>
              {trList(question.o, lang).map((option, choice) => (
                <label key={option} className={'opt' + (answers[index] === choice ? ' sel' : '')}>
                  <input
                    type="radio"
                    name={'q' + index}
                    checked={answers[index] === choice}
                    onChange={() => setAnswers((prev) => ({ ...prev, [index]: choice }))}
                  />{' '}{option}
                </label>
              ))}
              {answers[index] !== undefined && (
                <p className={'fb ' + (answers[index] === question.a ? 'ok' : 'bad')} role="status" aria-live="polite">
                  <span className="fbmark" aria-hidden="true">{answers[index] === question.a ? '✓' : '✗'}</span>
                  <b className="fbword">{answers[index] === question.a ? bi('صح', 'Correct') : bi('مش صح', 'Not quite')}</b>
                  {' '}{tr(question.e, lang)}
                </p>
              )}
            </div>
          ))}
          {allAnswered && (
            <p className="lscore"><b>{bi('النتيجة', 'Score')}: <span className="num-run">{right}/{quiz.length}</span></b></p>
          )}
          <div className="lnext">
            <button type="button" className="btn next" onClick={() => setSection('videos')}>
              {bi('فيديوهات الدرس', 'Lesson videos')}
            </button>
          </div>
        </section>
      )}

      {section === 'videos' && (
        <section className="lsec" id="sec-videos">
          <h2>{bi('فيديوهات الدرس', 'Lesson videos')}</h2>
          <p className="exp">
            {bi('كل فيديو هنا متأكد إنه شغال ومتاح ومطابق للدرس.', 'Every video here is checked to be live, public and on topic.')}
          </p>
          {!videos.length && (
            <p className="exp">{bi('الدرس ده مش محتاج فيديو: الخطوات كلها مكتوبة فوق بالتفصيل.', 'This lesson needs no video: every step is written out above.')}</p>
          )}
          {videos.length ? (
            <div className="vids">
              {videos.map((video) => {
                const id = ytId(video.url);
                return (
                  <a key={video.url} className="vid" href={video.url} target="_blank" rel="noopener">
                    <img src={'https://i.ytimg.com/vi/' + (id ?? '') + '/hqdefault.jpg'} alt="" loading="lazy" />
                    <span><b>{video.title}</b><small>{tr(video.note, lang)}</small></span>
                    <em>{video.lang === 'ar' ? 'عربي' : 'EN'}</em>
                  </a>
                );
              })}
            </div>
          ) : (
            <p className={note}>{bi('مفيش فيديوهات متاحة للدرس ده دلوقتي.', 'No videos available for this lesson right now.')}</p>
          )}
          <div className="lnext">
            <button type="button" className="btn next" onClick={() => setSection('sources')}>
              {bi('المصادر الرسمية', 'Official sources')}
            </button>
          </div>
        </section>
      )}

      {section === 'sources' && (
        <section className="lsec" id="sec-sources">
          <h2>{bi('المصادر الرسمية', 'Official sources')}</h2>
          {!sources.length && (
            <p className="exp">{bi('مفيش مصادر خارجية في الدرس ده.', 'No external sources for this lesson.')}</p>
          )}
          <ul className="srcs">
            {sources.map((source) => (
              <li key={source.url}><a href={source.url} target="_blank" rel="noopener">{tr(source.t, lang)}</a></li>
            ))}
          </ul>
          <div className="lnext">
            <p className="lwatch" id="lwatch-note" aria-live="polite">
              {prog.done[lesson.id]
                ? bi('الدرس ده متعلّم إنه خلص.', 'This lesson is marked done.')
                : lessonReady
                ? bi(
                    'خلصت الشرح والتدريب والاختبار، تقدر تعلّم الدرس خلص.',
                    'You finished the explanation, the practice and the quiz, so you can mark the lesson done.',
                  )
                : bi(
                    `تعلّم الدرس خلص بيفتح بعد ما تخلص الشرح والتدريب والاختبار. ناقص عندك: ${missingSteps.join('، ')}.${locked ? storeNote : ''}`,
                    `Marking the lesson done opens once you finish the explanation, the practice and the quiz. Still missing: ${missingSteps.join(', ')}.${locked ? storeNote : ''}`,
                  )}
            </p>
            <a className="btn alt" href={withLang('/course/', lang)}>{bi('كل الدروس', 'All lessons')}</a>
            {prog.done[lesson.id] && nextLesson ? (
              <button
                type="button"
                className="btn"
                onClick={() => navigate(withLang(pathForLesson(nextLesson.id), lang))}
              >
                {bi('الدرس الجاي: ', 'Next lesson: ')}{tr(nextLesson.title, lang)}
              </button>
            ) : (
              <button
                type="button"
                className="btn"
                aria-disabled={lessonReady ? undefined : true}
                aria-describedby="lwatch-note"
                onClick={() => {
                  if (!lessonReady) return;
                  // Saved before the page changes: the lesson unmounts on the way to the next one,
                  // and a save left inside the state updater may never run.
                  const next: Progress = { ...prog, done: { ...prog.done, [lesson.id]: true } };
                  saveProg(next);
                  setProg(next);
                  navigate(withLang(nextLesson ? pathForLesson(nextLesson.id) : '/course/', lang));
                }}
              >
                {prog.done[lesson.id] ? <span aria-hidden="true">✓ </span> : ''}
                {nextLesson
                  ? bi('علّمه خلص وروح للدرس الجاي', 'Mark done and go to the next lesson')
                  : bi('خلصت الدرس', 'Mark as done')}
              </button>
            )}
          </div>
        </section>
      )}
    </article>
  );
}
