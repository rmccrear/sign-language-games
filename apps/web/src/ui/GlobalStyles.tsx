import { useEffect } from 'react';
import { Platform } from 'react-native';

import { colors } from './theme';

const STYLE_ID = 'slg-global-styles';

/**
 * Web only. One keyboard focus ring for every control in the app, and no
 * hover or press transitions for people who ask for reduced motion.
 * The ring is two-tone (ink with a white halo) so it shows on cream, white,
 * the yellow header and the dark camera frame alike.
 */
const CSS = `
a:focus-visible,
button:focus-visible,
input:focus-visible,
textarea:focus-visible,
[role]:focus-visible,
[tabindex]:focus-visible {
  outline: 3px solid ${colors.ink} !important;
  outline-offset: 2px !important;
  box-shadow: 0 0 0 5px ${colors.card} !important;
}
@media (prefers-reduced-motion: no-preference) {
  [role="button"], [role="link"], [role="tab"], [role="checkbox"] {
    transition: opacity 120ms ease, transform 120ms ease;
  }
}
`;

export function GlobalStyles() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = CSS;
    document.head.appendChild(el);
  }, []);
  return null;
}

export default GlobalStyles;
