import type { ImageSourcePropType } from 'react-native';
import type { SignLetter } from '@sign-language-games/shared';

/**
 * Hand-drawn fingerspelling images (line art, transparent background).
 * Cropped from the author's ASL chart: boxes proposed by Fireworks vision
 * (3 runs, unioned) then tightened to the hand drawing by pixel analysis.
 * Natural sizes (px): A 117x150, B 92x194, C 161x167, D 97x205.
 */
export const SIGN_IMAGES: Record<SignLetter, ImageSourcePropType> = {
  A: require('../../assets/signs/A.png'),
  B: require('../../assets/signs/B.png'),
  C: require('../../assets/signs/C.png'),
  D: require('../../assets/signs/D.png'),
};

/** width / height of each image, for sizing without layout jumps. */
export const SIGN_ASPECT: Record<SignLetter, number> = {
  A: 117 / 150,
  B: 92 / 194,
  C: 161 / 167,
  D: 97 / 205,
};
