/**
 * Mistake detection: the recognizer grades only the letters the game expects,
 * so a wrong sign never confirms. A hand that stays in view without matching is
 * the only sign that the player is stuck, and it is what offers them a hint.
 *
 * CONTRACT (written by Claude; implementation below by Fireworks).
 */

/** How long a hand may stay in view without matching before it is a mistake, ms. */
export const MISTAKE_MS = 1500;

export type MistakeState = {
  /** When the current run of non-matching frames started, or null. */
  since: number | null;
  /** True once a run lasted MISTAKE_MS; stays true until the caller starts over. */
  mistake: boolean;
};

export type MistakeFrame = { handSeen: boolean; matching: boolean; now: number };

/**
 * Feed one frame. No hand, or a matching hand: since becomes null. Otherwise
 * since is kept (or set to now), and mistake becomes true once
 * now - since >= MISTAKE_MS. `mistake` never goes back to false here.
 * Returns the same object when nothing changed. Never mutates s.
 */
export type MistakeStep = (s: MistakeState, frame: MistakeFrame) => MistakeState;

/** A fresh MistakeState: no run started, no mistake. */
export const initialMistake = (): MistakeState => ({ since: null, mistake: false });

export const mistakeStep: MistakeStep = (s, frame) => {
  if (!frame.handSeen || frame.matching) {
    // No hand, or a matching hand: the current run ends.
    if (s.since === null) return s;
    return { since: null, mistake: s.mistake };
  }
  const since = s.since ?? frame.now;
  const mistake = s.mistake || frame.now - since >= MISTAKE_MS;
  if (since === s.since && mistake === s.mistake) return s;
  return { since, mistake };
};
