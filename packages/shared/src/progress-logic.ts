import {
  XP,
  MASTERY_HITS,
  PHASE_2_MASTERY,
  type ApplyProgressEvent,
  type InitialProgress,
  type IsPackUnlocked,
  type Mastery,
  type NormalizeProgress,
  type Progress,
  type ProgressEvent,
  type ReviewOutcome,
  type SignPhaseOf,
  type SignRecord,
  type UnlockedLetters,
} from './progress';
import { LETTER_PACKS, SIGN_LETTERS, type SignLetter } from './hand';
import { REVIEW_DAYS, REVIEW_MAX_BOX, addDays, isDue } from './review';

/**
 * Level thresholds: finishing level n (i.e. reaching level n+1) requires a
 * cumulative total of 100 * n * (n + 1) / 2 xp. Equivalently, the cumulative
 * xp required to BE at level n is threshold(n) = 100 * (n - 1) * n / 2.
 * So level 1 starts at 0 xp, level 2 at 100 xp, level 3 at 300 xp, level 4 at
 * 600 xp, and so on (the cost of level n -> n+1 is 100 * n xp).
 */
function levelThreshold(level: number): number {
  return (100 * (level - 1) * level) / 2;
}

/**
 * Map total xp to the current level, xp earned into that level, and xp still
 * needed for the next level. Pure.
 */
export function levelFromXp(xp: number): {
  level: number;
  intoLevel: number;
  forNext: number;
} {
  // Largest n with levelThreshold(n) <= xp.
  const level = Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2);
  const intoLevel = xp - levelThreshold(level);
  const forNext = levelThreshold(level + 1) - xp;
  return { level, intoLevel, forNext };
}

/** Yesterday of a local YYYY-MM-DD date string, via UTC date math. */
function yesterdayOf(today: string): string {
  return addDays(today, -1);
}

/**
 * Fresh progress: no xp, no streak, all letters 'new', no endings.
 * Returns a new object each call.
 */
export const initialProgress: InitialProgress = () => {
  const deck: Record<SignLetter, SignRecord> = {} as Record<SignLetter, SignRecord>;
  for (const letter of SIGN_LETTERS) {
    deck[letter] = { mastery: 'new', hits: 0, bestMs: null, box: 0, due: null };
  }
  return {
    xp: 0,
    streak: 0,
    lastPlayed: null,
    deck,
    endings: [],
  };
};

/** Mastery from confirmed hits; never below 'seen'. */
function masteryFromHits(hits: number): Mastery {
  if (hits >= MASTERY_HITS.fluent) return 'fluent';
  if (hits >= MASTERY_HITS.practiced) return 'practiced';
  return 'seen';
}

/** Rank of each mastery on the ladder new < seen < practiced < fluent. */
const MASTERY_RANK: Record<Mastery, number> = {
  new: 0,
  seen: 1,
  practiced: 2,
  fluent: 3,
};

/**
 * Learning phase of a sign, per letter. Pure.
 * Phase 2 (from memory) once the record's mastery is at or above
 * PHASE_2_MASTERY on the ladder, else phase 1 (guided).
 */
export const signPhase: SignPhaseOf = (record) =>
  MASTERY_RANK[record.mastery] >= MASTERY_RANK[PHASE_2_MASTERY] ? 2 : 1;

/**
 * Is this letter pack unlocked? Pure.
 * Pack 0 is always unlocked. Pack n > 0 unlocks once EVERY letter of pack n-1
 * is in phase 2 (practiced from memory) and pack n-1 is itself unlocked.
 * Unknown packs are locked.
 */
export const isPackUnlocked: IsPackUnlocked = (p, pack) => {
  if (pack === 0) return true;
  if (!Number.isInteger(pack) || pack < 0 || pack >= LETTER_PACKS.length) return false;
  const prevPack = LETTER_PACKS[pack - 1];
  if (!prevPack) return false;
  return (
    isPackUnlocked(p, pack - 1) &&
    prevPack.every((letter) => signPhase(p.deck[letter]) === 2)
  );
};

/**
 * Letters of all unlocked packs, in SIGN_LETTERS order. Pure.
 * Unlocked packs always form a prefix (pack n requires pack n-1), and
 * SIGN_LETTERS is LETTER_PACKS flattened, so walking the packs in order
 * yields SIGN_LETTERS order.
 */
