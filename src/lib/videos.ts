import statusFile from '../data/video-status.json';

interface VideoStatus {
  ok: boolean;
  title: string;
  author: string;
  checkedAt: string;
  reason: string;
}

interface StatusFile {
  generatedAt: string;
  maxAgeDays: number;
  entries: Record<string, VideoStatus>;
}

const status = statusFile as StatusFile;
const DAY = 24 * 60 * 60 * 1000;

/** Pull the YouTube id out of a watch or short link. */
export function videoId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  return match?.[1] ?? null;
}

/**
 * A video may be shown only when the checker confirmed it is public,
 * embeddable and on topic, and that confirmation is still fresh.
 */
export function isVerifiedVideo(url: string, now: number = Date.now()): boolean {
  const id = videoId(url);
  if (!id) return false;
  const entry = status.entries[id];
  if (!entry || !entry.ok) return false;
  const age = now - new Date(entry.checkedAt).getTime();
  return Number.isFinite(age) && age >= 0 && age <= status.maxAgeDays * DAY;
}

/** Filter any list of videos down to the verified ones. */
export function visibleVideos<T extends { url: string }>(list: T[], now: number = Date.now()): T[] {
  return list.filter((item) => isVerifiedVideo(item.url, now));
}

/** When the whole registry was last refreshed. */
export function lastChecked(): string {
  return status.generatedAt;
}
