/**
 * Spaced review ("From Memory"): which letters to sign again, and when.
 * Pure. The design and the reasons are in docs/learning-strategy.md.
 *
 * CONTRACT (written by Claude; implementation below by Fireworks).
 */
import { LETTER_FAMILY, type HandFamily } from './context';
import { SIGN_LETTERS, type SignLetter } from './hand';
import type { Progress, SignRecord } from './progress';

/** Days until the next review after a clean answer moves a letter INTO this box. */
export const REVIEW_DAYS: Readonly<Record<number, number>> = { 2: 1, 3: 3, 4: 7, 5: 14, 6: 30 };
export const REVIEW_MAX_BOX = 6;
export const REVIEW_SESSION_SIZE = 6;
export const REVIEW_CONTRAST_MAX = 2;

export type ReviewCard = {
  letter: SignLetter;
  /** True when the letter is due, so the answer moves its schedule. */
  graded: boolean;
};

export type ReviewQueue = {
  /** 'due': something is due. 'free': nothing due, extra practice. 'empty': no letter is scheduled yet. */
  mode: 'due' | 'free' | 'empty';
  cards: ReviewCard[];
};

export type ReviewSummary = {
  /** Letters due now (not capped). */
  dueCount: number;
  /** Letters with box >= 1. */
  scheduled: number;
  /** Whole days until the next letter is due; null when something is due now or nothing is scheduled. */
  nextInDays: number | null;
};

/** A local YYYY-MM-DD date plus `days` (may be negative). UTC date math, so DST never shifts it. */
export type AddDays = (date: string, days: number) => string;
/** box >= 1 and (due is null or due <= today). */
export type IsDue = (record: SignRecord, today: string) => boolean;
export type BuildReviewQueue = (p: Progress, today: string) => ReviewQueue;
export type ReviewSummaryOf = (p: Progress, today: string) => ReviewSummary;

/** Local YYYY-MM-DD plus `days`, by UTC date math so DST never shifts a due date. */
export const addDays: AddDays = (date, days) => {
  const parts = date.split('-');
  const t = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) + days * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
};

/** box >= 1 and (due is null or due <= today). */
export const isDue: IsDue = (record, today) =>
  record.box >= 1 && (record.due === null || record.due <= today);

/** SIGN_LETTERS position, for tie-breaks. */
const LETTER_ORDER = new Map(SIGN_LETTERS.map((letter, i) => [letter, i] as const));

/** Weakest first: box ascending, then due ascending (null = due now, first), then SIGN_LETTERS order. */
const bySchedule = (p: Progress) => (a: SignLetter, b: SignLetter): number => {
  const ra = p.deck[a];
  const rb = p.deck[b];
  if (ra.box !== rb.box) return ra.box - rb.box;
  const da = ra.due ?? '';
  const db = rb.due ?? '';
  if (da !== db) return da < db ? -1 : 1;
  return (LETTER_ORDER.get(a) ?? 0) - (LETTER_ORDER.get(b) ?? 0);
};

/**
 * Family groups in the order of each group's first chosen letter; inside a
 * group the chosen letters (in their order) come first, then the partners.
 */
const emitGrouped = (chosen: SignLetter[], partners: SignLetter[], chosenGraded: boolean): ReviewCard[] => {
  const cards: ReviewCard[] = [];
  const emitted = new Set<HandFamily>();
  for (const letter of chosen) {
    const family = LETTER_FAMILY[letter];
    if (emitted.has(family)) continue;
    emitted.add(family);
    for (const c of chosen) {
      if (LETTER_FAMILY[c] === family) cards.push({ letter: c, graded: chosenGraded });
    }
    for (const partner of partners) {
      if (LETTER_FAMILY[partner] === family) cards.push({ letter: partner, graded: false });
    }
  }
  return cards;
};

/**
 * The next From Memory round: the due letters, weakest box first, at most
 * REVIEW_SESSION_SIZE of them, each optionally joined by a not-due look-alike
 * partner for contrast (at most REVIEW_CONTRAST_MAX in total). With nothing
 * due but something scheduled, a free round of the weakest scheduled letters
 * (graded false, nothing recorded). With nothing scheduled, an empty round.
 */
export const buildReviewQueue: BuildReviewQueue = (p, today) => {
  const scheduled = SIGN_LETTERS.filter((letter) => p.deck[letter].box >= 1);
  if (scheduled.length === 0) return { mode: 'empty', cards: [] };

  const due = scheduled.filter((letter) => isDue(p.deck[letter], today)).sort(bySchedule(p));
  if (due.length === 0) {
    const chosen = scheduled.sort(bySchedule(p)).slice(0, REVIEW_SESSION_SIZE);
    return { mode: 'free', cards: emitGrouped(chosen, [], false) };
  }
  const chosen = due.slice(0, REVIEW_SESSION_SIZE);

  // Contrast partners: for each chosen letter in order, its lowest-box
  // look-alike (ties: SIGN_LETTERS order) that is scheduled, not due and not
  // already in the queue; stop once REVIEW_CONTRAST_MAX were added. A due
  // letter that did not fit in the session is never a partner.
  const inQueue = new Set<SignLetter>(chosen);
  const partners: SignLetter[] = [];
  for (const letter of chosen) {
    if (partners.length >= REVIEW_CONTRAST_MAX) break;
    const family = LETTER_FAMILY[letter];
    let pick: SignLetter | null = null;
    for (const member of SIGN_LETTERS) {
      if (inQueue.has(member) || LETTER_FAMILY[member] !== family) continue;
      const record = p.deck[member];
      if (record.box < 1 || isDue(record, today)) continue;
      if (pick === null || record.box < p.deck[pick].box) pick = member;
    }
    if (pick !== null) {
      inQueue.add(pick);
      partners.push(pick);
    }
  }

  return { mode: 'due', cards: emitGrouped(chosen, partners, true) };
};

/**
 * Counts for the review badge: letters due now (uncapped), letters
 * scheduled, and whole days to the next due date (null when something is
 * due now or nothing is scheduled).
 */
export const reviewSummary: ReviewSummaryOf = (p, today) => {
  let dueCount = 0;
  let scheduled = 0;
  let nextInDays: number | null = null;
  for (const letter of SIGN_LETTERS) {
    const record = p.deck[letter];
    if (record.box < 1) continue;
    scheduled++;
    if (isDue(record, today)) {
      dueCount++;
    } else if (record.due !== null) {
      const days = Math.round(
        (Date.parse(`${record.due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000,
      );
      if (nextInDays === null || days < nextInDays) nextInDays = days;
    }
  }
  return { dueCount, scheduled, nextInDays: dueCount > 0 ? null : nextInDays };
};
