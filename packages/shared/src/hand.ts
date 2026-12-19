/**
 * Hand-sign recognition contracts (pure, platform-independent).
 *
 * Landmarks follow MediaPipe Hand Landmarker: 21 points, x/y normalized to the
 * image (0..1, y grows DOWN), z is relative depth (smaller = closer to camera).
 *
 * Index map:
 *   0 WRIST
 *   1 THUMB_CMC  2 THUMB_MCP  3 THUMB_IP  4 THUMB_TIP
 *   5 INDEX_MCP  6 INDEX_PIP  7 INDEX_DIP  8 INDEX_TIP
 *   9 MIDDLE_MCP 10 MIDDLE_PIP 11 MIDDLE_DIP 12 MIDDLE_TIP
 *  13 RING_MCP  14 RING_PIP  15 RING_DIP  16 RING_TIP
 *  17 PINKY_MCP 18 PINKY_PIP 19 PINKY_DIP 20 PINKY_TIP
 */

export type Landmark = { x: number; y: number; z: number };
/** Exactly 21 landmarks in MediaPipe order. */
export type HandLandmarks = readonly Landmark[];

export const LM = {
  WRIST: 0,
  THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
  MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
  RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
  PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20,
} as const;

/** Letters the recognizer supports. J and Z are drawn in the air (motion.ts); the rest are still handshapes (classify.ts). */
export type SignLetter =
  | 'A' | 'B' | 'C' | 'D'
  | 'O' | 'L' | 'I' | 'Y' | 'F' | 'G'
  | 'T' | 'S' | 'E'
  | 'U' | 'H' | 'W'
  | 'R' | 'V' | 'N'
  | 'K' | 'P' | 'M'
  | 'X' | 'Q'
  | 'J' | 'Z';

/**
 * Letters are learned in packs. Each pack goes picture -> from memory ->
 * spelling words with every letter unlocked so far, then the next pack opens.
 * Pack 2 is chosen for handshapes a rule classifier can separate and for the
 * words it unlocks (DOG, FOOD, GOLD, BIG, FLAG ...). Pack 3 (T, S, E) are
 * fist-family letters that look very close to A on a webcam: they rely on
 * context grading (context.ts), where the expected letter decides.
 * Packs 4-7 add the other still letters; the order and the reasons are in
 * docs/learning-strategy.md. Pack 8 (J, Z) is the two motion letters. Only append packs: reordering would change what
 * existing players have unlocked.
 */
export const LETTER_PACKS: readonly (readonly SignLetter[])[] = [
  ['A', 'B', 'C', 'D'],
  ['O', 'L', 'I', 'Y', 'F', 'G'],
  ['T', 'S', 'E'],
  ['U', 'H', 'W'],
  ['R', 'V', 'N'],
  ['K', 'P', 'M'],
  ['X', 'Q'],
  ['J', 'Z'],
];
export const SIGN_LETTERS: readonly SignLetter[] = LETTER_PACKS.flat();

/** Letters that are a movement, recognized over time by motion.ts. */
export type MotionLetter = 'J' | 'Z';
export const MOTION_LETTERS: readonly MotionLetter[] = ['J', 'Z'];
export const isMotionLetter = (letter: string): letter is MotionLetter =>
  (MOTION_LETTERS as readonly string[]).includes(letter);
/** Letters a single frame can show: everything classify.ts has rules for. */
export const STILL_LETTERS: readonly SignLetter[] = SIGN_LETTERS.filter((l) => !isMotionLetter(l));

export type FingerName = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';

/** Explainable per-finger state, used for feedback ("straighten your index"). */
export type FingerState = 'extended' | 'curled' | 'half';

export type HandFeatures = {
  fingers: Record<FingerName, FingerState>;
  /** Thumb tip distance to middle-finger tip, normalized by palm size. */
  thumbToMiddleTip: number;
  /** Thumb tip distance to index-finger tip, normalized by palm size. */
  thumbToIndexTip: number;
  /** Is the thumb tip across the palm (towards the pinky side)? */
  thumbAcrossPalm: boolean;
  /** Are the four fingers pressed together (small gaps between tips)? */
  fingersTogether: boolean;
};

export type LetterScore = {
  letter: SignLetter;
  /** 0..1 confidence that the hand is making this letter. */
  score: number;
  /** Human-readable hints when the score is low, e.g. "Curl your middle finger". */
  hints: string[];
};

/** Implemented in classify.ts */
export type ExtractFeatures = (hand: HandLandmarks) => HandFeatures;
/** Score one target letter (used by Practice: only grade what's asked). */
export type ScoreLetter = (hand: HandLandmarks, letter: SignLetter) => LetterScore;
/** Score a set of candidates and return them best-first (used by Sign Stories). */
export type RankLetters = (hand: HandLandmarks, candidates?: readonly SignLetter[]) => LetterScore[];

/** Score at/above which a frame counts as a match. */
export const MATCH_THRESHOLD = 0.7;
/** How long a match must be held to confirm, ms. */
export const HOLD_MS = 1000;

/**
 * Hold-to-confirm state machine (pure; the UI feeds it frames).
 * Implemented in hold.ts
 */
export type HoldState = {
  letter: SignLetter | null;
  /** Timestamp (ms) when the current letter started matching continuously. */
  since: number | null;
  /** 0..1 progress towards HOLD_MS. */
  progress: number;
  confirmed: SignLetter | null;
};
export type HoldStep = (
  prev: HoldState,
  frame: { letter: SignLetter | null; score: number; now: number },
  opts?: { holdMs?: number; threshold?: number; graceMs?: number },
) => HoldState;
