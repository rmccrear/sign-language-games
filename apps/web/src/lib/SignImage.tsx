import type { JSX } from 'react';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { SignLetter } from '@sign-language-games/shared';
import { SIGN_IMAGES } from './signImages';

export type SignImageProps = {
  letter: SignLetter;
  width: number;
  height: number;
};

const FALLBACK_BG = '#F6F1E7';
const FALLBACK_BORDER = '#E7DCC6';
const FALLBACK_TEXT = '#8A7F70';

export function SignImage({ letter, width, height }: SignImageProps): JSX.Element {
  const [loadedLetter, setLoadedLetter] = useState<SignLetter | null>(null);
  const loaded = loadedLetter === letter;
  const fontSize = Math.max(14, Math.round(Math.min(width, height) * 0.6));

  return (
    <View style={{ width, height }}>
      {!loaded ? (
        <View style={styles.fallback}>
          <Text
            aria-hidden={true}
            style={[styles.fallbackText, { fontSize, lineHeight: fontSize * 1.1 }]}
          >
            {letter}
          </Text>
        </View>
      ) : null}
      <Image
        key={letter}
        source={SIGN_IMAGES[letter]}
        style={{ position: 'absolute', width, height, opacity: loaded ? 1 : 0 }}
        resizeMode="contain"
        accessibilityLabel={`ASL letter ${letter} handshape`}
        onLoad={() => setLoadedLetter(letter)}
        onError={() => setLoadedLetter(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: FALLBACK_BG,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: FALLBACK_BORDER,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    fontWeight: '900',
    color: FALLBACK_TEXT,
    textAlign: 'center',
  },
});

export default SignImage;