export const unlockedLetters: UnlockedLetters = (p) => {
  const out: SignLetter[] = [];
  for (let i = 0; i < LETTER_PACKS.length; i++) {
    if (!isPackUnlocked(p, i)) continue;
    const pack = LETTER_PACKS[i];
    if (!pack) continue;
    out.push(...pack);
  }
  return out;
};

/**
 * Deep-ish copy of the deck: a new deck object with a fresh record object for
 * every letter, so the result never shares mutable structure with the input.
 */
function copyDeck(deck: Record<SignLetter, SignRecord>): Record<SignLetter, SignRecord> {
  const out: Record<SignLetter, SignRecord> = {} as Record<SignLetter, SignRecord>;
  for (const letter of SIGN_LETTERS) {
    out[letter] = { ...deck[letter] };
  }
  return out;
}

/**
 * One From Memory outcome on a letter that is due (docs/learning-strategy.md
 * section 3). clean: one box up (capped at REVIEW_MAX_BOX), scheduled by
 * REVIEW_DAYS. peeked: one box down, never below 1, due tomorrow. missed: the
 * box is kept, due tomorrow (a miss never moves a letter down). No XP.
 */
function applyReviewOutcome(record: SignRecord, outcome: ReviewOutcome, today: string): void {
  if (outcome === 'clean') {
    const box = Math.min(REVIEW_MAX_BOX, record.box + 1);
    record.box = box;
    record.due = addDays(today, REVIEW_DAYS[box] ?? 30);
  } else if (outcome === 'peeked') {
    record.box = Math.max(1, record.box - 1);
    record.due = addDays(today, 1);
  } else {
    record.due = addDays(today, 1);
  }
}

/**
 * Pure, immutable progress reducer. Never mutates `p`; returns a new Progress
 * with no shared mutable structure with the input (deck records and endings
 * array are always copied).
 * Every event updates the daily streak and lastPlayed.
 */
export const applyProgressEvent: ApplyProgressEvent = (p, e, today) => {
  // Streak by date.
  let streak: number;
  if (p.lastPlayed === today) {
    streak = p.streak;
  } else if (p.lastPlayed !== null && p.lastPlayed === yesterdayOf(today)) {
    streak = p.streak + 1;
  } else {
    streak = 1;
  }

  let xp = p.xp;
  const deck = copyDeck(p.deck);
  const endings = [...p.endings];

  switch (e.type) {
    case 'lesson-viewed': {
      xp += XP.lessonViewed;
      const prev = deck[e.letter];
      prev.mastery = prev.mastery === 'new' ? 'seen' : prev.mastery;
      break;
    }
    case 'sign-confirmed': {
      const prev = deck[e.letter];
      if (e.exact === false) {
        // A "close" sign: look-alike family, details unclear. It earns only
        // XP.closeSign (never a fast bonus), does not count toward hits,
        // bestMs or mastery, but a 'new' letter still becomes 'seen'.
        xp += XP.closeSign;
        prev.mastery = prev.mastery === 'new' ? 'seen' : prev.mastery;
        break;
      }
      const hits = prev.hits + 1;
      xp += XP.signConfirmed + (e.ms < 1500 ? XP.fastSignBonus : 0);
      prev.hits = hits;
      prev.mastery = masteryFromHits(hits);
      prev.bestMs = prev.bestMs === null ? e.ms : Math.min(prev.bestMs, e.ms);
      // Spaced review (docs/learning-strategy.md section 3): the hit that
      // makes a letter practiced (or fluent) schedules it; an exact spell of
      // a due letter counts as a clean review. Nothing else moves the
      // schedule.
      if (prev.box === 0 && (prev.mastery === 'practiced' || prev.mastery === 'fluent')) {
        prev.box = 1;
        prev.due = today;
      } else if (e.source === 'spell' && isDue(prev, today)) {
        applyReviewOutcome(prev, 'clean', today);
      }
      break;
    }
    case 'word-spelled': {
      xp += Math.max(
        XP.wordSpelledMin,
        XP.wordSpelled - XP.wordCloseLetterPenalty * e.closeCount,
      );
      break;
    }
    case 'story-choice': {
      xp += XP.storyChoice;
      break;
    }
    case 'ending-reached': {
      if (!endings.includes(e.sceneId)) {
        xp += XP.newEnding;
        endings.push(e.sceneId);
      }
      break;
    }
    case 'review-graded': {
      // One card of a From Memory round. No XP (an exact hit also sends
      // 'sign-confirmed' with source 'review'), and the schedule only moves
      // when the letter is due, so a letter moves at most one box a day.
      const prev = deck[e.letter];
      if (isDue(prev, today)) applyReviewOutcome(prev, e.outcome, today);
      break;
    }
    case 'spell-peeked': {
      // The handshape picture shown while spelling, after the hint. Counts
      // like a From Memory peek: one box down (never below 1), due tomorrow.
      // Box 0 (not scheduled) is ignored, and a letter due exactly tomorrow
      // (the state right after a peek) is unchanged, so a second peek the
      // same day does nothing. Every other scheduled letter (due null,
      // overdue, due today, or due after tomorrow) moves down. Because the
      // peek leaves the letter due tomorrow, an exact spell sign of that
      // letter later the same day is no longer due and does not count as a
      // clean review. No XP.
      const prev = deck[e.letter];
      if (prev.box === 0) {
        // Not in the review schedule.
      } else if (prev.due === addDays(today, 1)) {
        // Due exactly tomorrow: the state right after a peek, so a second
        // peek the same day changes nothing.
      } else {
        applyReviewOutcome(prev, 'peeked', today);
      }
      break;
    }
    default: {
      // Exhaustiveness guard: adding a ProgressEvent variant without handling
      // it here is a compile error.
      const _exhaustive: never = e;
      void _exhaustive;
    }
  }

  return {
    xp,
    streak,
    lastPlayed: today,
    deck,
    endings,
  };
};

