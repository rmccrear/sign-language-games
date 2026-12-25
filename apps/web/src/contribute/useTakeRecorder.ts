/**
 * Take state machine for the "Contribute signs" mode.
 * idle -> countdown -> recording -> review, plus live hand-score plumbing and
 * the web-only keyboard simulation (a/b/c/d keys, same pattern as
 * useSignInput).
 */
import { isTypingKey } from '../hand/keyboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  SAMPLE_LIMITS,
  asCameraSees,
  compactFrame,
  makeHand,
  rankLetters,
  trueShape,
  validateSampleTake,
  type AnyLetter,
  type DominantHand,
  type FrameScore,
  type SampleFrame,
  type SampleLabel,
  type SampleTake,
  type SignerFluency,
  type SignLetter,
} from '@sign-language-games/shared';
import type { HandLandmarks } from '../hand/useHandTracker';

export type RecorderPhase = 'idle' | 'countdown' | 'recording' | 'review';

export type UseTakeRecorderResult = {
  phase: RecorderPhase;
  /** Whole seconds left in the countdown (3,2,1), 0 otherwise. */
  countdown: number;
  /** 0..1 progress through the recording. */
  progress: number;
  /** Frames captured in the current/last take. */
  frames: SampleFrame[];
  /** Latest hand seen (live, any phase) for UI, plus raw classifier ranking of it. */
  liveScores: FrameScore[];
  handVisible: boolean;
  /** true if any frame of the current take came from keyboard simulation. */
  simulated: boolean;
  /** Pass to <HandCamera onHand={...} />. */
  onHand: (hand: HandLandmarks | null, handedness: 'Left' | 'Right' | null) => void;
  /** `takeMs`: recording length, default SAMPLE_LIMITS.takeMs. */
  start: (takeMs?: number) => void;
  discard: () => void;
  /** Builds the take from the recorded frames, or null if fewer than SAMPLE_LIMITS.minFrames. */
  buildTake: (meta: {
    letter: AnyLetter;
    label: SampleLabel;
    profile: {
      signerId: string;
      fluency?: SignerFluency;
      dominantHand?: DominantHand;
    };
    note?: string;
  }) => SampleTake | null;
};

/** Keys that drive the web keyboard simulation. */
const SIM_KEYS: Record<string, SignLetter> = {
  a: 'A',
  b: 'B',
  c: 'C',
  d: 'D',
};

const TICK_MS = 100;

