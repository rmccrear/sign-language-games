import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  MATCH_THRESHOLD,
  createScoreSmoother,
  holdStep,
  initialHold,
  makeHand,
  rankLetters,
  scoreLetter,
  type HandLandmarks,
  type HoldState,
  type LetterScore,
  type ScoreSmoother,
  type SignLetter,
} from '@sign-language-games/shared';

export type UseSignInputOptions = {
  /** Letters the recognizer may pick from (mode 'choose'). */
  candidates: readonly SignLetter[];
  /** 'target': grade only `target`. 'choose': pick best of `candidates`. */
  mode: 'target' | 'choose';
  /** Required for mode 'target'. */
  target?: SignLetter;
  /** Default true. Disables input handling and keyboard simulation. */
  enabled?: boolean;
  /**
   * Fired once per confirmed letter.
   * @param holdMs how long the letter was held before confirming.
   * @param totalMs time since the attempt started (optional for callers).
   */
  onConfirm?: (letter: SignLetter, holdMs: number, totalMs?: number) => void;
};

/**
 * How long the hand must be "dropped" (no hand, or a frame below the match
 * threshold) after a reset({ requireRelease: true }) before input is accepted
 * again, ms.
 */
const RELEASE_MS = 250;

export type UseSignInputResetOptions = {
  /**
   * When true, the hook will not fire onConfirm again until it has seen the
   * hand released for at least RELEASE_MS in total. Useful right after a
   * confirmation, when the same hand is often still held.
   */
  requireRelease?: boolean;
};

export type UseSignInputCurrent = {
  letter: SignLetter | null;
  score: number;
  hints: string[];
};

export type UseSignInputResult = {
  /** Pass to <HandCamera onHand={...} />. */
  onHand: (hand: HandLandmarks | null, handedness?: 'Left' | 'Right' | null) => void;
  current: UseSignInputCurrent;
  /** Smoothed per-letter scores, best first. */
  scores: LetterScore[];
  hold: HoldState;
  simulated: SignLetter | null;
  /** True while waiting for the hand to be released after a requireRelease reset. */
  waitingForRelease: boolean;
  reset: (opts?: UseSignInputResetOptions) => void;
};

const EMPTY_CURRENT: UseSignInputCurrent = { letter: null, score: 0, hints: [] };

/** Keys that drive the web keyboard simulation. */
const SIM_KEYS: Record<string, SignLetter> = {
  a: 'A',
  b: 'B',
  c: 'C',
  d: 'D',
  o: 'O',
  l: 'L',
  i: 'I',
  y: 'Y',
  f: 'F',
  g: 'G',
};

