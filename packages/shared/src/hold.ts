import { HOLD_MS, MATCH_THRESHOLD } from './hand';
import type { HoldState, HoldStep, SignLetter } from './hand';

type HoldStateMeta = HoldState & { lastMatch?: number };

const DEFAULT_GRACE_MS = 150;

export function initialHold(): HoldState {
  return { letter: null, since: null, progress: 0, confirmed: null };
}

function resetHold(): HoldStateMeta {
  return { letter: null, since: null, progress: 0, confirmed: null };
}

export const holdStep: HoldStep = (
  prev,
  frame,
  opts,
): HoldStateMeta => {
  const holdMs = opts?.holdMs ?? HOLD_MS;
  const threshold = opts?.threshold ?? MATCH_THRESHOLD;
  const graceMs = opts?.graceMs ?? DEFAULT_GRACE_MS;

  const prevMeta = prev as HoldStateMeta;
  const lastMatch = prevMeta.lastMatch;

  // Frame does not match: either no letter or score below threshold.
  if (frame.letter === null || frame.score < threshold) {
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