export function useTakeRecorder(): UseTakeRecorderResult {
  // --- machine state (refs are the source of truth, state mirrors render) ---
  const phaseRef = useRef<RecorderPhase>('idle');
  const framesRef = useRef<SampleFrame[]>([]);
  const recordStartRef = useRef<number>(0);
  const startedAtRef = useRef<string | null>(null);
  const simulatedRef = useRef(false);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [countdown, setCountdown] = useState(0);
  const [progress, setProgress] = useState(0);
  const [frames, setFrames] = useState<SampleFrame[]>([]);
  const [liveScores, setLiveScores] = useState<FrameScore[]>([]);
  const [handVisible, setHandVisible] = useState(false);
  const [simulated, setSimulated] = useState(false);

  const setPhaseBoth = useCallback((next: RecorderPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback((takeMs: number = SAMPLE_LIMITS.takeMs) => {
    if (phaseRef.current !== 'idle' && phaseRef.current !== 'review') return;

    clearTimers();
    framesRef.current = [];
    setFrames([]);
    simulatedRef.current = false;
    setSimulated(false);
    startedAtRef.current = null;
    setProgress(0);

    setPhaseBoth('countdown');
    setCountdown(Math.ceil(SAMPLE_LIMITS.countdownMs / 1000));

    const countdownStart = performance.now();

    intervalRef.current = setInterval(() => {
      const now = performance.now();
      if (phaseRef.current === 'countdown') {
        const remaining = SAMPLE_LIMITS.countdownMs - (now - countdownStart);
        setCountdown(Math.max(0, Math.ceil(remaining / 1000)));
      } else if (phaseRef.current === 'recording') {
        const elapsed = now - recordStartRef.current;
        setProgress(Math.min(1, elapsed / takeMs));
      }
    }, TICK_MS);

    timeoutRef.current = setTimeout(() => {
      // recording begins
      setPhaseBoth('recording');
      setCountdown(0);
      setProgress(0);
      recordStartRef.current = performance.now();
      startedAtRef.current = new Date().toISOString();

      timeoutRef.current = setTimeout(() => {
        // recording ends
        setPhaseBoth('review');
        setProgress(1);
        if (intervalRef.current !== null) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }, takeMs);
    }, SAMPLE_LIMITS.countdownMs);
  }, [clearTimers, setPhaseBoth]);

  const discard = useCallback(() => {
    clearTimers();
    setPhaseBoth('idle');
    setCountdown(0);
    setProgress(0);
    framesRef.current = [];
    setFrames([]);
    simulatedRef.current = false;
    setSimulated(false);
    startedAtRef.current = null;
  }, [clearTimers, setPhaseBoth]);

  const onHand = useCallback(
    (hand: HandLandmarks | null, handedness: 'Left' | 'Right' | null) => {
      if (hand !== null) {
        const scores: FrameScore[] = rankLetters(trueShape(hand)).map((s) => ({
          letter: s.letter,
          score: s.score,
        }));
        setLiveScores(scores);
        setHandVisible(true);

        if (
          phaseRef.current === 'recording' &&
          framesRef.current.length < SAMPLE_LIMITS.maxFrames
        ) {
          const frame = compactFrame({
            t: performance.now() - recordStartRef.current,
            handedness,
            landmarks: hand.map((p) => ({ x: p.x, y: p.y, z: p.z })),
            scores,
          });
          framesRef.current.push(frame);
          setFrames(framesRef.current.slice());
        }
      } else {
        setLiveScores([]);
        setHandVisible(false);
      }
    },
    [],
  );

  // The simulation loop needs the latest onHand without re-binding listeners.
  const onHandRef = useRef<
    (hand: HandLandmarks | null, handedness: 'Left' | 'Right' | null) => void
  >(() => {});
  onHandRef.current = onHand;

  const buildTake = useCallback<
    UseTakeRecorderResult['buildTake']
  >((meta) => {
    if (framesRef.current.length < SAMPLE_LIMITS.minFrames) return null;
    const startedAt = startedAtRef.current;
    if (startedAt === null) return null;

    const take: SampleTake = {
      v: 1,
      letter: meta.letter,
      label: meta.label,
      source: simulatedRef.current ? 'simulated' : 'camera',
      startedAt,
      signerId: meta.profile.signerId,
      frames: framesRef.current.slice(),
    };
    if (meta.profile.fluency !== undefined) take.fluency = meta.profile.fluency;
    if (meta.profile.dominantHand !== undefined) {
      take.dominantHand = meta.profile.dominantHand;
    }
    const note = meta.note?.trim();
    if (note !== undefined && note.length > 0) {
      take.note = note.slice(0, SAMPLE_LIMITS.maxNote);
    }

    const result = validateSampleTake(take);
    if (result.ok) return result.take;
    console.warn('Invalid take:', result.errors);
    return null;
  }, []);

  // Clear all timers on unmount.
  useEffect(() => clearTimers, [clearTimers]);

  // --- keyboard simulation (web only) --------------------------------------
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    let interval: ReturnType<typeof setInterval> | null = null;
    let frame = 0;
    const heldRef = { current: null as SignLetter | null };

    const markSimulated = () => {
      if (phaseRef.current === 'recording' && !simulatedRef.current) {
        simulatedRef.current = true;
        setSimulated(true);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (isTypingKey(e)) return;
      const letter = SIM_KEYS[e.key.toLowerCase()];
      if (!letter) return;
      if (heldRef.current !== null) return; // a key is already held

      heldRef.current = letter;
      frame = 0;
      markSimulated();
      onHandRef.current(asCameraSees(makeHand(letter, { jitter: 0.003, seed: frame++ })), 'Right');
      interval = setInterval(() => {
        markSimulated();
        onHandRef.current(
          asCameraSees(makeHand(letter, { jitter: 0.003, seed: frame++ })),
          'Right',
        );
      }, 33);
    };

    /** Ends the simulated sign, as lifting the key does. */
    const release = () => {
      if (heldRef.current === null) return;
      heldRef.current = null;
      if (interval !== null) {
        clearInterval(interval);
        interval = null;
      }
      onHandRef.current(null, null);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (SIM_KEYS[e.key.toLowerCase()] === heldRef.current) release();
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
      heldRef.current = null;
    };
  }, []);

  return {
    phase,
    countdown,
    progress,
    frames,
    liveScores,
    handVisible,
    simulated,
    onHand,
    start,
    discard,
    buildTake,
  };
}

export default useTakeRecorder;
