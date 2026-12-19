/**
 * Context grading: grade a hand against the letter the game EXPECTS.
 *
 * Why: a webcam separates handshape *families* reliably (fist vs flat vs
 * round …), but inside a family the differences are small (where the thumb
 * sits in A / S / T / E). Human readers of fingerspelling resolve those from
 * context too. So when the game knows which letter should come next, a hand in
 * the right family counts as "close" even if the fine details are unclear,
 * and the player is coached on the difference.
 *
 * CONTRACT (written by Claude; implementation below by Fireworks).
 */
import { scoreLetter } from './classify';
import {
  MATCH_THRESHOLD,
  SIGN_LETTERS,
  type HandLandmarks,
  type SignLetter,
} from './hand';

export type HandFamily = 'fist' | 'round' | 'point' | 'pinky' | 'flat' | 'pinch' | 'two-finger' | 'three';

/** Look-alike families. Every SignLetter belongs to exactly one. */
export const LETTER_FAMILY: Record<SignLetter, HandFamily> = {
  A: 'fist', S: 'fist', T: 'fist', E: 'fist', M: 'fist', N: 'fist',
  C: 'round', O: 'round',
  D: 'point', L: 'point', G: 'point', Q: 'point', X: 'point', Z: 'point',
  U: 'two-finger', V: 'two-finger', R: 'two-finger', K: 'two-finger', H: 'two-finger', P: 'two-finger',
  I: 'pinky', Y: 'pinky', J: 'pinky',
  B: 'flat',
  F: 'pinch',
  W: 'three',
};

export type GradeTier = 'exact' | 'close' | 'miss';

export type ContextGrade = {
  /** The expected letter that was graded. */
  letter: SignLetter;
  tier: GradeTier;
  /** Score to feed the hold machine: exactScore when exact/miss, familyScore when close. */
  score: number;
  /** scoreLetter(hand, letter).score */
  exactScore: number;
  /** Best scoreLetter score among the letter's family members (includes the letter itself). */
  familyScore: number;
  /** The family member with the best score (may differ from `letter` when close). */
  lookalike: SignLetter;
  /**
   * exact: [].
   * close: first entry `Close! That looked like ${lookalike}.` when lookalike !== letter
   *        (else `Close!`), followed by up to 2 hints from scoreLetter(hand, letter).
   * miss:  the hints from scoreLetter(hand, letter).
   */
  hints: string[];
};

/** A family member may beat the expected letter by at most this much and it still counts as exact. */
export const EXACT_MARGIN = 0.05;

/**
 * Tiers (MATCH_THRESHOLD from hand.ts):
 *  - exact: exactScore >= MATCH_THRESHOLD AND exactScore >= (every other family member's score) - EXACT_MARGIN
 *  - close: not exact AND familyScore >= MATCH_THRESHOLD
 *  - miss:  otherwise
 */
export type GradeInContext = (hand: HandLandmarks, expected: SignLetter) => ContextGrade;

/**
 * Grade a hand against several expected letters (e.g. the next letters of the
 * words still being spelled) and return them best first: tier exact > close >
 * miss, then by score descending. Duplicate letters in `expected` are graded once.
 */
export type RankInContext = (hand: HandLandmarks, expected: readonly SignLetter[]) => ContextGrade[];

type ScoredFamilyMember = {
  letter: SignLetter;
  result: ReturnType<typeof scoreLetter>;
};

export const gradeInContext: GradeInContext = (hand, expected) => {
  const family = LETTER_FAMILY[expected];
  const members = SIGN_LETTERS.filter((letter) => LETTER_FAMILY[letter] === family);
  const scored: ScoredFamilyMember[] = members.map((letter) => ({
    letter,
    result: scoreLetter(hand, letter),
  }));

  const exactEntry = scored.find((entry) => entry.letter === expected);
  if (!exactEntry) {
    throw new Error(`Expected letter ${expected} is missing from its family`);
  }

  const firstEntry = scored[0];
  if (!firstEntry) {
    throw new Error(`Family ${family} has no members`);
  }

  let bestEntry = firstEntry;
  for (const entry of scored) {
    if (entry.result.score > bestEntry.result.score) {
      bestEntry = entry;
    }
  }

  const exactScore = exactEntry.result.score;
  const familyScore = bestEntry.result.score;
  const lookalike = bestEntry.letter;

  const exact =
    exactScore >= MATCH_THRESHOLD &&
    scored.every(
      (entry) =>
        entry.letter === expected || exactScore >= entry.result.score - EXACT_MARGIN,
    );

  if (exact) {
    return {
      letter: expected,
      tier: 'exact',
      score: exactScore,
      exactScore,
      familyScore,
      lookalike,
      hints: [],
    };
  }

  if (familyScore >= MATCH_THRESHOLD) {
    const prefix =
      lookalike !== expected ? `Close! That looked like ${lookalike}.` : 'Close!';
    return {
      letter: expected,
      tier: 'close',
      score: familyScore,
      exactScore,
      familyScore,
      lookalike,
      hints: [prefix, ...exactEntry.result.hints.slice(0, 2)],
    };
  }

  return {
    letter: expected,
    tier: 'miss',
    score: exactScore,
    exactScore,
    familyScore,
    lookalike,
    hints: [...exactEntry.result.hints],
  };
};

const TIER_ORDER: Record<GradeTier, number> = {
  exact: 0,
  close: 1,
  miss: 2,
};

export const rankInContext: RankInContext = (hand, expected) => {
  const seen = new Set<SignLetter>();
  const unique: SignLetter[] = [];
  for (const letter of expected) {
    if (!seen.has(letter)) {
      seen.add(letter);
      unique.push(letter);
    }
  }

  return unique
    .map((letter, index) => ({ grade: gradeInContext(hand, letter), index }))
    .sort((a, b) => {
      const tierDelta = TIER_ORDER[a.grade.tier] - TIER_ORDER[b.grade.tier];
      if (tierDelta !== 0) return tierDelta;
      const scoreDelta = b.grade.score - a.grade.score;
      if (scoreDelta !== 0) return scoreDelta;
      return a.index - b.index;
    })
    .map((entry) => entry.grade);
};
