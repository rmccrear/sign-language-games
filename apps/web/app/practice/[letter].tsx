import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  getLesson,
  holdCue,
  isMotionLetter,
  LESSONS,
  reviewSummary,
  unlockedLetters,
  type ContextGrade,
  type SignLetter,
} from '@sign-language-games/shared';
import { DebugOverlay } from '../../src/hand/DebugOverlay';
import { HandCamera } from '../../src/hand/HandCamera';
import { motionCue, motionPercent, motionTrail } from '../../src/hand/motionCue';
import { useSignInput } from '../../src/hand/useSignInput';
import { todayLocal, useProgress } from '../../src/progress/ProgressProvider';
import XpToast from '../../src/progress/XpToast';
import { SIGN_IMAGES, fitSign } from '../../src/lib/signImages';

/** Seconds to finish the letter, counted from when the hand first appears. */
const ATTEMPT_SECONDS = 10;
/** Motion letters (J, Z) are drawn over time, so they get longer. */
const MOTION_ATTEMPT_SECONDS = 20;

export default function HoldItPractice() {
  const { width } = useWindowDimensions();
  const narrow = width < 600;

  const { letter, debug } = useLocalSearchParams<{ letter?: string; debug?: string }>();
  const showDebug = debug === '1';
  const upper = (letter ?? 'A').toUpperCase();
  const lesson = getLesson(upper) ?? getLesson('A') ?? LESSONS[0]!;
  const motionLetter = isMotionLetter(lesson.letter);

  const { dispatch, progress } = useProgress();
  const dueCount = reviewSummary(progress, todayLocal()).dueCount;

  const [xp, setXp] = useState(0);
  const [toastKey, setToastKey] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastHoldMs, setLastHoldMs] = useState(0);
  const [lastTotalMs, setLastTotalMs] = useState(0);
  const [lastExact, setLastExact] = useState(true);
  const [lastLookalike, setLastLookalike] = useState<SignLetter | null>(null);
  const [lastHint, setLastHint] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [bestTotalMs, setBestTotalMs] = useState<number | null>(null);
  // 10-second attempt clock: starts on the first frame with a hand.
  const [attemptStart, setAttemptStart] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const [timeoutLookalike, setTimeoutLookalike] = useState<SignLetter | null>(null);
  const [timeoutHint, setTimeoutHint] = useState<string | null>(null);

  const handleConfirm = useCallback(
    (confirmed: SignLetter, holdMs: number, totalMs?: number, grade?: ContextGrade) => {
      const total = totalMs ?? holdMs;
      const exact = grade?.tier !== 'close';
      const { xpGained } = dispatch({
        type: 'sign-confirmed',
        letter: confirmed,
        ms: total,
        source: 'practice',
        exact,
      });
      setXp(xpGained);
      setToastKey((k) => k + 1);
      setLastHoldMs(holdMs);
      setLastTotalMs(total);
      setLastExact(exact);
      setLastLookalike(grade?.lookalike ?? null);
      setLastHint(grade?.hints[1] ?? grade?.hints[0] ?? null);
      setShowSuccess(true);
      setAttemptStart(null);
      setStreak((s) => (exact ? s + 1 : s));
      setBestTotalMs((b) => (b === null || total < b ? total : b));
    },
    [dispatch],
  );

  const input = useSignInput({
    mode: 'target',
    target: lesson.letter,
    candidates: [lesson.letter],
    onConfirm: handleConfirm,
    // A look-alike (e.g. G on the D screen) is a hint, not the end of the round.
    exactOnly: true,
    enabled: !timedOut,
  });

  const resetRef = useRef(input.reset);
  resetRef.current = input.reset;

  // The initial mount has no held hand to drop, so it must not gate input.
  const didInitialResetRef = useRef(false);

  useEffect(() => {
    setShowSuccess(false);
    setTimedOut(false);
    setAttemptStart(null);
    setXp(0);
    setLastHoldMs(0);
    setLastTotalMs(0);
    setLastExact(true);
    setLastLookalike(null);
    setLastHint(null);
    if (didInitialResetRef.current) {
      // Auto-continue: the hand that just confirmed may still be held, so wait
      // for it to be dropped before grading the new letter.
      resetRef.current({ requireRelease: true });
    } else {
      didInitialResetRef.current = true;
      resetRef.current();
    }
  }, [lesson.letter]);

  const handleAgain = useCallback(() => {
    setShowSuccess(false);
    setTimedOut(false);
    setAttemptStart(null);
    setXp(0);
    setLastHoldMs(0);
    setLastTotalMs(0);
    setLastExact(true);
    setLastLookalike(null);
    setLastHint(null);
    // The confirming hand is still up: require a release before retrying.
    resetRef.current({ requireRelease: true });
  }, []);

  const handleNext = useCallback(() => {
    const unlocked = unlockedLetters(progress);
    const index = unlocked.indexOf(lesson.letter);
    const nextLetter =
      index >= 0 ? unlocked[(index + 1) % unlocked.length] : unlocked[0];
    setShowSuccess(false);
    setTimedOut(false);
    setAttemptStart(null);
    router.replace(`/practice/${nextLetter ?? lesson.letter}`);
  }, [lesson.letter, progress]);

  const motion = input.motion;
  const matched = Boolean(input.current.letter);
  const score = input.current.score;
  const hints = input.current.hints ?? [];
  const holdProgress = Math.max(0, Math.min(1, input.hold.progress));
  const pct =
    motion !== null ? motionPercent(motion) : Math.round(holdProgress * 100);

  const handSeen =
    score > 0 || hints.length > 0 || holdProgress > 0 || (motion?.shape ?? 0) > 0;
  const clockRunning = attemptStart !== null && !showSuccess && !timedOut;

  // Start the clock on the first frame with a hand (not while waiting for
  // the previous letter's hand to drop).
  useEffect(() => {
    if (attemptStart === null && handSeen && !showSuccess && !timedOut && !input.waitingForRelease) {
      const t = Date.now();
      setAttemptStart(t);
      setNowMs(t);
    }
  }, [attemptStart, handSeen, showSuccess, timedOut, input.waitingForRelease]);

  useEffect(() => {
    if (!clockRunning) return;
    const id = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(id);
  }, [clockRunning]);

  const attemptSeconds = motionLetter ? MOTION_ATTEMPT_SECONDS : ATTEMPT_SECONDS;
  const secondsLeft = clockRunning
    ? Math.max(0, attemptSeconds - (nowMs - (attemptStart ?? nowMs)) / 1000)
    : attemptSeconds;

  const latestHintsRef = useRef<string[]>([]);
  latestHintsRef.current = hints;
  const latestGradeRef = useRef(input.currentGrade);
  latestGradeRef.current = input.currentGrade;

  useEffect(() => {
    if (!clockRunning || secondsLeft > 0) return;
    const g = latestGradeRef.current;
    const lookalike = g && g.lookalike !== lesson.letter && g.familyScore >= 0.7 ? g.lookalike : null;
    const tips = latestHintsRef.current.filter((h) => !h.startsWith('That looks like'));
    setTimeoutLookalike(lookalike);
    setTimeoutHint(tips[0] ?? null);
    setTimedOut(true);
    setStreak(0);
  }, [clockRunning, secondsLeft, lesson.letter]);

  const motionGood =
    motion !== null &&
    (motion.phase === 'ready' || motion.phase === 'drawing' || motion.phase === 'done');
  const highlight =
    motion !== null
      ? motionGood
        ? 'good'
        : 'none'
      : matched
        ? 'good'
        : score > 0
          ? 'bad'
          : 'none';
  const barColor =
    motion !== null
      ? motionGood
        ? '#2EC4B6'
        : '#FFD166'
      : matched
        ? '#2EC4B6'
        : score > 0
          ? '#FF6B6B'
          : '#FFD166';

  const holdCueText = holdCue(holdProgress, input.currentGrade?.tier);
  let status = 'Show your hand';
  if (motion !== null) {
    status = motionCue(motion);
  } else if (holdCueText !== null) {
    status = holdCueText;
  } else if (holdProgress >= 1) {
    status = 'Got it! ✓';
  } else if (matched || holdProgress > 0) {
    status = 'Good, hold it there…';
  } else if (score > 0) {
    status = hints.length > 0 ? `Almost! ${hints[0]}` : 'Almost!';
  }

  const targetImageSize = narrow
    ? fitSign(lesson.letter, 90, 80)
    : fitSign(lesson.letter, 150, 110);

  const targetCard = (
    <View style={[styles.targetCard, narrow && styles.targetCardNarrow]}>
      <View style={[styles.letterBadge, narrow && styles.letterBadgeNarrow]}>
        <Text style={[styles.letterText, narrow && styles.letterTextNarrow]}>
          {lesson.letter}
        </Text>
      </View>
      <View style={styles.targetInfo}>
        <Image
          source={SIGN_IMAGES[lesson.letter]}
          style={targetImageSize}
          resizeMode="contain"
          accessibilityLabel={`${lesson.letter} handshape ${lesson.emoji}`}
        />
        <Text style={[styles.tipText, narrow && styles.tipTextNarrow]}>{lesson.tip}</Text>
      </View>
    </View>
  );

  const statsRow = (
    <View style={styles.statsRow}>
      <View style={[styles.statPill, { backgroundColor: '#FFF1C9' }]}>
        <Text style={styles.statLabel}>Streak</Text>
        <Text style={styles.statValue}>🔥 {streak}</Text>
      </View>
      <View style={[styles.statPill, { backgroundColor: '#D9F5F0' }]}>
        <Text style={styles.statLabel}>Best time</Text>
        <Text style={styles.statValue}>
          {bestTotalMs === null ? '—' : `${(bestTotalMs / 1000).toFixed(1)}s`}
        </Text>
      </View>
    </View>
  );

  const cameraCard = (
    <View style={styles.cameraCard}>
      <HandCamera
        onHand={input.onHand}
        highlight={highlight}
        trail={motionTrail(motion)}
        debug={showDebug}
      >
        <View style={styles.overlay}>
          <View style={styles.holdTrack}>
            <View
              style={[
                styles.holdFill,
                { width: `${pct}%` as `${number}%`, backgroundColor: barColor },
              ]}
            />
          </View>
          <Text style={styles.statusText}>{status}</Text>
          {clockRunning ? (
            <Text style={[styles.timerText, secondsLeft <= 3 && styles.timerTextLow]}>
              ⏱ {Math.ceil(secondsLeft)}s
            </Text>
          ) : null}
        </View>
      </HandCamera>
    </View>
  );

  const debugOverlay = showDebug ? (
    <DebugOverlay
      scores={input.scores}
      hold={input.hold}
      waitingForRelease={input.waitingForRelease}
    />
  ) : null;

  // The motion status text already carries the hint, so no hints card then.
  const hintsCard =
    motion === null && !matched && hints.length > 0 ? (
      <View style={styles.hintsCard}>
        <Text style={styles.hintsTitle}>Hints</Text>
        {hints.map((hint, i) => (
          <Text key={`${i}-${hint}`} style={styles.hintItem}>
            • {hint}
          </Text>
        ))}
      </View>
    ) : null;

  const keyboardHint = (
    <Text style={styles.keyboardHint}>
      {motionLetter
        ? `No camera? Hold the ${lesson.letter} key until it finishes drawing.`
        : `No camera? Hold the letter's key (like ${lesson.letter}) to simulate a sign.`}
    </Text>
  );

  const successTitle = motionLetter
    ? `✅ Perfect ${lesson.letter}! drawn in ${(lastHoldMs / 1000).toFixed(1)}s`
    : lastExact
      ? `✅ Perfect ${lesson.letter}! held ${(lastHoldMs / 1000).toFixed(1)}s`
      : lastLookalike !== null && lastLookalike !== lesson.letter
        ? `👍 Close! That looked like ${lastLookalike}`
        : '👍 Close!';

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {narrow ? (
          <>
            {targetCard}
            {cameraCard}
            {debugOverlay}
            {statsRow}
            {hintsCard}
            {keyboardHint}
          </>
        ) : (
          <>
            {targetCard}
            {statsRow}
            {cameraCard}
            {debugOverlay}
            {hintsCard}
            {keyboardHint}
          </>
        )}
      </ScrollView>

      {showSuccess ? (
        <View style={styles.successBackdrop}>
          <View style={[styles.successCard, narrow && styles.successCardNarrow]}>
            <Text style={[styles.successTitle, narrow && styles.successTitleNarrow]}>
              {successTitle}
            </Text>
            {!lastExact && lastHint ? (
              <Text style={styles.closeHint}>{lastHint}</Text>
            ) : null}
            {!lastExact ? (
              <Text style={styles.closeCaption}>
                Counts for XP — sign it exactly to level it up.
              </Text>
            ) : null}
            <Text style={styles.successTotal}>
              found it in {(lastTotalMs / 1000).toFixed(1)}s
            </Text>
            <Text style={styles.successSub}>Streak: {streak} 🔥</Text>
            <Pressable
              style={[styles.button, { backgroundColor: '#2EC4B6' }]}
              onPress={handleAgain}
            >
              <Text style={styles.buttonText}>Again</Text>
            </Pressable>
            <Pressable
              style={[styles.button, { backgroundColor: '#3A86FF' }]}
              onPress={handleNext}
            >
              <Text style={styles.buttonText}>Next letter →</Text>
            </Pressable>
            {dueCount > 0 ? (
              <Pressable
                style={[styles.button, { backgroundColor: '#FF6B6B' }]}
                onPress={() => router.push('/review')}
              >
                <Text style={styles.buttonText}>🧠 Sign from memory</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[styles.button, { backgroundColor: '#FFD166' }]}
              onPress={() => router.push('/story')}
            >
              <Text style={[styles.buttonText, { color: '#2B2D42' }]}>Try Sign Stories</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {timedOut ? (
        <View style={styles.successBackdrop}>
          <View style={[styles.successCard, narrow && styles.successCardNarrow]}>
            <Text style={[styles.successTitle, narrow && styles.successTitleNarrow]}>
              ⏰ Time&apos;s up!
            </Text>
            {timeoutLookalike ? (
              <Text style={styles.closeHint}>
                It looked like {timeoutLookalike}, not {lesson.letter}.
              </Text>
            ) : null}
            {timeoutHint ? <Text style={styles.closeCaption}>Tip: {timeoutHint}</Text> : null}
            <Pressable
              style={[styles.button, { backgroundColor: '#2EC4B6' }]}
              onPress={handleAgain}
            >
              <Text style={styles.buttonText}>Try again</Text>
            </Pressable>
            <Pressable
              style={[styles.button, { backgroundColor: '#3A86FF' }]}
              onPress={handleNext}
            >
              <Text style={styles.buttonText}>Next letter →</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {xp > 0 ? <XpToast key={toastKey} amount={xp} visible={xp > 0} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  timerText: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  timerTextLow: {
    color: '#FF6B6B',
  },
  screen: {
    flex: 1,
    backgroundColor: '#FFF9EC',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  targetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#2B2D42',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  targetCardNarrow: {
    padding: 14,
    gap: 12,
  },
  letterBadge: {
    width: 96,
    height: 96,
    borderRadius: 20,
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeNarrow: {
    width: 64,
    height: 64,
    borderRadius: 16,
  },
  letterText: {
    fontSize: 56,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  letterTextNarrow: {
    fontSize: 38,
  },
  targetInfo: {
    flex: 1,
    gap: 6,
  },
  tipText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2B2D42',
    lineHeight: 24,
  },
  tipTextNarrow: {
    fontSize: 15,
    lineHeight: 21,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statPill: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#8A7A66',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#2B2D42',
    marginTop: 2,
  },
  cameraCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#2B2D42',
    alignItems: 'center',
    shadowColor: '#2B2D42',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    gap: 10,
  },
  holdTrack: {
    height: 18,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
  },
  holdFill: {
    height: '100%',
    borderRadius: 20,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  hintsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    gap: 6,
    borderWidth: 2,
    borderColor: '#FFE7B0',
  },
  hintsTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FF6B6B',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  hintItem: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2B2D42',
    lineHeight: 22,
  },
  keyboardHint: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8A7A66',
    textAlign: 'center',
    marginTop: 4,
  },
  successBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(43,45,66,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  successCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    gap: 12,
    alignItems: 'stretch',
  },
  successCardNarrow: {
    padding: 18,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#2B2D42',
    textAlign: 'center',
  },
  successTitleNarrow: {
    fontSize: 22,
  },
  closeHint: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FF6B6B',
    textAlign: 'center',
  },
  closeCaption: {
    fontSize: 13,
    fontWeight: '700',
    color: '#8A7A66',
    textAlign: 'center',
  },
  successTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8A7A66',
    textAlign: 'center',
  },
  successSub: {
    fontSize: 16,
    fontWeight: '800',
    color: '#8A7A66',
    textAlign: 'center',
    marginBottom: 4,
  },
  button: {
    minHeight: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
