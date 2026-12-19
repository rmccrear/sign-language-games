import type { JSX } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LESSONS, type SignLetter } from '@sign-language-games/shared';
import { SIGN_IMAGES, fitSign } from '../lib/signImages';

const INK = '#2B2D42';
const MUTED = '#8A7F70';
const CARD_BG = '#FFF3D0';
const CARD_BORDER = '#FFD166';
const BUTTON_BG = '#3A86FF';

const PICTURE_BOX_WIDTH = 76;
const PICTURE_MAX = 72;

export type SpellHintProps = {
  letters: readonly SignLetter[];
  open: boolean;
  onOpen: () => void;
};

export function SpellHint({ letters, open, onOpen }: SpellHintProps): JSX.Element | null {
  if (letters.length === 0) return null;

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
          <Text style={styles.buttonText}>💡 Show me how</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      {letters.map((letter) => {
        const lesson = LESSONS.find((l) => l.letter === letter);
        const size = fitSign(letter, PICTURE_MAX, PICTURE_MAX);
        return (
          <View key={letter} style={styles.row}>
            <View style={styles.pictureBox}>
              <Image
                source={SIGN_IMAGES[letter]}
                style={{ width: size.width, height: size.height }}
                resizeMode="contain"
                accessibilityLabel={`ASL letter ${letter} handshape`}
              />
            </View>
            <View style={styles.textColumn}>
              <Text style={styles.letterTitle}>{`Sign ${letter}`}</Text>
              {lesson?.tip ? <Text style={styles.tip}>{lesson.tip}</Text> : null}
              {single && lesson?.mistake ? (
                <Text style={styles.mistake}>{`Avoid: ${lesson.mistake}`}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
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
    paddingVertical: 9,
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
});

export default SpellHint;
