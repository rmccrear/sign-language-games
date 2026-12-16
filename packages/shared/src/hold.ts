import { HOLD_MS, MATCH_THRESHOLD } from './hand';
import type { HoldState, SignLetter } from './hand';

type HoldStateMeta = HoldState & { lastMatch?: number };

/**
 * Score at/above which an ALREADY-ACTIVE hold keeps progressing. Lower than
 * MATCH_THRESHOLD so real-webcam jitter does not reset an ongoing hold.
 */
export const RELEASE_THRESHOLD = 0.55;

const DEFAULT_GRACE_MS = 300;

export type HoldStepOptions = {
  holdMs?: number;
  threshold?: number;
  graceMs?: number;
  releaseThreshold?: number;
};

export function initialHold(): HoldState {
  return { letter: null, since: null, progress: 0, confirmed: null };
}

function resetHold(): HoldStateMeta {
  return { letter: null, since: null, progress: 0, confirmed: null };
}

export const holdStep: (
  prev: HoldState,
  frame: { letter: SignLetter | null; score: number; now: number },
  opts?: HoldStepOptions,
) => HoldStateMeta = (prev, frame, opts) => {
  const holdMs = opts?.holdMs ?? HOLD_MS;
  const threshold = opts?.threshold ?? MATCH_THRESHOLD;
  const releaseThreshold = opts?.releaseThreshold ?? RELEASE_THRESHOLD;
  const graceMs = opts?.graceMs ?? DEFAULT_GRACE_MS;

  const prevMeta = prev as HoldStateMeta;
  const lastMatch = prevMeta.lastMatch;

  // Hysteresis: continuing the SAME letter only needs releaseThreshold, while
  // starting a new hold (or switching letters) needs the full threshold.
  const continuing =
    frame.letter !== null &&
    prev.letter !== null &&
    frame.letter === prev.letter;
  const requiredScore = continuing ? releaseThreshold : threshold;

  // Frame does not match: either no letter or score below the required score.
  if (frame.letter === null || frame.score < requiredScore) {
    if (prev.letter === null) {
      return resetHold();
    }

    const reference = lastMatch ?? prev.since;
    if (reference != null && frame.now - reference < graceMs) {
      // Brief dropout: keep current letter, progress and confirmed state.
      return { ...prev, lastMatch: reference };
    }

    return resetHold();
  }

  const letter: SignLetter = frame.letter;

  if (prev.letter === letter) {
    const since = prev.since ?? frame.now;
    const rawProgress = holdMs <= 0 ? 1 : (frame.now - since) / holdMs;
    const progress = Math.min(1, Math.max(0, rawProgress));
    const confirmed =
      prev.confirmed === letter || progress >= 1 ? letter : null;

    return { letter, since, progress, confirmed, lastMatch: frame.now };
  }

  // Different letter (or no active letter): restart the hold for this letter.
  return {
    letter,
    since: frame.now,
    progress: 0,
    confirmed: null,
    lastMatch: frame.now,
  };
};

/**
 * Coaching line while a matched sign is being held (hold.progress in 0..1).
 * Returns null when nothing is being held (progress <= 0) or the hold is done (>= 1).
 *  - tier 'close' (look-alike in the right family): 'Close… hold it there'
 *  - progress < 0.6:  'Good, hold it there…'
 *  - otherwise:       'Almost… keep holding'
 */
export function holdCue(
  progress: number,
  tier?: 'exact' | 'close' | 'miss',
): string | null {
  if (progress <= 0 || progress >= 1) return null;
  if (tier === 'close') return 'Close… hold it there';
  if (progress < 0.6) return 'Good, hold it there…';
  return 'Almost… keep holding';
}
