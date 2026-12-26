import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { rankLetters, trueShape, type HandLandmarks } from '@sign-language-games/shared';
import { HandCamera } from '../src/hand/HandCamera';
import { colors } from '../src/ui/theme';

/**
 * Checks the camera and hand tracking on a real phone (docs/ios-app-plan.md,
 * phase 1). Not linked from the app: open signgames://camera-test.
 */
export default function CameraTest() {
  const [hand, setHand] = useState<HandLandmarks | null>(null);
  const [handedness, setHandedness] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const scores = hand ? rankLetters(trueShape(hand)).slice(0, 5) : [];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <HandCamera
        debug
        onHand={(next, side) => {
          setHand(next);
          setHandedness(side);
        }}
      />
      <Text style={styles.letter}>{scores[0] ? scores[0].letter : '–'}</Text>
      <Text style={styles.line}>{scores.map((s) => `${s.letter} ${s.score.toFixed(2)}`).join('   ') || 'No hand'}</Text>
      <Text style={styles.line}>{`Hand: ${handedness ?? '–'}   Time: ${seconds}s`}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12, alignItems: 'center' },
  letter: { fontSize: 96, fontWeight: '900', color: colors.ink },
  line: { fontSize: 16, color: colors.ink, fontVariant: ['tabular-nums'] },
});
