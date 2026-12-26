import { useEffect, useRef, type JSX } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { SignLetter } from '@sign-language-games/shared';
import { prefersReducedMotion } from './LetterBurst';
import { SignImage } from '../lib/SignImage';
import { colors, fontSize, fontWeight, radius, space } from '../ui/theme';

export type SpellWordProps = {
  word: string;
  typed: string;
  /** Tier of each typed letter, same length as typed. */
  tiers: readonly ('exact' | 'close')[];
  /** False when this word is no longer a candidate (typed is not a prefix of it). */
  active: boolean;
  accent: string;
  /** Optional picture hint for this word's NEXT letter (when the player has not learned it from memory yet). */
  nextHint?: { letter: SignLetter; width: number; height: number } | null;
  compact?: boolean;
};

const COLOR_DONE_EXACT = colors.teal;
const COLOR_DONE_CLOSE = colors.yellow;
const COLOR_IDLE_BG = colors.bg;
const COLOR_IDLE_BORDER = colors.line;
const COLOR_IDLE_TEXT = colors.inkSoft;
const COLOR_NEXT_BG = colors.card;
/** Ink on both done colours: white on teal is too faint to read. */
const COLOR_TEXT_DONE = colors.ink;

export function SpellWord({
  word,
  typed,
  tiers,
  active,
  accent,
  nextHint = null,
  compact = false,
}: SpellWordProps): JSX.Element {
  const letters = word.split('');
  const rowLabel = `Spell ${word}${
    active && typed ? `, ${typed.length} of ${word.length} letters done` : ''
  }`;

  return (
    <View style={[styles.row, !active && styles.rowInactive]} accessibilityLabel={rowLabel}>
      {letters.map((letter, i) => {
        const isDone = active && i < typed.length;
        const isNext = active && i === typed.length;

        return (
          <LetterTile
            key={`${letter}-${i}`}
            letter={letter}
            isDone={isDone}
            isNext={isNext}
            tier={isDone ? tiers[i] : undefined}
            accent={accent}
            compact={compact}
          />
        );
      })}
      {active && nextHint ? (
        <View style={[styles.hintColumn, compact && styles.hintCompact]}>
          <SignImage letter={nextHint.letter} width={nextHint.width} height={nextHint.height} />
          <Text style={styles.hintCaption}>{`next: ${nextHint.letter}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

/**
 * One letter tile of the word. When its isDone flips from false to true (the
 * letter was just accepted, not a first mount) it does a quick pop.
 */
function LetterTile({
  letter,
  isDone,
  isNext,
  tier,
  accent,
  compact,
}: {
  letter: string;
  isDone: boolean;
  isNext: boolean;
  tier: 'exact' | 'close' | undefined;
  accent: string;
  compact: boolean;
}): JSX.Element {
  const pop = useRef(new Animated.Value(1)).current;
  const wasDone = useRef(isDone);

  useEffect(() => {
    const justDone = !wasDone.current && isDone;
    wasDone.current = isDone;
    if (!justDone || prefersReducedMotion()) return;
    Animated.sequence([
      Animated.timing(pop, { toValue: 1.35, duration: 120, useNativeDriver: false }),
      Animated.timing(pop, { toValue: 1, duration: 180, useNativeDriver: false }),
    ]).start();
  }, [isDone, pop]);

  let backgroundColor: string = COLOR_IDLE_BG;
  let borderColor: string = COLOR_IDLE_BORDER;
  let borderWidth = 2;
  let textColor: string = COLOR_IDLE_TEXT;

  if (isDone) {
    const exact = tier === 'exact';
    backgroundColor = exact ? COLOR_DONE_EXACT : COLOR_DONE_CLOSE;
    borderColor = exact ? COLOR_DONE_EXACT : COLOR_DONE_CLOSE;
    textColor = COLOR_TEXT_DONE;
  } else if (isNext) {
    backgroundColor = COLOR_NEXT_BG;
    borderColor = accent;
    borderWidth = 3;
    // The accent stays on the border; ink keeps the letter readable on every accent.
    textColor = colors.ink;
  }

  return (
    <Animated.View
      style={[
        styles.tile,
        compact && styles.tileCompact,
        { backgroundColor, borderColor, borderWidth, transform: [{ scale: pop }] },
      ]}
    >
      <Text style={[styles.tileText, compact && styles.tileTextCompact, { color: textColor }]}>
        {letter}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.xs + space.xxs,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  rowInactive: {
    opacity: 0.35,
  },
  tile: {
    width: 34,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileCompact: {
    width: 28,
    height: 34,
  },
  tileText: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.black,
  },
  tileTextCompact: {
    fontSize: 17,
  },
  hintColumn: {
    alignItems: 'center',
    marginLeft: 4,
  },
  hintCompact: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 0,
  },
  hintCaption: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.bold,
    color: COLOR_IDLE_TEXT,
    marginTop: 2,
  },
});

export default SpellWord;
