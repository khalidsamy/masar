/**
 * Component classes, built from Tailwind utilities.
 *
 * Every class here is a utility string, not a rule in a stylesheet: `cx` merges
 * them with tailwind-merge so a call site can override one property without
 * fighting the base, and like elements share one definition instead of copies.
 */
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Join utility strings, last one winning on conflicts. */
export const cx = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));

/** Note / info callout. */
export const note =
  'rounded-[var(--radius-sm)] p-[var(--space-4)] text-[length:var(--text-sm)] leading-[var(--lh-sm)] [max-inline-size:68ch] my-[var(--space-4)] bg-[var(--info-soft)] [border-inline-start:3px_solid_var(--info)]';

/** Small pill on the deep ground (profile header). */
export const pill2 =
  'bg-[var(--on-deep-track)] border border-[color:var(--on-deep-line)] rounded-[var(--radius-full)] px-[var(--space-2)] py-[2px] text-[length:var(--text-caption)] text-[color:var(--on-deep)]';

/** The pill that carries the streak: filled with the gold chip. */
export const pill2Fire =
  'bg-[var(--video-chip)] border-[color:var(--video-chip)] text-[color:var(--video-chip-ink)]';
