import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
  buildReviewQueue,
  getLesson,
  holdCue,
  isMotionLetter,
  reviewSummary,
  type ContextGrade,
  type SignLetter,
} from '@sign-language-games/shared';
import { DebugOverlay } from '../src/hand/DebugOverlay';
import { HandCamera } from '../src/hand/HandCamera';
import { PlayLayout } from '../src/hand/PlayLayout';
import { motionCue, motionPercent, motionTrail } from '../src/hand/motionCue';
import { useSignInput } from '../src/hand/useSignInput';
import { PageScroll } from '../src/nav/PageScroll';
import { todayLocal, useProgress } from '../src/progress/ProgressProvider';
import XpToast from '../src/progress/XpToast';
import { SIGN_IMAGES, fitSign } from '../src/lib/signImages';
import { Button } from '../src/ui/Button';
import { HintsCard } from '../src/ui/HintsCard';
import { HoldMeter } from '../src/ui/HoldMeter';
import { LetterBadge } from '../src/ui/LetterBadge';
import { Tappable } from '../src/ui/Tappable';
import {
  cardStyle,
  colors,
  eyebrowStyle,
  fontSize,
  fontWeight,
  layout,
  lineHeight,
  linkStyle,
  radius,
  shadow,
  space,
} from '../src/ui/theme';

