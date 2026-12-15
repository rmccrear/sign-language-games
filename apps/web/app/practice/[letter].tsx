import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getLesson, LESSONS, type SignLetter } from '@sign-language-games/shared';
import { DebugOverlay } from '../../src/hand/DebugOverlay';
import { HandCamera } from '../../src/hand/HandCamera';
import { useSignInput } from '../../src/hand/useSignInput';
import { useProgress } from '../../src/progress/ProgressProvider';
import XpToast from '../../src/progress/XpToast';
import { SIGN_ASPECT, SIGN_IMAGES } from '../../src/lib/signImages';

const TARGET_IMAGE_HEIGHT = 110;

export default function HoldItPractice() {
  const { letter, debug } = useLocalSearchParams<{ letter?: string; debug?: string }>();
  const showDebug = debug === '1';
  const upper = (letter ?? 'A').toUpperCase();
  const lesson = getLesson(upper) ?? getLesson('A') ?? LESSONS[0]!;

  const { dispatch } = useProgress();

  const [xp, setXp] = useState(0);
  const [toastKey, setToastKey] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastHoldMs, setLastHoldMs] = useState(0);
  const [lastTotalMs, setLastTotalMs] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestTotalMs, setBestTotalMs] = useState<number | null>(null);

  const handleConfirm = useCallback(
    (confirmed: SignLetter, holdMs: number, totalMs?: number) => {
      const total = totalMs ?? holdMs;
      const { xpGained } = dispatch({
        type: 'sign-confirmed',
        letter: confirmed,
        ms: total,
        source: 'practice',
      });
      setXp(xpGained);
      setToastKey((k) => k + 1);
      setLastHoldMs(holdMs);
      setLastTotalMs(total);
      setShowSuccess(true);
      setStreak((s) => s + 1);
      setBestTotalMs((b) => (b === null || total < b ? total : b));
    },
    [dispatch],
  );

  const input = useSignInput({
    mode: 'target',
    target: lesson.letter,
    candidates: [lesson.letter],
    onConfirm: handleConfirm,
  });

  const resetRef = useRef(input.reset);
  resetRef.current = input.reset;

  // The initial mount has no held hand to drop, so it must not gate input.
  const didInitialResetRef = useRef(false);

  useEffect(() => {
    setShowSuccess(false);
    setXp(0);
    setLastHoldMs(0);
    setLastTotalMs(0);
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
    setXp(0);
    setLastHoldMs(0);
    setLastTotalMs(0);
    // The confirming hand is still up: require a release before retrying.
    resetRef.current({ requireRelease: true });
  }, []);

  const handleNext = useCallback(() => {
    const index = LESSONS.findIndex((l) => l.letter === lesson.letter);
    const nextLesson = LESSONS[(index + 1) % LESSONS.length];
    setShowSuccess(false);
    router.replace(`/practice/${nextLesson ? nextLesson.letter : lesson.letter}`);
  }, [lesson.letter]);

  const matched = Boolean(input.current.letter);
  const score = input.current.score;
  const hints = input.current.hints ?? [];
  const progress = Math.max(0, Math.min(1, input.hold.progress));
  const pct = Math.round(progress * 100);

  const highlight = matched ? 'good' : score > 0 ? 'bad' : 'none';
  const barColor = matched ? '#2EC4B6' : score > 0 ? '#FF6B6B' : '#FFD166';

  let status = 'Show your hand';
  if (matched || progress > 0) {
    status = 'Hold it…';
  } else if (score > 0) {
    status = hints.length > 0 ? `Almost! ${hints[0]}` : 'Almost!';
  }

  const targetImageHeight = TARGET_IMAGE_HEIGHT;
  const targetImageWidth = targetImageHeight * SIGN_ASPECT[lesson.letter];

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.targetCard}>
          <View style={styles.letterBadge}>
            <Text style={styles.letterText}>{lesson.letter}</Text>
          </View>
          <View style={styles.targetInfo}>
            <Image
              source={SIGN_IMAGES[lesson.letter]}
              style={{ height: targetImageHeight, width: targetImageWidth }}
              resizeMode="contain"
              accessibilityLabel={`${lesson.letter} handshape ${lesson.emoji}`}
            />
            <Text style={styles.tipText}>{lesson.tip}</Text>
          </View>
        </View>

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

        <View style={styles.cameraCard}>
          <HandCamera onHand={input.onHand} highlight={highlight} debug={showDebug}>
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
            </View>
          </HandCamera>
        </View>

        {showDebug ? (
          <DebugOverlay
            scores={input.scores}
            hold={input.hold}
            waitingForRelease={input.waitingForRelease}
          />
        ) : null}

        {!matched && hints.length > 0 ? (
          <View style={styles.hintsCard}>
            <Text style={styles.hintsTitle}>Hints</Text>
            {hints.map((hint, i) => (
              <Text key={`${i}-${hint}`} style={styles.hintItem}>
                • {hint}
              </Text>
            ))}
          </View>
        ) : null}

        <Text style={styles.keyboardHint}>
          No camera? Hold the A/B/C/D key to simulate a sign.
        </Text>
      </ScrollView>

      {showSuccess ? (
        <View style={styles.successBackdrop}>
          <View style={styles.successCard}>
            <Text style={styles.successTitle}>
              ✅ Nice {lesson.letter}! held {(lastHoldMs / 1000).toFixed(1)}s
            </Text>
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
            <Pressable
              style={[styles.button, { backgroundColor: '#FFD166' }]}
              onPress={() => router.push('/story')}
            >
              <Text style={[styles.buttonText, { color: '#2B2D42' }]}>Try Sign Quest</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {xp > 0 ? <XpToast key={toastKey} amount={xp} visible={xp > 0} /> : null}
    </View>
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
  letterBadge: {
    width: 96,
    height: 96,
    borderRadius: 20,
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontSize: 56,
    fontWeight: '900',
    color: '#FFFFFF',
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
    minHeight: 320,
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
  successTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#2B2D42',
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
