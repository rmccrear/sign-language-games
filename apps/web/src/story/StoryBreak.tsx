import { useEffect, useRef, type JSX } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { colors, eyebrowStyle, fontSize, fontWeight, radius, space } from '../ui/theme';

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
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: space.xxl,
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
  },
  kicker: {
    ...eyebrowStyle,
    color: colors.yellow,
    fontWeight: fontWeight.black,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  tile: {
    backgroundColor: colors.teal,
    width: 42,
    height: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: { color: colors.ink, fontSize: fontSize.h1, fontWeight: fontWeight.black },
  choice: { color: colors.onDark, fontSize: fontSize.lg, fontWeight: fontWeight.medium, textAlign: 'center' },
  divider: { width: 60, height: 3, backgroundColor: colors.yellow, borderRadius: radius.pill },
  chapter: { color: colors.onDark, fontSize: fontSize.h1, fontWeight: fontWeight.black },
  newLetters: { color: colors.yellow, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  ready: { color: colors.onDarkSoft, fontSize: fontSize.md, fontWeight: fontWeight.medium },
});
