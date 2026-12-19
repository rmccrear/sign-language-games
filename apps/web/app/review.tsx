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
  buildReviewQueue,
  getLesson,
  holdCue,
  isMotionLetter,
  reviewSummary,
  type ContextGrade,
  type MotionState,
  type SignLetter,
} from '@sign-language-games/shared';
import { DebugOverlay } from '../src/hand/DebugOverlay';
import { HandCamera } from '../src/hand/HandCamera';
import { motionCue, motionTrail } from '../src/hand/motionCue';
import { useSignInput } from '../src/hand/useSignInput';
import { todayLocal, useProgress } from '../src/progress/ProgressProvider';
import XpToast from '../src/progress/XpToast';
import { SIGN_IMAGES, fitSign } from '../src/lib/signImages';

/** Seconds to sign a card from memory, counted from when the hand first appears. */
const ATTEMPT_SECONDS = 10;
/** Motion letters (J, Z) take longer to draw than a still sign takes to hold. */
const MOTION_ATTEMPT_SECONDS = 20;
/** How long the finished card waits before moving on by itself after an exact sign. */
const AUTO_ADVANCE_MS = 1800;

/** Bar fill per motion phase (percent), instead of hold progress. */
const MOTION_PHASE_PERCENT: Record<MotionState['phase'], number> = {
  idle: 0,
  arming: 15,
  ready: 35,
  drawing: 70,
  done: 100,
};

type Queue = ReturnType<typeof buildReviewQueue>;
type Card = Queue['cards'][number];

type Phase = 'signing' | 'retry' | 'done';

/** One tile of the end-of-round summary. */
type CardMark = 'clean' | 'peeked' | 'back' | 'skipped';

const MARK_GLYPH: Record<CardMark, string> = {
  clean: '✅',
  peeked: '👀',
  back: '🔁',
  skipped: '⏭',
};

const MARK_LABEL: Record<CardMark, string> = {
  clean: 'from memory',
  peeked: 'peeked',
  back: 'comes back',
  skipped: 'skipped',
};

type DoneInfo = {
  title: string;
  /** Show the handshape picture and the lesson tip (a miss). */
  showAnswer: boolean;
};

function caughtUpText(nextInDays: number | null): string {
  if (nextInDays === null) return 'All caught up.';
  if (nextInDays === 1) return 'All caught up. Next round tomorrow.';
  return `All caught up. Next round in ${nextInDays} days.`;
}

type RoundProps = {
  queue: Queue;
  narrow: boolean;
  showDebug: boolean;
  onFinish: (marks: CardMark[]) => void;
};

