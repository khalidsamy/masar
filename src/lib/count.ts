/**
 * Anonymous usage counter.
 *
 * One beacon per device-day per event, so a "visit" is one device counted once a day.
 * Nothing is stored on the device except the day marker, and nothing is sent that could
 * identify a visitor: the endpoint keeps only (UTC day, event name, count).
 * Counting is off for Do Not Track and Global Privacy Control, which is what the panel says.
 */
const ENDPOINT = 'https://masar-count.masarlearn.workers.dev/api/c';

type PrivacyNavigator = Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };

function optedOut(): boolean {
  if (typeof navigator === 'undefined') return true;
  const nav = navigator as PrivacyNavigator;
  return nav.doNotTrack === '1' || nav.msDoNotTrack === '1' || nav.globalPrivacyControl === true;
}

function utcDay(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** True the first time this device claims the key today. Storage blocked means skip, never double count. */
function claimToday(key: string): boolean {
  const full = 'm_c_' + key;
  try {
    const today = utcDay();
    if (localStorage.getItem(full) === today) return false;
    localStorage.setItem(full, today);
    return true;
  } catch {
    return false;
  }
}

/** True the first time this device claims the key at all. */
function claimOnce(key: string): boolean {
  const full = 'm_c_' + key;
  try {
    if (localStorage.getItem(full) === '1') return false;
    localStorage.setItem(full, '1');
    return true;
  } catch {
    return false;
  }
}

function send(event: string): void {
  try {
    if (typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(ENDPOINT, event);
      return;
    }
    void fetch(ENDPOINT, { method: 'POST', body: event, keepalive: true, mode: 'no-cors' });
  } catch {
    /* counting is best effort: a blocked beacon changes nothing for the visitor */
  }
}

const LESSON = /^l[1-9]$/;

export function countVisit(): void {
  if (optedOut() || !claimToday('visit')) return;
  send('visit');
}

/** A lesson was opened on this device today. */
export function countLessonView(id: string): void {
  if (!LESSON.test(id) || optedOut() || !claimToday('view_' + id)) return;
  send('lesson_view:' + id);
}

/** The visitor pressed "Mark as done" on this lesson. Sent once per device. */
export function countLessonDone(id: string): void {
  if (!LESSON.test(id) || optedOut() || !claimOnce('done_' + id)) return;
  send('lesson_done:' + id);
}
