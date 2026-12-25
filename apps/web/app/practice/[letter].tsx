import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
import { PlayLayout } from '../../src/hand/PlayLayout';
import { motionCue, motionPercent, motionTrail } from '../../src/hand/motionCue';
import { useSignInput } from '../../src/hand/useSignInput';
import { todayLocal, useProgress } from '../../src/progress/ProgressProvider';
import XpToast from '../../src/progress/XpToast';
import { SIGN_IMAGES, fitSign } from '../../src/lib/signImages';
import { Button } from '../../src/ui/Button';
import { HintsCard } from '../../src/ui/HintsCard';
import { HoldMeter } from '../../src/ui/HoldMeter';
import { LetterBadge } from '../../src/ui/LetterBadge';
import {
  cardStyle,
  colors,
  eyebrowStyle,
  fontSize,
  fontWeight,
  layout,
  lineHeight,
  radius,
  shadow,
  space,
} from '../../src/ui/theme';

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
        ? colors.teal
        : colors.yellow
      : matched
        ? colors.teal
        : score > 0
          ? colors.coral
          : colors.yellow;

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
      <LetterBadge letter={lesson.letter} small={narrow} />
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
      <View style={[styles.statPill, styles.statStreak]}>
        <Text style={styles.statLabel}>Streak</Text>
        <Text style={styles.statValue}>🔥 {streak}</Text>
      </View>
      <View style={[styles.statPill, styles.statBest]}>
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
        <HoldMeter
          percent={pct}
          barColor={barColor}
          status={status}
          secondsLeft={clockRunning ? secondsLeft : null}
        />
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
      <HintsCard hints={hints} />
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
      <PlayLayout
        lead={targetCard}
        camera={cameraCard}
        extra={
          <>
            {debugOverlay}
            {statsRow}
            {hintsCard}
            {keyboardHint}
          </>
        }
      />

      {showSuccess ? (
        <View style={styles.successBackdrop}>
          <View
            style={[styles.successCard, narrow && styles.successCardNarrow]}
            role="dialog"
            aria-modal
            aria-label={successTitle}
          >
            <Text style={[styles.successTitle, narrow && styles.successTitleNarrow]} role="heading" aria-level={2}>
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
            <Text style={styles.closeCaption}>
              found it in {(lastTotalMs / 1000).toFixed(1)}s
            </Text>
            <Text style={styles.successSub}>Streak: {streak} 🔥</Text>
            {/* One main action; the rest are quieter so the next step is obvious. */}
            <Button label="Next letter →" onPress={handleNext} />
            <Button variant="secondary" label="Again" onPress={handleAgain} />
            {dueCount > 0 ? (
              <Button
                variant="secondary"
                label="🧠 Sign from memory"
                onPress={() => router.push('/review')}
              />
            ) : null}
            <Button variant="secondary" label="Try Sign Stories" onPress={() => router.push('/story')} />
          </View>
        </View>
      ) : null}

      {timedOut ? (
        <View style={styles.successBackdrop}>
          <View
            style={[styles.successCard, narrow && styles.successCardNarrow]}
            role="dialog"
            aria-modal
            aria-label="Time's up"
          >
            <Text style={[styles.successTitle, narrow && styles.successTitleNarrow]} role="heading" aria-level={2}>
              ⏰ Time&apos;s up!
            </Text>
            {timeoutLookalike ? (
              <Text style={styles.closeHint}>
                It looked like {timeoutLookalike}, not {lesson.letter}.
              </Text>
            ) : null}
            {timeoutHint ? <Text style={styles.closeCaption}>Tip: {timeoutHint}</Text> : null}
            <Button label="Try again" onPress={handleAgain} />
            <Button variant="secondary" label="Next letter →" onPress={handleNext} />
          </View>
        </View>
      ) : null}

      {xp > 0 ? <XpToast key={toastKey} amount={xp} visible={xp > 0} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  targetCard: {
    ...cardStyle,
    padding: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  targetCardNarrow: { padding: space.lg, gap: space.md },
  targetInfo: { flex: 1, gap: space.sm },
  tipText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.medium,
    color: colors.ink,
    lineHeight: lineHeight.lg,
  },
  tipTextNarrow: { fontSize: fontSize.md, lineHeight: lineHeight.md },
  statsRow: { flexDirection: 'row', gap: space.md },
  statPill: {
    flex: 1,
    borderRadius: radius.xl,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  statStreak: { backgroundColor: colors.yellowTint },
  statBest: { backgroundColor: colors.tealTint },
  statLabel: { ...eyebrowStyle },
  statValue: {
    fontSize: fontSize.h2,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginTop: space.xxs,
  },
  cameraCard: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.night,
    alignItems: 'center',
    ...shadow.card,
  },
  keyboardHint: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: space.xs,
  },
  successBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: layout.pagePad,
  },
  successCard: {
    width: '100%',
    maxWidth: layout.column,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.xxl,
    gap: space.md,
    alignItems: 'stretch',
    ...shadow.raised,
  },
  successCardNarrow: { padding: space.lg, gap: space.sm },
  successTitle: {
    fontSize: fontSize.h1,
    fontWeight: fontWeight.black,
    color: colors.ink,
    textAlign: 'center',
  },
  successTitleNarrow: { fontSize: fontSize.h2 },
  closeHint: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.coralDeep,
    textAlign: 'center',
  },
  closeCaption: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  successSub: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.inkSoft,
    textAlign: 'center',
    marginBottom: space.xs,
  },
});
