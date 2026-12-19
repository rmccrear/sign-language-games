/**
 * Signer-capture contracts ("Contribute signs" mode). Pure, platform-independent.
 *
 * An experienced signer records short takes of one fingerspelled letter. Each
 * take is a burst of MediaPipe hand-landmark frames (never video or images),
 * plus labels, plus what our classifier thought at capture time. Takes are
 * sent to the API (POST /samples -> D1) or downloaded as JSON in the browser,
 * then exported to JSONL and replayed through the current classifier offline.
 *
 * Implemented in sample-validate.ts and sample-eval.ts.
 */
import type { Landmark, SignLetter } from './hand';

/** All 26 fingerspelling letters. Signers may contribute letters we can't recognize yet. */
export const ALL_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;
export type AnyLetter = (typeof ALL_LETTERS)[number];

/**
 * 'good' = a clean example of the letter; 'mistake' = a common learner error for it;
 * 'not-sign' = a hand that is not a finished sign (relaxed, half-formed, or moving
 * between letters). For 'not-sign' the letter is only the closest one, as context.
 * Any letter the classifier confirms on a 'not-sign' take is a false positive.
 */
export type SampleLabel = 'good' | 'mistake' | 'not-sign';
export const SAMPLE_LABELS: readonly SampleLabel[] = ['good', 'mistake', 'not-sign'];

/** Self-rating of the signer (optional). */
export type SignerFluency = 'fluent' | 'teacher' | 'learning';
export const SIGNER_FLUENCIES: readonly SignerFluency[] = ['fluent', 'teacher', 'learning'];

export type DominantHand = 'left' | 'right';
export const DOMINANT_HANDS: readonly DominantHand[] = ['left', 'right'];

/** 'camera' = real webcam; 'simulated' = keyboard fixture hands (dev/testing only). */
export type SampleSource = 'camera' | 'simulated';
export const SAMPLE_SOURCES: readonly SampleSource[] = ['camera', 'simulated'];

/** Classifier snapshot for one frame (raw rankLetters output, hints dropped). */
export type FrameScore = { letter: SignLetter; score: number };

export type SampleFrame = {
  /** ms since the take started recording (>= 0, non-decreasing). */
  t: number;
  /** MediaPipe handedness label for the frame, if known. */
  handedness: 'Left' | 'Right' | null;
  /** Exactly 21 landmarks, MediaPipe order, all finite numbers. */
  landmarks: Landmark[];
  /** rankLetters(landmarks) at capture time, best first. May be empty. */
  scores: FrameScore[];
};

export type SampleTake = {
  /** Schema version. */
  v: 1;
  letter: AnyLetter;
  label: SampleLabel;
  source: SampleSource;
  /** ISO-8601 timestamp of when recording started (client clock). */
  startedAt: string;
  /** Random anonymous id kept in the browser (groups one person's takes). 4..64 chars of [A-Za-z0-9_-]. */
  signerId?: string;
  fluency?: SignerFluency;
  dominantHand?: DominantHand;
  /** Free-text note, at most SAMPLE_LIMITS.maxNote chars. */
  note?: string;
  frames: SampleFrame[];
};

export const SAMPLE_LIMITS = {
  minFrames: 5,
  maxFrames: 150,
  maxNote: 200,
  /** Request body cap for POST /samples, bytes. */
  maxBodyBytes: 300_000,
  /** Landmark/score coordinates are rounded to this many decimals before upload. */
  decimals: 5,
  /** Target recording length for one take, ms. */
  takeMs: 2000,
  /** J and Z: long enough for a slow stroke with a still start and end. */
  motionTakeMs: 4000,
  /** Countdown before recording, ms. */
  countdownMs: 3000,
} as const;

export type ValidateResult =
  | { ok: true; take: SampleTake }
  | { ok: false; errors: string[] };

/**
 * Validate untrusted input (e.g. a POST body) against SampleTake.
 * Returns a NEW normalized object (only known keys copied; unknown keys dropped).
 * Never throws. Error strings name the offending path, e.g. "frames[3].landmarks must have 21 points".
 */
export type ValidateSampleTake = (input: unknown) => ValidateResult;

/** Round every landmark coordinate and score to SAMPLE_LIMITS.decimals; t to an integer ms. Pure. */
export type CompactFrame = (frame: SampleFrame) => SampleFrame;

// ---------------------------------------------------------------------------
// Offline evaluation (scripts/analyze-samples.ts). Re-scores landmarks with the
// CURRENT classifier, so it reflects tuning done after capture.

/** What the classifier picked for a frame or take: a letter, or 'none' if the best score < MATCH_THRESHOLD. */
export type Prediction = SignLetter | 'none';

export type TakeEval = {
  letter: AnyLetter;
  label: SampleLabel;
  /** Majority prediction over the take's frames (ties -> the letter with the higher mean score; all-'none' -> 'none'). */
  predicted: Prediction;
  /** Fraction of frames whose prediction equals the take's letter (0 for letters outside SIGN_LETTERS; all or nothing once a J or Z stroke is seen). */
  frameHitRate: number;
  /** Mean of the best per-frame score. */
  meanTopScore: number;
};

export type EvalReport = {
  takes: TakeEval[];
  /** Only label 'good' takes count here. Rows: true letter (every letter seen). Columns: Prediction. Counts of takes. */
  confusion: Record<string, Record<Prediction, number>>;
  /** Per true letter, 'good' takes only: correct = predicted === letter. Letters outside SIGN_LETTERS have correct 0. */
  perLetter: Record<string, { takes: number; correct: number; accuracy: number }>;
  /**
   * 'mistake' takes (and 'good' takes of unsupported letters) that the classifier
   * accepted as some supported letter. These are false accepts we want to drive to 0.
   */
  falseAccepts: { letter: AnyLetter; label: SampleLabel; predicted: SignLetter }[];
};

/** Re-score every frame with rankLetters (all SIGN_LETTERS) and aggregate. Pure. */
export type EvaluateTakes = (takes: readonly SampleTake[]) => EvalReport;

// ---------------------------------------------------------------------------
// Interop with scripts/eval-classifier.ts (one JSONL line per frame).

/** One line of the eval-classifier JSONL format. */
export type EvalLine = {
  split: string;
  letter: AnyLetter;
  /** Unique-ish frame id: `${takeId}#${frameIndex}`. */
  file: string;
  /** Signer/session grouping for per-source accuracy: signerId (or 'anon'), plus ':sim' for simulated takes. */
  source: string;
  handedness: string;
  /** MediaPipe detection score; unknown for contributed takes -> null. */
  score: number | null;
  /** 21 x [x, y, z]. */
  landmarks: [number, number, number][];
};

export type TakesToEvalLinesOptions = {
  /** Keep every Nth frame of each take (default 5), always including frame 0. */
  every?: number;
  /** Include label 'mistake' takes (default false: their label is not what the hand shows). */
  includeMistakes?: boolean;
  /**
   * Emit ONLY label 'not-sign' takes (negatives for scripts/negatives.ts --recorded).
   * Default false: 'not-sign' takes are always left out of letter eval lines.
   */
  notSignOnly?: boolean;
  /** Value for the split field (default 'contribute'). */
  split?: string;
};

/**
 * Convert takes to eval-classifier lines. Pure. takeId comes from `(take as {id?: string}).id`
 * when present (exported rows carry it), else `${signerId ?? 'anon'}-${startedAt}`.
 */
export type TakesToEvalLines = (
  takes: readonly (SampleTake & { id?: string })[],
  opts?: TakesToEvalLinesOptions,
) => EvalLine[];
