import { useEffect, useRef, type JSX } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

export type StoryBreakProps = {
  word: string;
  text: string;
  chapter: number;
  newLetters: readonly string[];
};

/** The pause between Spelling Story scenes: what was spelled and what comes next. */
export function StoryBreak({ word, text, chapter, newLetters }: StoryBreakProps): JSX.Element {
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [fade]);

  return (
    <Animated.View accessibilityLiveRegion="polite" style={[styles.card, { opacity: fade }]}>
      <Text style={styles.kicker}>You spelled</Text>
      <View style={styles.tiles}>
        {[...word].map((letter, index) => (
          <View key={`${letter}-${index}`} style={styles.tile}>
            <Text style={styles.tileText}>{letter}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.choice}>{text}</Text>
      <View style={styles.divider} />
      <Text style={styles.chapter}>{`Chapter ${chapter}`}</Text>
      {newLetters.length > 0 ? (
        <Text style={styles.newLetters}>{`✨ New letters: ${newLetters.join(' ')}`}</Text>
      ) : null}
      <Text style={styles.ready}>📖 Get ready to read…</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#2B2D42',
    borderRadius: 24,
    padding: 28,
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  kicker: {
    color: '#FFD166',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  tile: {
    backgroundColor: '#2EC4B6',
    width: 42,
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: { color: '#FFFFFF', fontSize: 26, fontWeight: '900' },
  choice: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  divider: { width: 60, height: 3, backgroundColor: '#FFD166', borderRadius: 999 },
  chapter: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  newLetters: { color: '#FFD166', fontSize: 16, fontWeight: '800' },
  ready: { color: '#D8D3E8', fontSize: 15, fontWeight: '700' },
});
