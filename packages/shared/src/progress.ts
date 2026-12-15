import type { SignLetter } from './hand';

/** Mastery ladder for a sign in the player's Sign Deck. */
export type Mastery = 'new' | 'seen' | 'practiced' | 'fluent';

export type SignRecord = {
  mastery: Mastery;
  /** Successful confirmed signs (practice or story). */
  hits: number;
  /** Best time-to-confirm in ms (lower is better), null if never. */
  bestMs: number | null;
};

export type Progress = {
  xp: number;
  /** Consecutive days played. */
  streak: number;
  /** Local date (YYYY-MM-DD) of last play, null if never. */
  lastPlayed: string | null;
  deck: Record<SignLetter, SignRecord>;
  /** Story scene ids reached that have no further branching (collectible endings). */
  endings: string[];
};

export type ProgressEvent =
  | { type: 'lesson-viewed'; letter: SignLetter }
  /**
   * `exact` (default true): the handshape matched the letter itself. false =
   * a "close" sign (right look-alike family, details unclear; see context.ts):
   * it earns XP.closeSign only and does not count toward mastery hits/bestMs,
   * though a 'new' letter still becomes 'seen'.
   */
  | {
      type: 'sign-confirmed';
      letter: SignLetter;
      ms: number;
      source: 'practice' | 'story' | 'spell';
      exact?: boolean;
    }
  /** A whole word fingerspelled in Sign Quest. `closeCount` letters were only close. */
  | { type: 'word-spelled'; word: string; closeCount: number }
  | { type: 'story-choice'; sceneId: string; letter: SignLetter }
  | { type: 'ending-reached'; sceneId: string };

export const XP = {
  lessonViewed: 5,
  signConfirmed: 10,
  fastSignBonus: 5, // confirmed in < 1500ms
  storyChoice: 15,
  newEnding: 50,
  closeSign: 5,
  /** Word spelled with every letter exact; minus wordCloseLetterPenalty per close letter, never below wordSpelledMin. */
  wordSpelled: 30,
  wordCloseLetterPenalty: 5,
  wordSpelledMin: 10,
} as const;

/** Hits needed to reach each mastery level (from 'seen'). */
export const MASTERY_HITS = { practiced: 3, fluent: 10 } as const;

/** Implemented in progress-logic.ts (pure). `today` is a local YYYY-MM-DD string. */
export type ApplyProgressEvent = (p: Progress, e: ProgressEvent, today: string) => Progress;
export type InitialProgress = () => Progress;

/**
 * Learning phase of a sign, per letter.
 *   1 = guided: the game shows the handshape picture next to "Sign A".
 *   2 = from memory: no picture; the player may "peek" at it on demand.
 * A sign graduates to phase 2 once its mastery reaches PHASE_2_MASTERY.
 */
export type SignPhase = 1 | 2;
export const PHASE_2_MASTERY: Mastery = 'practiced';
/** Implemented in progress-logic.ts as `signPhase` (pure). */
export type SignPhaseOf = (record: SignRecord) => SignPhase;

/**
 * Implemented in progress-logic.ts as `normalizeProgress` (pure).
 * Accepts anything parsed from storage (older saves only have A-D in the
 * deck) and returns a valid Progress: every SIGN_LETTERS letter has a record
 * (missing ones are { mastery: 'new', hits: 0, bestMs: null }), known records
 * are kept, and unusable input yields initialProgress().
 */
export type NormalizeProgress = (raw: unknown) => Progress;

/**
 * Implemented in progress-logic.ts as `isPackUnlocked` / `unlockedLetters` (pure).
 * Pack 0 is always unlocked. Pack n > 0 unlocks once EVERY letter of pack n-1
 * is in phase 2 (signPhase === 2, i.e. practiced from memory) and pack n-1 is
 * itself unlocked. Unknown packs are locked.
 */
export type IsPackUnlocked = (p: Progress, pack: number) => boolean;
/** Letters of all unlocked packs, in SIGN_LETTERS order. */
export type UnlockedLetters = (p: Progress) => readonly SignLetter[];
