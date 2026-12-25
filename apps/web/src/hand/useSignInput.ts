import { isTypingKey } from './keyboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  MATCH_THRESHOLD,
  RELEASE_THRESHOLD,
  SIGN_LETTERS,
  asCameraSees,
  createScoreSmoother,
  gradeInContext,
  holdStep,
  initialHold,
  initialMistake,
  initialMotion,
  isMotionLetter,
  makeHand,
  makeMotionHand,
  mistakeStep,
  motionStep,
  rankInContext,
  stillHolding,
  trueShape,
  type AcceptedSign,
  type ContextGrade,
  type HandLandmarks,
  type HoldState,
  type LetterScore,
  type MistakeState,
  type MotionLetter,
  type MotionState,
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
   * When the hand looks more like a look-alike letter (grade tier 'close'
   * with lookalike !== the graded letter), do not let the hold fill:
   * keep the score just under RELEASE_THRESHOLD and show "That looks like X" as
   * the first hint, so the player keeps adjusting instead of the round ending.
   */
  exactOnly?: boolean;
  /** How long a sign must be held to confirm it. Default HOLD_MS. */
  holdMs?: number;
  /**
   * Spelling double letters: while the SAME confirmed letter keeps being held,
   * fire onConfirm again for it after every repeatHoldMs of continued holding.
   * Off when undefined.
   */
  repeatHoldMs?: number;
  /**
   * Fired once per confirmed letter.
   * @param holdMs how long the letter was held before confirming.
   * @param totalMs time since the attempt started (optional for callers).
   * @param grade context grade of the confirmed letter on the confirming frame
   *   (a 'miss' tier is reported as 'close' because smoothing can confirm on a
   *   frame whose raw grade dropped).
   */
  onConfirm?: (
    letter: SignLetter,
    holdMs: number,
    totalMs?: number,
    grade?: ContextGrade,
  ) => void;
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
  /** Context grade for the current top smoothed letter, if any. */
  currentGrade: ContextGrade | null;
  /** Smoothed per-letter scores, best first. */
  scores: LetterScore[];
  hold: HoldState;
  /** J or Z being followed: the only letter asked for, or the one being drawn. Otherwise null. */
  motion: MotionState | null;
  simulated: SignLetter | null;
  /** True while waiting for the hand to be released after a requireRelease reset. */
  waitingForRelease: boolean;
  /** True once a hand stayed in view without matching for MISTAKE_MS since the last confirm or reset. */
  mistake: boolean;
  reset: (opts?: UseSignInputResetOptions) => void;
};

const EMPTY_CURRENT: UseSignInputCurrent = { letter: null, score: 0, hints: [] };

/** Keys that drive the web keyboard simulation. */
const SIM_KEYS: Record<string, SignLetter> = Object.fromEntries(
  SIGN_LETTERS.map((letter) => [letter.toLowerCase(), letter]),
);

/**
 * Smoother input for one grade. With exactOnly, a look-alike (tier 'close',
 * lookalike !== letter) stays just under RELEASE_THRESHOLD and leads its hints
 * with "That looks like X", so it can never confirm.
 */
function toRaw(g: ContextGrade, exactOnly: boolean): LetterScore {
  if (exactOnly && g.tier === 'close' && g.lookalike !== g.letter) {
    return {
      letter: g.letter,
      // Fixed just under RELEASE_THRESHOLD: high enough to stay the top entry
      // (so its "looks like" hint shows), low enough that hold hysteresis can
      // never carry an in-progress hold through to a confirm.
      score: RELEASE_THRESHOLD - 0.01,
      hints: [`That looks like ${g.lookalike}. Don't angle your palm away from the camera.`, ...g.hints.slice(1)],
    };
  }
  return { letter: g.letter, score: g.score, hints: g.hints };
}

/** Latest grade for `letter` among `grades`, or null when absent. */
function findGrade(
  letter: SignLetter | null,
  grades: readonly ContextGrade[],
): ContextGrade | null {
  if (letter === null) return null;
  return grades.find((g) => g.letter === letter) ?? null;
}