/** Seconds to sign a card from memory, counted from when the hand first appears. */
const ATTEMPT_SECONDS = 10;
/** Motion letters (J, Z) take longer to draw than a still sign takes to hold. */
const MOTION_ATTEMPT_SECONDS = 20;
/** How long the finished card waits before moving on by itself after an exact sign. */
const AUTO_ADVANCE_MS = 1800;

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
    motion !== null ? motionPercent(motion) : Math.round(holdProgress * 100);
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
    <Button
      variant="accent"
      grow
      label="👀 Peek"
      accessibilityLabel={
        peeked ? `${card.letter} handshape shown` : `Peek at the handshape for ${card.letter}`
      }
      disabled={peeked}
      onPress={handlePeek}
    />
  );

  const cardContent =
    phase === 'signing' ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text style={styles.progressText}>
          Sign {i + 1} of {n}
        </Text>
        <View style={styles.badgeRow}>
          <LetterBadge letter={card.letter} small={narrow} />
        </View>
        <Text style={[styles.memoryText, narrow && styles.tipTextNarrow]}>
          Sign it from memory
        </Text>
        {peeked ? peekBlock : null}
        <View style={styles.actionRow}>
          {peekButton}
          <Tappable
            accessibilityRole="button"
            accessibilityLabel={`Skip ${card.letter}, it stays due`}
            onPress={handleSkip}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Tappable>
        </View>
      </View>
    ) : phase === 'retry' ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text style={styles.progressText}>
          Sign {i + 1} of {n}
        </Text>
        <View style={styles.badgeRow}>
          <LetterBadge letter={card.letter} small={narrow} />
        </View>
        <Text style={styles.retryTitle}>Not yet.</Text>
        {peeked ? peekBlock : null}
        <View style={styles.actionRow}>
          <Button
            grow
            label="One more try"
            accessibilityLabel={`Try signing ${card.letter} again`}
            onPress={handleTryAgain}
          />
          {peekButton}
        </View>
      </View>
    ) : doneInfo !== null ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text
          style={[styles.title, narrow && styles.titleNarrow]}
          role="heading"
          aria-level={2}
          accessibilityLiveRegion="polite"
        >
          {doneInfo.title}
        </Text>
        {doneInfo.showAnswer ? peekBlock : null}
        <Button
          label={isLast ? 'Finish' : 'Next →'}
          accessibilityLabel={isLast ? 'Finish the round' : 'Next card'}
          onPress={advance}
        />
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
          <HoldMeter
            percent={pct}
            barColor={barColor}
            status={status}
            secondsLeft={clockRunning ? secondsLeft : null}
          />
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
      <HintsCard hints={visibleHints} />
    ) : null;

  return (
    <View style={styles.screen}>
      <PlayLayout
        lead={
          <>
            {queue.mode === 'free' ? (
              <Text style={styles.freeNote}>
                Free round: nothing is due, so this doesn&apos;t change your schedule.
              </Text>
            ) : null}
            {cardContent}
          </>
        }
        camera={cameraCard}
        extra={
          <>
            {debugOverlay}
            {hintsCard}
          </>
        }
      />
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
        <PageScroll contentContainerStyle={styles.content}>
          <View style={[styles.card, narrow && styles.cardNarrow]}>
            <Text style={[styles.title, narrow && styles.titleNarrow]} role="heading" aria-level={1}>
              Nothing to review yet
            </Text>
            <Text style={styles.emptyText}>
              Sign a letter exactly 3 times in Hold It! and it shows up here.
            </Text>
            <Button
              label="Practice A"
              accessibilityLabel="Practice A in Hold It"
              onPress={() => router.push('/practice/A')}
            />
          </View>
        </PageScroll>
      </View>
    );
  }

  if (finished) {
    const summary = reviewSummary(progress, todayLocal());
    return (
      <View style={styles.screen}>
        <PageScroll contentContainerStyle={styles.content}>
          <View style={[styles.card, narrow && styles.cardNarrow]}>
            <Text style={[styles.title, narrow && styles.titleNarrow]} role="heading" aria-level={1}>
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
            {/* One main action: another round while signs are ready, otherwise the stories. */}
            {summary.dueCount > 0 ? (
              <Button
                label="More ready. Another round?"
                accessibilityLabel="Start another review round"
                onPress={handleAnotherRound}
              />
            ) : (
              <Text style={styles.caughtUpText}>{caughtUpText(summary.nextInDays)}</Text>
            )}
            <Button
              variant={summary.dueCount > 0 ? 'secondary' : 'primary'}
              label="Sign Stories"
              accessibilityLabel="Play Sign Stories"
              onPress={() => router.push('/story')}
            />
            <Button
              variant="secondary"
              label="Home"
              accessibilityLabel="Go to Home"
              onPress={() => router.replace('/')}
            />
          </View>
        </PageScroll>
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
  screen: { flex: 1, backgroundColor: colors.bg },
  content: {
    padding: layout.pagePad,
    paddingBottom: space.xxxl,
    gap: space.lg,
  },
  card: {
    ...cardStyle,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: space.xl,
    gap: space.md,
  },
  cardNarrow: { padding: space.lg, gap: space.sm },
  progressText: { ...eyebrowStyle, textAlign: 'center' },
  badgeRow: { flexDirection: 'row', justifyContent: 'center' },
  memoryText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  peekInfo: { alignItems: 'center', gap: space.sm },
  tipText: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.medium,
    color: colors.ink,
    lineHeight: lineHeight.lg,
    textAlign: 'center',
  },
  tipTextNarrow: { fontSize: fontSize.md, lineHeight: lineHeight.md },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  skipButton: {
    minHeight: layout.button,
    minWidth: layout.hit,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: { ...linkStyle, fontSize: fontSize.md, color: colors.inkSoft },
  retryTitle: {
    fontSize: fontSize.h2,
    fontWeight: fontWeight.black,
    color: colors.ink,
    textAlign: 'center',
  },
  title: {
    fontSize: fontSize.h1,
    fontWeight: fontWeight.black,
    color: colors.ink,
    textAlign: 'center',
  },
  titleNarrow: { fontSize: fontSize.h2 },
  cameraCard: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.night,
    alignItems: 'center',
    ...shadow.card,
  },
  freeNote: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    backgroundColor: colors.yellowTint,
    borderRadius: radius.lg,
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    textAlign: 'center',
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'center',
  },
  tile: {
    width: 88,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
    paddingVertical: space.sm,
    alignItems: 'center',
    gap: space.xxs,
    borderWidth: 2,
    borderColor: colors.yellowSoft,
  },
  tileLetter: { fontSize: fontSize.h1, fontWeight: fontWeight.black, color: colors.ink },
  tileMark: { fontSize: fontSize.xl },
  tileLabel: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.bold,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  caughtUpText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textAlign: 'center',
    lineHeight: lineHeight.md,
  },
});
