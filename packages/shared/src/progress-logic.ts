import {
  XP,
  MASTERY_HITS,
  PHASE_2_MASTERY,
  type ApplyProgressEvent,
  type InitialProgress,
  type Mastery,
  type Progress,
  type ProgressEvent,
  type SignPhaseOf,
  type SignRecord,
} from './progress';
import { SIGN_LETTERS, type SignLetter } from './hand';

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
  // `Number(...)` keeps the previous `map(Number)` coercion semantics
  // (undefined -> NaN) while satisfying noUncheckedIndexedAccess.
  const parts = today.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  const t = Date.UTC(y, m - 1, d);
  const y2 = new Date(t - 86_400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${y2.getUTCFullYear()}-${pad(y2.getUTCMonth() + 1)}-${pad(y2.getUTCDate())}`;
}

/**
 * Fresh progress: no xp, no streak, all letters 'new', no endings.
 * Returns a new object each call.
 */
export const initialProgress: InitialProgress = () => {
  const deck: Record<SignLetter, SignRecord> = {} as Record<SignLetter, SignRecord>;
  for (const letter of SIGN_LETTERS) {
    deck[letter] = { mastery: 'new', hits: 0, bestMs: null };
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
      const hits = prev.hits + 1;
      xp += XP.signConfirmed + (e.ms < 1500 ? XP.fastSignBonus : 0);
      prev.hits = hits;
      prev.mastery = masteryFromHits(hits);
      prev.bestMs = prev.bestMs === null ? e.ms : Math.min(prev.bestMs, e.ms);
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
  }

  return {
    xp,
    streak,
    lastPlayed: today,
    deck,
    endings,
  };
};

// Re-export the event type so consumers can type-check usages conveniently.
export type { ProgressEvent };
