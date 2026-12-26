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
import { copy } from '../src/copy/en';
import XpToast from '../src/progress/XpToast';
import { SIGN_IMAGES, fitSign } from '../src/lib/signImages';
import { Button } from '../src/ui/Button';
import { generalTip } from '../src/hand/generalTip';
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

const MARK_LABEL: Record<CardMark, string> = copy.review.marks;

type DoneInfo = {
  title: string;
  /** Show the handshape picture and the lesson tip (a miss). */
  showAnswer: boolean;
};

function caughtUpText(nextInDays: number | null): string {
  if (nextInDays === null) return copy.review.caughtUpNone;
  if (nextInDays === 1) return copy.review.caughtUpTomorrow;
  return copy.review.caughtUpDays(nextInDays);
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
        title: peeked ? copy.review.donePeeked(card.letter) : copy.review.doneClean(card.letter),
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
        ? copy.review.missedGraded(card.letter)
        : copy.review.missedFree(card.letter),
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
  const visibleHints = showAllHints ? hints : [];
  const firstHint = hints[0];
  const holdCueText = holdCue(holdProgress, input.currentGrade?.tier);

  // Coaching never gives the answer away on attempt 1 without a peek.
  let status: string;
  if (motion !== null) {
    status = motionCue(motion, showAllHints);
  } else if (closeNote) {
    status = copy.review.closeHoldAgain;
  } else if (holdCueText !== null) {
    status = holdCueText;
  } else if (!showAllHints) {
    status = score > 0 ? copy.review.adjustHand : copy.review.showHand;
  } else if (holdProgress >= 1) {
    status = copy.review.gotIt;
  } else if (matched || holdProgress > 0) {
    status = copy.review.holdThere;
  } else if (score > 0) {
    status = firstHint !== undefined ? copy.review.almostWithHint(firstHint) : copy.review.almost;
  } else {
    status = copy.review.showHand;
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
        accessibilityLabel={copy.review.handshapeA11y(card.letter)}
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
      label={copy.review.peekLabel}
      accessibilityLabel={
        peeked ? copy.review.peekShownA11y(card.letter) : copy.review.peekA11y(card.letter)
      }
      disabled={peeked}
      onPress={handlePeek}
    />
  );

  const cardContent =
    phase === 'signing' ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text style={styles.progressText}>{copy.review.signProgress(i + 1, n)}</Text>
        <View style={styles.badgeRow}>
          <LetterBadge letter={card.letter} small={narrow} />
        </View>
        <Text style={[styles.memoryText, narrow && styles.tipTextNarrow]}>
          {copy.review.signFromMemory}
        </Text>
        {peeked ? peekBlock : null}
        <View style={styles.actionRow}>
          {peekButton}
          <Tappable
            accessibilityRole="button"
            accessibilityLabel={copy.review.skipA11y(card.letter)}
            onPress={handleSkip}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>{copy.review.skipLabel}</Text>
          </Tappable>
        </View>
      </View>
    ) : phase === 'retry' ? (
      <View style={[styles.card, narrow && styles.cardNarrow]}>
        <Text style={styles.progressText}>{copy.review.signProgress(i + 1, n)}</Text>
        <View style={styles.badgeRow}>
          <LetterBadge letter={card.letter} small={narrow} />
        </View>
        <Text style={styles.retryTitle}>{copy.review.retryTitle}</Text>
        {peeked ? peekBlock : null}
        <View style={styles.actionRow}>
          <Button
            grow
            label={copy.review.oneMoreTry}
            accessibilityLabel={copy.review.tryAgainA11y(card.letter)}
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
          label={isLast ? copy.review.finish : copy.review.next}
          accessibilityLabel={isLast ? copy.review.finishA11y : copy.review.nextCardA11y}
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

  // General tips do not give the answer away, so they are fine on the first try.
  const tip = generalTip(card.letter, i);
  const hintsCard =
    phase === 'signing' && !matched && motion === null && visibleHints.length > 0 ? (
      <HintsCard hints={visibleHints} />
    ) : phase === 'signing' && !matched && motion === null && tip !== null ? (
      <HintsCard title={copy.generalTips.title} hints={[tip]} />
    ) : null;

  return (
    <View style={styles.screen}>
      <PlayLayout
        lead={
          <>
            {queue.mode === 'free' ? (
              <Text style={styles.freeNote}>{copy.review.freeRoundNote}</Text>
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
              {copy.review.emptyTitle}
            </Text>
            <Text style={styles.emptyText}>{copy.review.emptyText}</Text>
            <Button
              label={copy.review.practiceA}
              accessibilityLabel={copy.review.practiceAA11y}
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
              {copy.review.roundDone}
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
                label={copy.review.playAnotherRound}
                accessibilityLabel={copy.review.anotherRoundA11y}
                onPress={handleAnotherRound}
              />
            ) : (
              <Text style={styles.caughtUpText}>{caughtUpText(summary.nextInDays)}</Text>
            )}
            <Button
              variant={summary.dueCount > 0 ? 'secondary' : 'primary'}
              label={copy.review.signStories}
              accessibilityLabel={copy.review.playSignStoriesA11y}
              onPress={() => router.push('/story')}
            />
            <Button
              variant="secondary"
              label={copy.review.home}
              accessibilityLabel={copy.review.goHomeA11y}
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