export function useSignInput(opts: UseSignInputOptions): UseSignInputResult {
  const { candidates, mode, target, enabled, repeatHoldMs, onConfirm } = opts;

  // --- latest-callback / latest-options refs (kept stable for consumers) ---
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;
  const exactOnlyRef = useRef(opts.exactOnly ?? false);
  exactOnlyRef.current = opts.exactOnly ?? false;

  const candidatesRef = useRef(candidates);
  candidatesRef.current = candidates;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const targetRef = useRef(target);
  targetRef.current = target;

  const enabledRef = useRef(enabled !== false);
  enabledRef.current = enabled !== false;

  const holdMsRef = useRef(opts.holdMs);
  holdMsRef.current = opts.holdMs;

  const repeatHoldMsRef = useRef<number | undefined>(repeatHoldMs);
  repeatHoldMsRef.current = repeatHoldMs;

  // --- machine state (refs are the source of truth, state mirrors render) ---
  const holdRef = useRef<HoldState>(initialHold());
  const lastConfirmedRef = useRef<SignLetter | null>(null);
  /** Timestamp of the last onConfirm for the currently held letter. */
  const lastFireAtRef = useRef<number | null>(null);
  const attemptStartRef = useRef<number | null>(null);
  /** Context grades for the most recent frame ([] when there is no hand). */
  const lastGradesRef = useRef<ContextGrade[]>([]);
  /** One MotionState per motion letter currently asked for. */
  const motionStatesRef = useRef<Map<MotionLetter, MotionState>>(new Map());
  /** The last accepted still sign: until the hand changes, it cannot count as the next letter. */
  const acceptedRef = useRef<AcceptedSign | null>(null);
  const lastHandRef = useRef<HandLandmarks | null>(null);
  /** Mistake detection state: a hand in view that does not match for MISTAKE_MS. */
  const mistakeRef = useRef<MistakeState>(initialMistake());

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
  const [currentGrade, setCurrentGrade] = useState<ContextGrade | null>(null);
  const [scores, setScores] = useState<LetterScore[]>([]);
  const [motion, setMotion] = useState<MotionState | null>(null);
  const [simulated, setSimulated] = useState<SignLetter | null>(null);
  const [waitingForRelease, setWaitingForRelease] = useState(false);
  const [mistake, setMistake] = useState(false);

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
      // Letters are measured in true proportions: the 4:3 picture squashes a hand
      // differently at every tilt. (motion.ts corrects for the picture itself.)
      const shape = hand ? trueShape(hand) : null;
      if (shape) lastHandRef.current = shape;

      // --- motion letters (J, Z) ---------------------------------------------
      // They are followed over time by motion.ts and never go through the hold.
      const asked = modeRef.current === 'choose' ? candidatesRef.current : [targetRef.current];
      const motionLetters = asked.filter((l): l is MotionLetter => l !== undefined && isMotionLetter(l));
      const motionTarget = modeRef.current === 'target' ? motionLetters[0] : undefined;
      let shown: MotionState | null = null;
      if (!waitingRef.current) {
        if (hand && attemptStartRef.current === null) attemptStartRef.current = now;
        const states = new Map(
          motionLetters.map((letter) => [
            letter,
            motionStep(motionStatesRef.current.get(letter) ?? initialMotion(letter), { hand, now }),
          ]),
        );
        motionStatesRef.current = states;
        const all = [...states.values()];
        const done = all.find((s) => s.phase === 'done');
        const drawing = all.find((s) => s.phase === 'drawing');
        shown = done ?? drawing ?? (asked.length === 1 ? all[0] : undefined) ?? null;

        // A moving hand is not holding a still letter: with J also possible, I
        // only counts while the hand stays put.
        if (done || drawing) {
          mistakeRef.current = mistakeStep(mistakeRef.current, {
            handSeen: hand !== null,
            matching: true,
            now,
          });
          setMistake(mistakeRef.current.mistake);
          smoother.reset();
          holdRef.current = initialHold();
          lastConfirmedRef.current = null;
          lastFireAtRef.current = null;
          lastGradesRef.current = [];
          setScores([]);
          setHold(holdRef.current);
          setCurrent(EMPTY_CURRENT);
          setCurrentGrade(null);
          setMotion(shown);
          if (done) {
            const start = attemptStartRef.current;
            attemptStartRef.current = null;
            motionStatesRef.current = new Map();
            acceptedRef.current = null;
            mistakeRef.current = initialMistake();
            setMistake(false);
            onConfirmRef.current?.(done.letter, done.strokeMs, start !== null ? now - start : 0, {
              letter: done.letter,
              tier: 'exact',
              score: 1,
              exactScore: 1,
              familyScore: 1,
              lookalike: done.letter,
              hints: [],
            });
          }
          return;
        }
      }
      setMotion(shown);

      // Raw per-frame scores (null hand -> smoother decays instead). Scores come
      // from context grading so look-alike letters are graded against what the
      // game expects.
      let raw: LetterScore[] | null = null;
      let grades: ContextGrade[] = [];
      if (hand && motionTarget !== undefined) {
        // Just enough for the screen to know a hand is there: kept under
        // RELEASE_THRESHOLD, so holding still can never confirm J or Z.
        raw = [
          {
            letter: motionTarget,
            score: Math.min(shown?.shape ?? 0, RELEASE_THRESHOLD - 0.01),
            hints: shown?.hint ? [shown.hint] : [],
          },
        ];
      } else if (shape) {
        if (modeRef.current === 'choose') {
          const stillCandidates = candidatesRef.current.filter((l) => !isMotionLetter(l));
          const gs = rankInContext(shape, stillCandidates);
          grades = gs;
          const accepted = acceptedRef.current;
          raw = gs.map((g) => {
            const score = toRaw(g, exactOnlyRef.current);
            if (accepted === null || !stillHolding(accepted, shape, g.letter)) return score;
            // Same cap as a look-alike: shown, but it can never confirm.
            return {
              letter: g.letter,
              score: Math.min(score.score, RELEASE_THRESHOLD - 0.01),
              hints: [`That still looks like ${accepted.letter}. Now change to ${g.letter}.`, ...g.hints],
            };
          });
        } else {
          const t = targetRef.current;
          if (t) {
            const g = gradeInContext(shape, t);
            grades = [g];
            raw = [toRaw(g, exactOnlyRef.current)];
          } else {
            raw = [];
          }
        }
      }
      lastGradesRef.current = grades;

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
          setCurrentGrade(findGrade(topLetter, grades));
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
        lastFireAtRef.current = null;
        attemptStartRef.current = null;
      }

      // --- mistake detection -------------------------------------------------
      // Only frames that got past the release gate count: a held hand while
      // waiting for release is not the player being stuck.
      mistakeRef.current = mistakeStep(mistakeRef.current, {
        handSeen: hand !== null,
        matching:
          (topLetter !== null && topScore >= MATCH_THRESHOLD) ||
          shown?.phase === 'drawing',
        now,
      });
      setMistake(mistakeRef.current.mistake);

      // attemptStart = first non-null hand frame after enable/reset/confirm.
      if (hand && attemptStartRef.current === null) {
        attemptStartRef.current = now;
      }

      const prev = holdRef.current;
      // Feed the TOP smoothed entry: do NOT null the letter below
      // MATCH_THRESHOLD — holdStep's own threshold + release hysteresis decide.
      const next = holdStep(prev, { letter: topLetter, score: topScore, now }, { holdMs: holdMsRef.current });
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
      setCurrentGrade(findGrade(topLetter, grades));

      if (next.confirmed !== null) {
        // Fire exactly once on the rising edge of a confirmed letter that
        // differs from the last confirmed one. holdStep keeps `confirmed`
        // sticky while the same letter keeps matching, and we additionally
        // require it to fall back to null before another confirm.
        if (prev.confirmed === null && next.confirmed !== lastConfirmedRef.current) {
          const start = attemptStartRef.current;
          const totalMs = start !== null ? now - start : 0;
          const holdMs = next.since !== null ? now - next.since : 0;
          const latestGrade = findGrade(next.confirmed, grades);
          // Smoothing can confirm on a frame whose raw grade dropped to 'miss';
          // report that as 'close' so the caller never shows a miss on confirm.
          const confirmGrade: ContextGrade | undefined =
            latestGrade === null
              ? undefined
              : latestGrade.tier === 'miss'
                ? { ...latestGrade, tier: 'close' }
                : latestGrade;
          mistakeRef.current = initialMistake();
          setMistake(false);
          if (lastHandRef.current) {
            acceptedRef.current = { letter: next.confirmed, hand: lastHandRef.current };
          }
          onConfirmRef.current?.(next.confirmed, holdMs, totalMs, confirmGrade);
          lastConfirmedRef.current = next.confirmed;
          lastFireAtRef.current = now;
          // A new attempt begins on the next non-null hand frame.
          attemptStartRef.current = null;
        } else if (
          // Same hold continuing: repeat-confirm the letter (spelling double
          // letters) once every repeatHoldMs of continued holding.
          next.confirmed === lastConfirmedRef.current &&
          repeatHoldMsRef.current !== undefined &&
          lastFireAtRef.current !== null &&
          now - lastFireAtRef.current >= repeatHoldMsRef.current
        ) {
          const holdMs = now - lastFireAtRef.current;
          const latestGrade = findGrade(next.confirmed, grades);
          const confirmGrade: ContextGrade | undefined =
            latestGrade === null
              ? undefined
              : latestGrade.tier === 'miss'
                ? { ...latestGrade, tier: 'close' }
                : latestGrade;
          mistakeRef.current = initialMistake();
          setMistake(false);
          if (lastHandRef.current) {
            acceptedRef.current = { letter: next.confirmed, hand: lastHandRef.current };
          }
          onConfirmRef.current?.(next.confirmed, holdMs, undefined, confirmGrade);
          lastFireAtRef.current = now;
        }
      } else {
        // hold.confirmed went back to null: a new letter (even the same one)
        // may be confirmed again.
        lastConfirmedRef.current = null;
        lastFireAtRef.current = null;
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
      lastFireAtRef.current = null;
      attemptStartRef.current = null;
      releasedAccumRef.current = 0;
      releaseStartRef.current = null;
      lastGradesRef.current = [];
      motionStatesRef.current.clear();
      acceptedRef.current = null;
      mistakeRef.current = initialMistake();
      setMistake(false);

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
      setCurrentGrade(null);
      setMotion(null);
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
    let startTime = 0;
    // Null-frame replay after key up, so the hold machine sees the hand gone
    // for long enough to reset — just like a real camera keeps sending frames.
    let nullInterval: ReturnType<typeof setInterval> | null = null;
    let nullTimeout: ReturnType<typeof setTimeout> | null = null;

    const stopNullFrames = () => {
      if (nullInterval !== null) {
        clearInterval(nullInterval);
        nullInterval = null;
      }
      if (nullTimeout !== null) {
        clearTimeout(nullTimeout);
        nullTimeout = null;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isTypingKey(e)) return;
      const letter = SIM_KEYS[e.key.toLowerCase()];
      if (!letter) return;
      if (simulatedRef.current !== null) return; // a key is already held

      stopNullFrames();
      simulatedRef.current = letter;
      setSimulated(letter);
      frame = 0;
      startTime = performance.now();
      const send = () => {
        if (isMotionLetter(letter)) {
          onHandRef.current(
            makeMotionHand(letter, performance.now() - startTime, { jitter: 0.003, seed: frame++ }),
            null,
          );
        } else {
          onHandRef.current(asCameraSees(makeHand(letter, { jitter: 0.003, seed: frame++ })), null);
        }
      };
      send();
      interval = setInterval(send, 33);
    };

    /** Ends the simulated sign, as lifting the key does. */
    const release = () => {
      if (simulatedRef.current === null) return;
      simulatedRef.current = null;
      setSimulated(null);
      if (interval !== null) {
        clearInterval(interval);
        interval = null;
      }
      onHandRef.current(null, null);
      // Keep sending null frames for 600 ms (camera parity) so the hold
      // machine's grace period elapses and it resets.
      nullInterval = setInterval(() => {
        onHandRef.current(null, null);
      }, 33);
      nullTimeout = setTimeout(stopNullFrames, 600);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (SIM_KEYS[e.key.toLowerCase()] === simulatedRef.current) release();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    // A key let go while another window has focus sends no keyup here.
    window.addEventListener('blur', release);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
      if (interval !== null) clearInterval(interval);
      stopNullFrames();
      simulatedRef.current = null;
      setSimulated(null);
    };
  }, [enabled]);

  return {
    onHand,
    current,
    currentGrade,
    scores,
    hold,
    motion,
    simulated,
    waitingForRelease,
    mistake,
    reset,
  };
}

export default useSignInput;