function Round({ queue, narrow, showDebug, onFinish }: RoundProps) {
  const { dispatch } = useProgress();

  const cards = queue.cards;
  const n = cards.length;

  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>('signing');
  const [attempt, setAttempt] = useState(1);
  const [peeked, setPeeked] = useState(false);
  const [closeNote, setCloseNote] = useState(false);
  const [doneInfo, setDoneInfo] = useState<DoneInfo | null>(null);

  // 10-second attempt clock: starts on the first frame with a hand.
  const [attemptStart, setAttemptStart] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [xp, setXp] = useState(0);
  const [toastKey, setToastKey] = useState(0);

  const card: Card | undefined = cards[i];
  const letter: SignLetter | null = card === undefined ? null : card.letter;

  const marksRef = useRef<CardMark[]>([]);
  /** Index of the card that already dispatched its grade (-1 = none). */
  const settledRef = useRef(-1);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetRef = useRef<ReturnType<typeof useSignInput>['reset']>(() => {});
  const didInitialResetRef = useRef(false);

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current !== null) {
      clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const advance = useCallback(() => {
    clearAutoTimer();
    setDoneInfo(null);
    setAttemptStart(null);
    if (i + 1 < n) {
      setI(i + 1);
    } else {
      onFinish([...marksRef.current]);
    }
  }, [clearAutoTimer, i, n, onFinish]);

  const handleConfirm = useCallback(
    (confirmed: SignLetter, holdMs: number, totalMs?: number, grade?: ContextGrade) => {
      if (card === undefined) return;
      // Each card is graded at most once.
      if (settledRef.current === i) return;

      if (grade?.tier === 'close') {
        // A look-alike: keep the card open so the player can keep adjusting.
        setCloseNote(true);
        resetRef.current();
        return;
      }

      settledRef.current = i;
      setCloseNote(false);
      setAttemptStart(null);

      const { xpGained } = dispatch({
        type: 'sign-confirmed',
        letter: confirmed,
        ms: totalMs ?? holdMs,
        source: 'review',
        exact: true,
      });
      setXp(xpGained);
      setToastKey((k) => k + 1);

      if (card.graded) {
        dispatch({
          type: 'review-graded',
          letter: card.letter,
          outcome: peeked ? 'peeked' : 'clean',
        });
      }
      marksRef.current[i] = peeked ? 'peeked' : 'clean';
      setDoneInfo({
        title: peeked ? `👍 ${card.letter}, with a peek` : `✅ ${card.letter} from memory!`,
        showAnswer: false,
      });
      setPhase('done');

      clearAutoTimer();
      autoTimerRef.current = setTimeout(() => {
        autoTimerRef.current = null;
        advance();
      }, AUTO_ADVANCE_MS);
    },
    [advance, card, clearAutoTimer, dispatch, i, peeked],
  );

  const input = useSignInput({
    mode: 'target',
    target: letter ?? undefined,
    candidates: letter === null ? [] : [letter],
    exactOnly: true,
    enabled: phase === 'signing',
    onConfirm: handleConfirm,
  });

  resetRef.current = input.reset;

  const handlePeek = useCallback(() => {
    setPeeked(true);
  }, []);

  const handleSkip = useCallback(() => {
    if (card === undefined || settledRef.current === i) return;
    // Skipping records nothing: the letter stays due.
    settledRef.current = i;
    marksRef.current[i] = 'skipped';
    advance();
  }, [advance, card, i]);

  const handleTryAgain = useCallback(() => {
    setAttempt(2);
    setPhase('signing');
    setCloseNote(false);
    setAttemptStart(null);
    setNowMs(Date.now());
    // The hand that ran out the clock may still be up.
    resetRef.current({ requireRelease: true });
  }, []);

  const matched = Boolean(input.current.letter);
  const score = input.current.score;
  const hints = input.current.hints;
  const holdProgress = Math.max(0, Math.min(1, input.hold.progress));
  const motion = input.motion;

  const handSeen =
    score > 0 || hints.length > 0 || holdProgress > 0 || (motion?.shape ?? 0) > 0;
  const attemptSeconds =
    letter !== null && isMotionLetter(letter) ? MOTION_ATTEMPT_SECONDS : ATTEMPT_SECONDS;
  const clockRunning = attemptStart !== null && phase === 'signing';
  const secondsLeft = clockRunning
    ? Math.max(0, attemptSeconds - (nowMs - (attemptStart ?? nowMs)) / 1000)
    : attemptSeconds;

  // Moving to another card: fresh attempt, clock and hints. The hand that just
  // finished the previous card may still be held, so wait for it to drop.
  useEffect(() => {
    settledRef.current = -1;
    setPeeked(false);
    setAttempt(1);
    setPhase('signing');
    setCloseNote(false);
    setDoneInfo(null);
    setAttemptStart(null);
    setNowMs(Date.now());
    setXp(0);
    clearAutoTimer();
    if (didInitialResetRef.current) {
      resetRef.current({ requireRelease: true });
    } else {
      didInitialResetRef.current = true;
      resetRef.current();
    }
  }, [i, letter, clearAutoTimer]);

  // Start the clock on the first frame with a hand (not while waiting for the
  // previous card's hand to drop).
  useEffect(() => {
    if (attemptStart === null && handSeen && phase === 'signing' && !input.waitingForRelease) {
      const t = Date.now();
      setAttemptStart(t);
      setNowMs(t);
    }
  }, [attemptStart, handSeen, phase, input.waitingForRelease]);

  useEffect(() => {
    if (!clockRunning) return;
    const id = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(id);
  }, [clockRunning]);

  useEffect(() => {
    if (!clockRunning || secondsLeft > 0) return;
    if (card === undefined || settledRef.current === i) return;

    if (attempt === 1) {
      // First attempt ran out: offer one more try, nothing is graded yet.
      setAttemptStart(null);
      setPhase('retry');
      return;
    }

    settledRef.current = i;
    setAttemptStart(null);
    if (card.graded) {
      dispatch({
        type: 'review-graded',
        letter: card.letter,
        outcome: peeked ? 'peeked' : 'missed',
      });
    }
    marksRef.current[i] = peeked ? 'peeked' : 'back';
    setDoneInfo({
      title: card.graded
        ? `Here is ${card.letter}. It comes back tomorrow.`
        : `Here is ${card.letter}.`,
      showAnswer: true,
    });
    setPhase('done');
  }, [attempt, card, clockRunning, dispatch, i, peeked, secondsLeft]);

  // "Close!" is a nudge: let the hold cue show again for the next try.
  useEffect(() => {
    if (!closeNote) return;
    const id = setTimeout(() => setCloseNote(false), 1500);
    return () => clearTimeout(id);
  }, [closeNote]);

  // Clear the auto-advance timer on unmount.
  useEffect(() => clearAutoTimer, [clearAutoTimer]);

  if (card === undefined) return null;

  const lesson = getLesson(card.letter);
  const answerImageSize = narrow
    ? fitSign(card.letter, 90, 80)
    : fitSign(card.letter, 150, 110);
  const isLast = i + 1 >= n;

  const showAllHints = attempt >= 2 || peeked;
  const visibleHints = showAllHints
    ? hints
    : hints.filter((h) => h.startsWith('That looks like'));
  const firstHint = hints[0];
  const holdCueText = holdCue(holdProgress, input.currentGrade?.tier);

  // Coaching never gives the answer away on attempt 1 without a peek.
  let status: string;
  if (motion !== null) {
    status = motionCue(motion, showAllHints);
  } else if (closeNote) {
    status = 'Close! Hold it once more.';
  } else if (holdCueText !== null) {
    status = holdCueText;
  } else if (!showAllHints) {
    status = score > 0 ? 'Not yet, adjust your hand' : 'Show your hand';
  } else if (holdProgress >= 1) {
    status = 'Got it! ✓';
  } else if (matched || holdProgress > 0) {
    status = 'Good, hold it there…';
  } else if (score > 0) {
    status = firstHint !== undefined ? `Almost! ${firstHint}` : 'Almost!';
  } else {
    status = 'Show your hand';
  }

  const motionGood =
    motion !== null &&
    (motion.phase === 'ready' || motion.phase === 'drawing' || motion.phase === 'done');
  const pct =
    motion !== null ? MOTION_PHASE_PERCENT[motion.phase] : Math.round(holdProgress * 100);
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

  const peekBlock = (
    <View style={styles.peekInfo}>
      <Image
        source={SIGN_IMAGES[card.letter]}
        style={answerImageSize}
        resizeMode="contain"
        accessibilityLabel={`${card.letter} handshape`}
      />
      {lesson ? (
        <Text style={[styles.tipText, narrow && styles.tipTextNarrow]}>{lesson.tip}</Text>
      ) : null}
    </View>
  );

  const peekButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        peeked ? `${card.letter} handshape shown` : `Peek at the handshape for ${card.letter}`
      }
      disabled={peeked}
      onPress={handlePeek}
      style={[styles.peekButton, peeked && styles.buttonDisabled]}
    >
      <Text style={styles.peekButtonText}>👀 Peek</Text>
    </Pressable>
  );

  const cardContent =
    phase === 'signing' ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text style={styles.progressText}>
          Sign {i + 1} of {n}
        </Text>
        <View style={styles.badgeRow}>
          <View style={[styles.letterBadge, narrow && styles.letterBadgeNarrow]}>
            <Text style={[styles.letterText, narrow && styles.letterTextNarrow]}>
              {card.letter}
            </Text>
          </View>
        </View>
        <Text style={[styles.memoryText, narrow && styles.tipTextNarrow]}>
          Sign it from memory
        </Text>
        {peeked ? peekBlock : null}
        <View style={styles.actionRow}>
          {peekButton}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Skip ${card.letter}, it stays due`}
            onPress={handleSkip}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        </View>
      </View>
    ) : phase === 'retry' ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text style={styles.progressText}>
          Sign {i + 1} of {n}
        </Text>
        <View style={styles.badgeRow}>
          <View style={[styles.letterBadge, narrow && styles.letterBadgeNarrow]}>
            <Text style={[styles.letterText, narrow && styles.letterTextNarrow]}>
              {card.letter}
            </Text>
          </View>
        </View>
        <Text style={styles.retryTitle}>Not yet.</Text>
        {peeked ? peekBlock : null}
        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Try signing ${card.letter} again`}
            onPress={handleTryAgain}
            style={[styles.button, styles.grow, { backgroundColor: '#2EC4B6' }]}
          >
            <Text style={styles.buttonText}>One more try</Text>
          </Pressable>
          {peekButton}
        </View>
      </View>
    ) : doneInfo !== null ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text style={[styles.doneTitle, narrow && styles.doneTitleNarrow]}>{doneInfo.title}</Text>
        {doneInfo.showAnswer ? peekBlock : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isLast ? 'Finish the round' : 'Next card'}
          onPress={advance}
          style={[styles.button, { backgroundColor: '#3A86FF' }]}
        >
          <Text style={styles.buttonText}>{isLast ? 'Finish' : 'Next →'}</Text>
        </Pressable>
      </View>
    ) : null;

  const cameraCard = (
    <View style={styles.cameraCard}>
      <HandCamera
        onHand={input.onHand}
        highlight={highlight}
        trail={motionTrail(motion)}
        debug={showDebug}
      >
        {phase === 'signing' ? (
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
        ) : null}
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

  const hintsCard =
    phase === 'signing' && !matched && motion === null && visibleHints.length > 0 ? (
      <View style={styles.hintsCard}>
        <Text style={styles.hintsTitle}>Hints</Text>
        {visibleHints.map((hint, idx) => (
          <Text key={`${idx}-${hint}`} style={styles.hintItem}>
            • {hint}
          </Text>
        ))}
      </View>
    ) : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {queue.mode === 'free' ? (
          <Text style={styles.freeNote}>
            Free round: nothing is due, so this doesn&apos;t change your schedule.
          </Text>
        ) : null}
        {cardContent}
        {cameraCard}
        {debugOverlay}
        {hintsCard}
      </ScrollView>
      {xp > 0 ? <XpToast key={toastKey} amount={xp} visible={xp > 0} /> : null}
    </View>
  );
}

