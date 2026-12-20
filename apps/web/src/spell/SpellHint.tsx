import type { JSX } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LESSONS, type SignLetter } from '@sign-language-games/shared';
import { SignImage } from '../lib/SignImage';
import { fitSign } from '../lib/signImages';

const INK = '#2B2D42';
const MUTED = '#8A7F70';
const CARD_BG = '#FFF3D0';
const CARD_BORDER = '#FFD166';
const BUTTON_BG = '#3A86FF';

const PICTURE_BOX_WIDTH = 76;
const PICTURE_MAX = 72;
/** Smaller picture for the hint in the phone camera bar. */
const BARE_PICTURE_MAX = 56;

const TILE_PICTURE_BOX_WIDTH = 52;
const TILE_PICTURE_BOX_HEIGHT = 46;
const TILE_PICTURE_MAX = 44;
const TILE_LETTER_FONT_SIZE = 14;

export type SpellHintProps = {
  letters: readonly SignLetter[];
  open: boolean;
  onOpen: () => void;
  /**
   * 'card' (default) is a framed card. 'bar' fits the phone camera bar: no
   * frame, a smaller picture and no "Avoid" line, so it never grows the bar.
   */
  variant?: 'card' | 'bar';
  /**
   * False shows only the words for a single letter (the first step of the
   * hint); the picture comes after. The 'card' variant then offers a Peek
   * button; the 'bar' variant leaves that button to the page.
   */
  showPicture?: boolean;
  onPeek?: () => void;
};

export function SpellHint({
  letters,
  open,
  onOpen,
  variant = 'card',
  showPicture = true,
  onPeek,
}: SpellHintProps): JSX.Element | null {
  if (letters.length === 0) return null;
  const bare = variant === 'bar';

  const single = letters.length === 1;
  const first = letters[0];

  if (!open) {
    const troubleText =
      single && first !== undefined ? `Having trouble with ${first}?` : 'Having trouble?';
    return (
      <View style={[styles.card, styles.closedCard]}>
        <Text style={styles.hintText}>{troubleText}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={onOpen}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>💡 Hint</Text>
        </Pressable>
      </View>
    );
  }

  if (single && first !== undefined) {
    const lesson = LESSONS.find((l) => l.letter === first);
    const max = bare ? BARE_PICTURE_MAX : PICTURE_MAX;
    const size = fitSign(first, max, max);
    return (
      <View style={bare ? styles.bare : styles.card}>
        <View style={styles.row}>
          {showPicture ? (
            <View style={[styles.pictureBox, bare && styles.pictureBoxBare]}>
              <SignImage letter={first} width={size.width} height={size.height} />
            </View>
          ) : null}
          <View style={styles.textColumn}>
            <Text style={styles.letterTitle}>{`Sign ${first}`}</Text>
            {lesson?.tip ? <Text style={[styles.tip, bare && styles.tipBare]}>{lesson.tip}</Text> : null}
            {lesson?.mistake && !bare ? (
              <Text style={styles.mistake}>{`Avoid: ${lesson.mistake}`}</Text>
            ) : null}
          </View>
        </View>
        {!showPicture && !bare && onPeek ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Show the ${first} handshape picture`}
            onPress={onPeek}
            style={({ pressed }) => [styles.peekButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.peekButtonText}>👀 Peek at the picture</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={bare ? styles.bare : styles.card}>
      <View style={styles.tiles}>
        {letters.map((letter) => {
          const size = fitSign(letter, TILE_PICTURE_MAX, TILE_PICTURE_MAX);
          return (
            <View key={letter} style={styles.tile}>
              <View style={styles.tilePictureBox}>
                <SignImage letter={letter} width={size.width} height={size.height} />
              </View>
              <Text style={styles.tileLetter}>{letter}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: CARD_BG,
    borderColor: CARD_BORDER,
    borderWidth: 2,
    borderRadius: 20,
    padding: 12,
    gap: 10,
  },
  bare: {
    gap: 10,
  },
  peekButton: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: CARD_BORDER,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  peekButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: INK,
  },
  closedCard: {
    alignItems: 'center',
  },
  hintText: {
    fontSize: 13,
    fontWeight: '700',
    color: MUTED,
    textAlign: 'center',
  },
  button: {
    backgroundColor: BUTTON_BG,
    borderRadius: 14,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pictureBox: {
    width: PICTURE_BOX_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pictureBoxBare: {
    width: BARE_PICTURE_MAX + 4,
  },
  tipBare: {
    lineHeight: 17,
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
  letterTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: INK,
  },
  tip: {
    fontSize: 13,
    fontWeight: '600',
    color: INK,
    lineHeight: 18,
  },
  mistake: {
    fontSize: 12,
    fontWeight: '700',
    color: MUTED,
    lineHeight: 16,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  tile: {
    alignItems: 'center',
    gap: 2,
  },
  tilePictureBox: {
    width: TILE_PICTURE_BOX_WIDTH,
    height: TILE_PICTURE_BOX_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLetter: {
    fontSize: TILE_LETTER_FONT_SIZE,
    fontWeight: '900',
    color: INK,
  },
});

export default SpellHint;
