import type { ImageSourcePropType } from 'react-native';
import type { SignLetter } from '@sign-language-games/shared';

/**
 * Hand-drawn fingerspelling images (line art, transparent background).
 * Cropped from the author's ASL chart. A-D boxes came from Fireworks vision
 * (3 runs, unioned) + a pixel pass tightening them to the hand drawing.
 * O L I Y F G were cropped from the same chart with rough boxes + a
 * largest-connected-drawing pixel pass.
 * T S E (pack 3, the fist-family letters that rely on context grading) were
 * cropped the same way.
 * Packs 4-7 were cropped the same way (boxes in scripts/crop-signs.py).
 * Natural sizes (px): A 117x150, B 92x194, C 161x167, D 97x205,
 * O 120x160, L 150x187, I 104x152, Y 172x139, F 99x188, G 176x77,
 * T 92x126, S 102x132, E 93x149,
 * U 78x177, H 193x96, W 98x190, R 83x182, V 86x192, N 134x108, K 84x188, P 217x118, M 122x116, X 116x164, Q 147x131,
 * J 153x129, Z 128x191 (with their motion arrows).
 */
export const SIGN_IMAGES: Record<SignLetter, ImageSourcePropType> = {
  A: require('../../assets/signs/A.png'),
  B: require('../../assets/signs/B.png'),
  C: require('../../assets/signs/C.png'),
  D: require('../../assets/signs/D.png'),
  O: require('../../assets/signs/O.png'),
  L: require('../../assets/signs/L.png'),
  I: require('../../assets/signs/I.png'),
  Y: require('../../assets/signs/Y.png'),
  F: require('../../assets/signs/F.png'),
  G: require('../../assets/signs/G.png'),
  T: require('../../assets/signs/T.png'),
  S: require('../../assets/signs/S.png'),
  E: require('../../assets/signs/E.png'),
  U: require('../../assets/signs/U.png'),
  H: require('../../assets/signs/H.png'),
  W: require('../../assets/signs/W.png'),
  R: require('../../assets/signs/R.png'),
  V: require('../../assets/signs/V.png'),
  N: require('../../assets/signs/N.png'),
  K: require('../../assets/signs/K.png'),
  P: require('../../assets/signs/P.png'),
  M: require('../../assets/signs/M.png'),
  X: require('../../assets/signs/X.png'),
  Q: require('../../assets/signs/Q.png'),
  J: require('../../assets/signs/J.png'),
  Z: require('../../assets/signs/Z.png'),
};

/** width / height of each image, for sizing without layout jumps. */
export const SIGN_ASPECT: Record<SignLetter, number> = {
  A: 117 / 150,
  B: 92 / 194,
  C: 161 / 167,
  D: 97 / 205,
  O: 120 / 160,
  L: 150 / 187,
  I: 104 / 152,
  Y: 172 / 139,
  F: 99 / 188,
  G: 176 / 77,
  T: 92 / 126,
  S: 102 / 132,
  E: 93 / 149,
  U: 78 / 177,
  H: 193 / 96,
  W: 98 / 190,
  R: 83 / 182,
  V: 86 / 192,
  N: 134 / 108,
  K: 84 / 188,
  P: 217 / 118,
  M: 122 / 116,
  X: 116 / 164,
  Q: 147 / 131,
  J: 153 / 129,
  Z: 128 / 191,
};

/**
 * Largest size with the letter's aspect ratio that fits inside
 * maxWidth x maxHeight (so wide images like G never overflow).
 */
export function fitSign(
  letter: SignLetter,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const aspect = SIGN_ASPECT[letter];
  const width = Math.max(0, Math.min(maxWidth, maxHeight * aspect));
  return { width, height: width / aspect };
}
