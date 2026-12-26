import type { JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LESSONS, type SignLetter } from '@sign-language-games/shared';
import { SignImage } from '../lib/SignImage';
import { fitSign } from '../lib/signImages';
import { Button } from '../ui/Button';
import { Tappable } from '../ui/Tappable';
import { colors, fontSize, fontWeight, layout, lineHeight, radius, space } from '../ui/theme';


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
        <Button variant="accent" size="md" label="💡 Hint" onPress={onOpen} />
      </View>
    );
  }

  const closeButton =
    !bare && onClose ? (
      <Tappable
        accessibilityRole="button"
        accessibilityLabel="Close the hint"
        onPress={onClose}
        style={styles.closeButton}
      >
        <Text style={styles.closeText}>✕</Text>
      </Tappable>
    ) : null;
  const heldBack = letters.filter((l) => hidden.includes(l));
  const peekButton =
    heldBack.length > 0 && !bare && onPeek ? (
      <Button
        variant="secondary"
        size="md"
        accessibilityLabel={`Show the ${heldBack.join(', ')} handshape ${heldBack.length === 1 ? 'picture' : 'pictures'}`}
        onPress={onPeek}
        label={heldBack.length === 1 ? '👀 Peek at the picture' : '👀 Peek at the pictures'}
      />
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
    backgroundColor: colors.yellowTint,
    borderColor: colors.yellow,
    borderWidth: 2,
    borderRadius: radius.xl,
    padding: space.md,
    gap: space.sm,
  },
  cardWithClose: { paddingRight: 48 },
  closeButton: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: layout.hit,
    height: layout.hit,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    zIndex: 1,
  },
  closeText: { fontSize: fontSize.lg, fontWeight: fontWeight.black, color: colors.ink },
  tileBare: { width: BARE_TILE_PICTURE_MAX + 6 },
  tilePictureBoxBare: {
    width: BARE_TILE_PICTURE_MAX + 6,
    height: BARE_TILE_PICTURE_MAX + 2,
  },
  bare: { gap: space.sm },
  closedCard: { alignItems: 'center' },
  hintText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pictureBox: {
    width: PICTURE_BOX_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pictureBoxBare: { width: BARE_PICTURE_MAX + 4 },
  tipBare: { lineHeight: lineHeight.xs },
  textColumn: { flex: 1, gap: space.xxs },
  letterTitle: { fontSize: fontSize.md, fontWeight: fontWeight.black, color: colors.ink },
  tip: {
    fontSize: fontSize.tight,
    fontWeight: fontWeight.medium,
    color: colors.ink,
    lineHeight: 18,
  },
  mistake: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    lineHeight: 16,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.sm,
  },
  tile: { alignItems: 'center', gap: space.xxs },
  tilePictureBox: {
    width: TILE_PICTURE_BOX_WIDTH,
    height: TILE_PICTURE_BOX_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLetter: { fontSize: TILE_LETTER_FONT_SIZE, fontWeight: fontWeight.black, color: colors.ink },
});

export default SpellHint;
