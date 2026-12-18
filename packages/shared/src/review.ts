/**
 * Spaced review ("From Memory"): which letters to sign again, and when.
 * Pure. The design and the reasons are in docs/learning-strategy.md.
 *
 * CONTRACT (written by Claude; implementation below by Fireworks).
 */
import { LETTER_FAMILY } from './context';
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
