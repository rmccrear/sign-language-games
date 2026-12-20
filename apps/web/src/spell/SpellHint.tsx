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
/** Smaller tiles in the phone camera bar, so four letters fit on one row. */
const BARE_TILE_PICTURE_MAX = 36;
/** A hint for more letters than this shows the letters without their tips. */
const MAX_TIPS = 2;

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
   * Letters whose picture is held back (the first step of the hint, for
   * letters signed from memory): they show as words only. The 'card'
   * variant then offers a Peek button; the 'bar' variant leaves it to the page.
   */
  hidden?: readonly SignLetter[];
  onPeek?: () => void;
  /** Card variant: shows a ✕ that closes the open hint. */
  onClose?: () => void;
};

export function SpellHint({
  letters,
  open,
  onOpen,
  variant = 'card',
  hidden = [],
  onPeek,
  onClose,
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

  const closeButton =
    !bare && onClose ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close the hint"
        onPress={onClose}
        style={styles.closeButton}
      >
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
    ) : null;
  const heldBack = letters.filter((l) => hidden.includes(l));
  const peekButton =
    heldBack.length > 0 && !bare && onPeek ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Show the ${heldBack.join(', ')} handshape ${heldBack.length === 1 ? 'picture' : 'pictures'}`}
        onPress={onPeek}
        style={({ pressed }) => [styles.peekButton, pressed && styles.buttonPressed]}
      >
        <Text style={styles.peekButtonText}>{heldBack.length === 1 ? '👀 Peek at the picture' : '👀 Peek at the pictures'}</Text>
      </Pressable>
    ) : null;

  if (single && first !== undefined) {
    const showPicture = !hidden.includes(first);
    const lesson = LESSONS.find((l) => l.letter === first);
    const max = bare ? BARE_PICTURE_MAX : PICTURE_MAX;
    const size = fitSign(first, max, max);
    return (
      <View style={bare ? styles.bare : [styles.card, closeButton && styles.cardWithClose]}>
        {closeButton}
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
        {peekButton}
      </View>
    );
  }

  const shown = letters.filter((l) => !hidden.includes(l));
  return (
    <View style={bare ? styles.bare : [styles.card, closeButton && styles.cardWithClose]}>
      {closeButton}
      {heldBack.length > 0 ? (
        <View style={styles.textColumn}>
          <Text style={styles.letterTitle}>
            {`${shown.length > 0 ? 'Or sign' : 'Sign'} ${heldBack.join(' or ')}`}
          </Text>
          {/* Tips for up to two letters; more would run the box off a laptop screen. */}
          {bare || heldBack.length > MAX_TIPS
            ? null
            : heldBack.map((letter) => {
                const tip = LESSONS.find((l) => l.letter === letter)?.tip;
                return tip ? <Text key={letter} style={styles.tip}>{`${letter}: ${tip}`}</Text> : null;
              })}
        </View>
      ) : null}
      {shown.length > 0 ? (
      <View style={styles.tiles}>
        {shown.map((letter) => {
          const tileMax = bare ? BARE_TILE_PICTURE_MAX : TILE_PICTURE_MAX;
          const size = fitSign(letter, tileMax, tileMax);
          return (
            <View key={letter} style={[styles.tile, bare && styles.tileBare]}>
              <View style={[styles.tilePictureBox, bare && styles.tilePictureBoxBare]}>
                <SignImage letter={letter} width={size.width} height={size.height} />
              </View>
              <Text style={styles.tileLetter}>{letter}</Text>
            </View>
          );
        })}
      </View>
      ) : null}
      {peekButton}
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
  cardWithClose: {
    paddingRight: 48,
  },
  closeButton: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  closeText: {
    fontSize: 18,
    fontWeight: '900',
    color: INK,
  },
  tileBare: {
    width: BARE_TILE_PICTURE_MAX + 6,
  },
  tilePictureBoxBare: {
    width: BARE_TILE_PICTURE_MAX + 6,
    height: BARE_TILE_PICTURE_MAX + 2,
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
