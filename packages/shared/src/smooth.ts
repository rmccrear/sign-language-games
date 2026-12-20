import type { LetterScore, SignLetter } from './hand';

/** Options for createScoreSmoother. */
export type ScoreSmootherOptions = {
  /** Weight on the newest observation, 0..1. Defaults to 0.45. */
  alpha?: number;
  /**
   * Optional time constant (ms) used when there is no hand: a null frame
   * multiplies scores by 0.5 ** (elapsedMs / decayPerMissMs). When omitted,
   * every null frame simply halves the smoothed scores.
   */
  decayPerMissMs?: number;
};

export type ScoreSmoother = {
  /**
   * Feed one frame (or null when no hand is visible). Returns the smoothed
   * scores sorted descending (best-first).
   */
  update(scores: LetterScore[] | null, now: number): LetterScore[];
  /** Forget everything learned so far. */
  reset(): void;
};

const DEFAULT_ALPHA = 0.45;
const DECAY_FACTOR = 0.5;
const MIN_KEEP_SCORE = 1e-3;

type SmoothedEntry = { score: number; hints: string[] };

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Exponential moving average of per-letter recognition scores. Smooths out
 * webcam jitter so a flickering score does not constantly reset the hold.
 */
export function createScoreSmoother(
  opts?: ScoreSmootherOptions,
): ScoreSmoother {
  const alpha = opts?.alpha ?? DEFAULT_ALPHA;
  const decayPerMissMs = opts?.decayPerMissMs;

  let smoothed = new Map<SignLetter, SmoothedEntry>();
  let lastNow: number | null = null;

  function decayFactor(now: number): number {
    if (decayPerMissMs != null && decayPerMissMs > 0 && lastNow != null) {
      const elapsed = Math.max(0, now - lastNow);
      return Math.pow(DECAY_FACTOR, elapsed / decayPerMissMs);
    }
    return DECAY_FACTOR;
  }

  function snapshot(): LetterScore[] {
    const out: LetterScore[] = [];
    for (const [letter, entry] of smoothed) {
      out.push({ letter, score: entry.score, hints: [...entry.hints] });
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  }

  return {
    update(scores, now) {
      if (scores === null) {
        // No hand visible: decay every smoothed score towards 0, keep hints.
        const factor = decayFactor(now);
        const next = new Map<SignLetter, SmoothedEntry>();
        for (const [letter, entry] of smoothed) {
          const value = entry.score * factor;
          if (value >= MIN_KEEP_SCORE) {
            next.set(letter, { score: value, hints: entry.hints });
          }
        }
        smoothed = next;
        lastNow = now;
        return snapshot();
      }

      // Only the letters graded now: when spelling moves on to the next letter,
      // the old one must not linger on top for as long as a hand is in view.
      const next = new Map<SignLetter, SmoothedEntry>();
      for (const item of scores) {
        const prev = smoothed.get(item.letter);
        const blended = prev
          ? alpha * item.score + (1 - alpha) * prev.score
          : item.score;
        next.set(item.letter, {
          score: clamp01(blended),
          hints: [...item.hints],
        });
      }
      smoothed = next;
      lastNow = now;
      return snapshot();
    },

    reset() {
      smoothed = new Map();
      lastNow = null;
    },
  };
}
