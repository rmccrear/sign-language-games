import { useEffect, useRef, type JSX } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { SignLetter } from '@sign-language-games/shared';
import { prefersReducedMotion } from './LetterBurst';
import { SignImage } from '../lib/SignImage';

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

const COLOR_DONE_EXACT = '#2EC4B6';
const COLOR_DONE_CLOSE = '#FFD166';
const COLOR_IDLE_BG = '#F6F1E7';
const COLOR_IDLE_BORDER = '#E7DCC6';
const COLOR_IDLE_TEXT = '#8A7F70';
const COLOR_NEXT_BG = '#FFFFFF';
const COLOR_TEXT_LIGHT = '#FFFFFF';
const COLOR_TEXT_DARK = '#2B2D42';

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

  let backgroundColor = COLOR_IDLE_BG;
  let borderColor = COLOR_IDLE_BORDER;
  let borderWidth = 2;
  let textColor = COLOR_IDLE_TEXT;

  if (isDone) {
    const exact = tier === 'exact';
    backgroundColor = exact ? COLOR_DONE_EXACT : COLOR_DONE_CLOSE;
    borderColor = exact ? COLOR_DONE_EXACT : COLOR_DONE_CLOSE;
    textColor = exact ? COLOR_TEXT_LIGHT : COLOR_TEXT_DARK;
  } else if (isNext) {
    backgroundColor = COLOR_NEXT_BG;
    borderColor = accent;
    borderWidth = 3;
    textColor = accent;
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
    gap: 6,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  rowInactive: {
    opacity: 0.35,
  },
  tile: {
    width: 34,
    height: 40,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileCompact: {
    width: 28,
    height: 34,
  },
  tileText: {
    fontSize: 20,
    fontWeight: '900',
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
    fontSize: 10,
    fontWeight: '800',
    color: COLOR_IDLE_TEXT,
    marginTop: 2,
  },
});

export default SpellWord;