/** Narrow `unknown` to a plain (non-array, non-null) object record. */
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Narrow `unknown` to a valid Mastery ladder value. */
function isMastery(v: unknown): v is Mastery {
  return v === 'new' || v === 'seen' || v === 'practiced' || v === 'fluent';
}

/** Narrow `unknown` to a valid local YYYY-MM-DD due date (or null). */
function isDueDate(v: unknown): v is string | null {
  return v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v));
}

/**
 * Normalize anything parsed from storage into a valid Progress. Pure.
 * Unusable input yields initialProgress(); known deck records are kept (copied)
 * and every SIGN_LETTERS letter gets a record (missing ones are fresh 'new').
 */
/** A whole number that is not negative: what XP, streaks and hit counts must be. */
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

export const normalizeProgress: NormalizeProgress = (raw) => {
  if (!isRecord(raw)) return initialProgress();
  const { xp, streak } = raw;
  if (!isCount(xp) || !isCount(streak)) return initialProgress();

  const lastPlayed = typeof raw.lastPlayed === 'string' ? raw.lastPlayed : null;
  const endings = Array.isArray(raw.endings)
    ? raw.endings.filter((e): e is string => typeof e === 'string')
    : [];

  const deck = initialProgress().deck;
  const rawDeck = raw.deck;
  if (isRecord(rawDeck)) {
    for (const letter of SIGN_LETTERS) {
      const rec = rawDeck[letter];
      if (!isRecord(rec)) continue;
      const { mastery, hits, bestMs, box, due } = rec;
      if (!isMastery(mastery)) continue;
      if (!isCount(hits)) continue;
      if (!(bestMs === null || (typeof bestMs === 'number' && Number.isFinite(bestMs) && bestMs >= 0))) continue;
      // Spaced review box/due: kept when valid. A missing or invalid box (or
      // 0 while practiced/fluent, which old saves never had) starts the
      // letter scheduled with a cleared date; an invalid due date alone just
      // clears the date.
      const boxNum = typeof box === 'number' ? box : Number.NaN;
      const boxOk =
        (Number.isInteger(boxNum) && boxNum >= 1 && boxNum <= REVIEW_MAX_BOX) ||
        (boxNum === 0 && (mastery === 'new' || mastery === 'seen'));
      const nextBox = boxOk
        ? boxNum
        : mastery === 'fluent'
          ? 3
          : mastery === 'practiced'
            ? 2
            : 0;
      const nextDue = boxOk && isDueDate(due) ? due : null;
      deck[letter] = { mastery, hits, bestMs, box: nextBox, due: nextDue };
    }
  }

  return { xp, streak, lastPlayed, deck, endings };
};

// Re-export the event type so consumers can type-check usages conveniently.
export type { ProgressEvent };