export function useSignInput(opts: UseSignInputOptions): UseSignInputResult {
  const { candidates, mode, target, enabled, onConfirm } = opts;

  // --- latest-callback / latest-options refs (kept stable for consumers) ---
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  const candidatesRef = useRef(candidates);
  candidatesRef.current = candidates;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const targetRef = useRef(target);
  targetRef.current = target;

  const enabledRef = useRef(enabled !== false);
  enabledRef.current = enabled !== false;

  // --- machine state (refs are the source of truth, state mirrors render) ---
  const holdRef = useRef<HoldState>(initialHold());
  const lastConfirmedRef = useRef<SignLetter | null>(null);
  const attemptStartRef = useRef<number | null>(null);

  // --- release gate state (used after reset({ requireRelease: true })) -----
  const waitingRef = useRef(false);
  /** Completed released spans, ms. */
  const releasedAccumRef = useRef(0);
  /** Timestamp the current released span started, or null if not released. */
  const releaseStartRef = useRef<number | null>(null);
  /**
   * Watchdog for the release gate: if no matching frame arrives for RELEASE_MS
   * (camera stalled / hand never shows up), the gate clears anyway.
   */
  const releaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // One EMA smoother per hook instance; reset() clears it.
  const smootherRef = useRef<ScoreSmoother | null>(null);
  if (smootherRef.current === null) {
    smootherRef.current = createScoreSmoother();
  }

  const [hold, setHold] = useState<HoldState>(holdRef.current);
  const [current, setCurrent] = useState<UseSignInputCurrent>(EMPTY_CURRENT);
  const [scores, setScores] = useState<LetterScore[]>([]);
  const [simulated, setSimulated] = useState<SignLetter | null>(null);
  const [waitingForRelease, setWaitingForRelease] = useState(false);

  // --- release-gate watchdog helpers ---------------------------------------
  const clearReleaseTimer = useCallback(() => {
    if (releaseTimerRef.current !== null) {
      clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
  }, []);

  const armReleaseTimer = useCallback(() => {
    if (releaseTimerRef.current !== null) {
      clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
    releaseTimerRef.current = setTimeout(() => {
      releaseTimerRef.current = null;
      if (!waitingRef.current) return;
      // No matching frames for RELEASE_MS: open the gate.
      waitingRef.current = false;
      releasedAccumRef.current = 0;
      releaseStartRef.current = null;
      setWaitingForRelease(false);
    }, RELEASE_MS);
  }, []);

  // The simulation loop needs to call the latest onHand without re-binding
  // listeners, so keep a ref to the (stable) handler.
  const onHandRef = useRef<
    (hand: HandLandmarks | null, handedness?: 'Left' | 'Right' | null) => void
  >(() => {});

  const onHand = useCallback(
    (hand: HandLandmarks | null, _handedness?: 'Left' | 'Right' | null) => {
      if (!enabledRef.current) return;

      const now = performance.now();
      const smoother = smootherRef.current;
      if (smoother === null) return;

      // Raw per-frame scores (null hand -> smoother decays instead).
      let raw: LetterScore[] | null = null;
      if (hand) {
        if (modeRef.current === 'choose') {
          raw = rankLetters(hand, candidatesRef.current);
        } else {
          const t = targetRef.current;
          raw = t ? [scoreLetter(hand, t)] : [];
        }
      }

      const smoothed = smoother.update(raw, now);
      setScores(smoothed);

      const top = smoothed[0];
      const topLetter = top ? top.letter : null;
      const topScore = top ? top.score : 0;
      const topHints = top ? top.hints : [];
      // Thresholded view used only by the release gate below.
      const matchedLetter =
        topLetter !== null && topScore >= MATCH_THRESHOLD ? topLetter : null;

      // --- release gate ------------------------------------------------------
      // After a confirmation the screen advances while the same hand is still
      // held. Until the hand has been dropped (null hand, or a frame whose
      // matched letter is null) for at least RELEASE_MS in total, we swallow
      // input and keep hold progress pinned at 0.
      if (waitingRef.current) {
        // Any frame that still matches pushes the watchdog back, so the gate
        // only auto-clears after RELEASE_MS with no matching frames at all.
        if (hand !== null && matchedLetter !== null) {
          armReleaseTimer();
        }

        const released = hand === null || matchedLetter === null;

        if (released) {
          if (releaseStartRef.current === null) {
            releaseStartRef.current = now;
          }
        } else if (releaseStartRef.current !== null) {
          // The hand came back: bank the released time seen so far.
          releasedAccumRef.current += now - releaseStartRef.current;
          releaseStartRef.current = null;
        }

        const releasedFor =
          releasedAccumRef.current +
          (releaseStartRef.current !== null ? now - releaseStartRef.current : 0);

        if (releasedFor < RELEASE_MS) {
          // Still waiting: no progress, no confirm.
          if (holdRef.current.letter !== null || holdRef.current.progress !== 0) {
            holdRef.current = initialHold();
            setHold(holdRef.current);
          }
          setCurrent({ letter: matchedLetter, score: topScore, hints: topHints });
          return;
        }

        // Released long enough: re-arm and fall through to normal handling.
        clearReleaseTimer();
        waitingRef.current = false;
        setWaitingForRelease(false);
        releasedAccumRef.current = 0;
        releaseStartRef.current = null;
        holdRef.current = initialHold();
        lastConfirmedRef.current = null;
        attemptStartRef.current = null;
      }

      // attemptStart = first non-null hand frame after enable/reset/confirm.
      if (hand && attemptStartRef.current === null) {
        attemptStartRef.current = now;
      }

      const prev = holdRef.current;
      // Feed the TOP smoothed entry: do NOT null the letter below
      // MATCH_THRESHOLD — holdStep's own threshold + release hysteresis decide.
      const next = holdStep(prev, { letter: topLetter, score: topScore, now });
      holdRef.current = next;
      setHold(next);
      setCurrent({
        letter:
          topLetter !== null && topScore >= MATCH_THRESHOLD
            ? topLetter
            : next.letter ?? null,
        score: topScore,
        hints: topHints,
      });

      if (next.confirmed !== null) {
        // Fire exactly once on the rising edge of a confirmed letter that
        // differs from the last confirmed one. holdStep keeps `confirmed`
        // sticky while the same letter keeps matching, and we additionally
        // require it to fall back to null before another confirm.
        if (prev.confirmed === null && next.confirmed !== lastConfirmedRef.current) {
          const start = attemptStartRef.current;
          const totalMs = start !== null ? now - start : 0;
          const holdMs = next.since !== null ? now - next.since : 0;
          onConfirmRef.current?.(next.confirmed, holdMs, totalMs);
          lastConfirmedRef.current = next.confirmed;
          // A new attempt begins on the next non-null hand frame.
          attemptStartRef.current = null;
        }
      } else {
        // hold.confirmed went back to null: a new letter (even the same one)
        // may be confirmed again.
        lastConfirmedRef.current = null;
      }
    },
    [armReleaseTimer, clearReleaseTimer],
  );

  onHandRef.current = onHand;

  const reset = useCallback(
    (resetOpts?: UseSignInputResetOptions) => {
      clearReleaseTimer();
      holdRef.current = initialHold();
      lastConfirmedRef.current = null;
      attemptStartRef.current = null;
      releasedAccumRef.current = 0;
      releaseStartRef.current = null;

      smootherRef.current?.reset();
      setScores([]);

      const requireRelease = resetOpts?.requireRelease === true;
      waitingRef.current = requireRelease;
      setWaitingForRelease(requireRelease);
      if (requireRelease) {
        // Arm the watchdog so a fresh load / stalled camera never stays gated.
        armReleaseTimer();
      }

      setHold(holdRef.current);
      setCurrent(EMPTY_CURRENT);
    },
    [armReleaseTimer, clearReleaseTimer],
  );

  // Clear the release watchdog on unmount.
  useEffect(() => clearReleaseTimer, [clearReleaseTimer]);

  // --- keyboard simulation (web only) --------------------------------------
  const simulatedRef = useRef<SignLetter | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || enabled === false) return;

    let interval: ReturnType<typeof setInterval> | null = null;
    let frame = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const letter = SIM_KEYS[e.key.toLowerCase()];
      if (!letter) return;
      if (simulatedRef.current !== null) return; // a key is already held

      simulatedRef.current = letter;
      setSimulated(letter);
      frame = 0;
      onHandRef.current(makeHand(letter, { jitter: 0.003, seed: frame++ }), null);
      interval = setInterval(() => {
        onHandRef.current(makeHand(letter, { jitter: 0.003, seed: frame++ }), null);
      }, 33);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const letter = SIM_KEYS[e.key.toLowerCase()];
      if (!letter) return;
      if (simulatedRef.current !== letter) return;

      simulatedRef.current = null;
      setSimulated(null);
      if (interval !== null) {
        clearInterval(interval);
        interval = null;
      }
      onHandRef.current(null, null);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (interval !== null) clearInterval(interval);
      simulatedRef.current = null;
    };
  }, [enabled]);

  return { onHand, current, scores, hold, simulated, waitingForRelease, reset };
}

export default useSignInput;