export default function ReviewScreen() {
  const { width } = useWindowDimensions();
  const narrow = width < 600;

  const { debug } = useLocalSearchParams<{ debug?: string }>();
  const showDebug = debug === '1';

  const { progress } = useProgress();

  // The round is built once; progress changes never rebuild it.
  const [round, setRound] = useState(0);
  const [queue, setQueue] = useState<Queue>(() => buildReviewQueue(progress, todayLocal()));
  const [finished, setFinished] = useState(false);
  const [marks, setMarks] = useState<CardMark[]>([]);

  const handleFinish = useCallback((next: CardMark[]) => {
    setMarks(next);
    setFinished(true);
  }, []);

  const handleAnotherRound = useCallback(() => {
    setQueue(buildReviewQueue(progress, todayLocal()));
    setMarks([]);
    setFinished(false);
    setRound((r) => r + 1);
  }, [progress]);

  if (queue.mode === 'empty') {
    return (
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, narrow && styles.cardNarrow]}>
            <Text style={styles.emptyTitle}>Nothing to review yet</Text>
            <Text style={styles.emptyText}>
              Sign a letter exactly 3 times in Hold It! and it shows up here.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Practice A in Hold It"
              onPress={() => router.push('/practice/A')}
              style={[styles.button, { backgroundColor: '#2EC4B6' }]}
            >
              <Text style={styles.buttonText}>Practice A</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (finished) {
    const summary = reviewSummary(progress, todayLocal());
    return (
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, narrow && styles.cardNarrow]}>
            <Text style={[styles.summaryTitle, narrow && styles.summaryTitleNarrow]}>
              Round done! 🎉
            </Text>
            <View style={styles.tiles}>
              {queue.cards.map((c, idx) => {
                const mark = marks[idx] ?? 'skipped';
                return (
                  <View
                    key={`${idx}-${c.letter}`}
                    style={styles.tile}
                    accessibilityLabel={`${c.letter} ${MARK_LABEL[mark]}`}
                  >
                    <Text style={styles.tileLetter}>{c.letter}</Text>
                    <Text style={styles.tileMark}>{MARK_GLYPH[mark]}</Text>
                    <Text style={styles.tileLabel}>{MARK_LABEL[mark]}</Text>
                  </View>
                );
              })}
            </View>
            {summary.dueCount > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Start another review round"
                onPress={handleAnotherRound}
                style={[styles.button, { backgroundColor: '#2EC4B6' }]}
              >
                <Text style={styles.buttonText}>More ready. Another round?</Text>
              </Pressable>
            ) : (
              <Text style={styles.caughtUpText}>{caughtUpText(summary.nextInDays)}</Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Play Sign Quest"
              onPress={() => router.push('/story')}
              style={[styles.button, { backgroundColor: '#FFD166' }]}
            >
              <Text style={[styles.buttonText, styles.darkText]}>Sign Quest</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go to Home"
              onPress={() => router.replace('/')}
              style={[styles.button, { backgroundColor: '#2B2D42' }]}
            >
              <Text style={styles.buttonText}>Home</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <Round
      key={round}
      queue={queue}
      narrow={narrow}
      showDebug={showDebug}
      onFinish={handleFinish}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFF9EC',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    gap: 14,
    shadowColor: '#2B2D42',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardNarrow: {
    padding: 14,
    gap: 10,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#8A7A66',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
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
  memoryText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#8A7A66',
    textAlign: 'center',
  },
  peekInfo: {
    alignItems: 'center',
    gap: 8,
  },
  tipText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2B2D42',
    lineHeight: 24,
    textAlign: 'center',
  },
  tipTextNarrow: {
    fontSize: 15,
    lineHeight: 21,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  peekButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 20,
    backgroundColor: '#FFD166',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  peekButtonText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#2B2D42',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  skipButton: {
    minHeight: 56,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#8A7A66',
    textDecorationLine: 'underline',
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
  grow: {
    flex: 1,
  },
  retryTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#2B2D42',
    textAlign: 'center',
  },
  doneTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#2B2D42',
    textAlign: 'center',
  },
  doneTitleNarrow: {
    fontSize: 22,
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
  freeNote: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8A7A66',
    backgroundColor: '#FFF1C9',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    textAlign: 'center',
  },
  summaryTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#2B2D42',
    textAlign: 'center',
  },
  summaryTitleNarrow: {
    fontSize: 22,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  tile: {
    width: 84,
    borderRadius: 16,
    backgroundColor: '#FFF9EC',
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
    borderWidth: 2,
    borderColor: '#FFE7B0',
  },
  tileLetter: {
    fontSize: 26,
    fontWeight: '900',
    color: '#2B2D42',
  },
  tileMark: {
    fontSize: 20,
  },
  tileLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8A7A66',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  caughtUpText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#8A7A66',
    textAlign: 'center',
  },
  darkText: {
    color: '#2B2D42',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#2B2D42',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8A7A66',
    textAlign: 'center',
    lineHeight: 22,
  },
});
