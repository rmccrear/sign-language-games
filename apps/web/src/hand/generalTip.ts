import { isMotionLetter, palmFacesCamera, type SignLetter } from '@sign-language-games/shared';

import { copy } from '../copy/en';

/**
 * One general tip for a still letter; `turn` picks which, so it changes from
 * try to try. Null for J and Z, where "hold still" would be wrong. Letters
 * signed palm-out start with the palm, the most common thing to get wrong.
 */
export function generalTip(letter: SignLetter, turn: number): string | null {
  if (isMotionLetter(letter)) return null;
  const sideways = letter === 'G' || letter === 'H' || letter === 'P' || letter === 'Q';
  const any = sideways ? copy.generalTips.any.slice(1) : copy.generalTips.any;
  const tips = palmFacesCamera(letter) ? [copy.generalTips.palm, ...any] : any;
  return tips[turn % tips.length] ?? null;
}
