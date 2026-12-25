/**
 * Design tokens for the whole web app. Screens take every colour, type size,
 * space, radius and shadow from here, so the look changes in one place.
 *
 * The palette is the app's own warm yellow and cream family. Two rules keep it
 * readable:
 *  - the bright colours (teal, coral, yellow, blue) are fills. Text on a bright
 *    fill is `ink`, never white (white on teal is 2.2:1, ink on teal is 6.2:1);
 *  - coloured text on a light surface uses the `Deep` step of the colour.
 */

export const colors = {
  /* Surfaces */
  bg: '#FFF9EC',
  card: '#FFFFFF',
  header: '#FFE8A3',
  line: '#F0E6D2',
  /** A border that has to be seen on white or cream (form controls). */
  lineStrong: '#8F7F63',

  /* Text */
  ink: '#2B2D42',
  /** Secondary text: 5.7:1 on cream, 6:1 on white. */
  inkSoft: '#6F6150',
  onDark: '#FFFFFF',
  onDarkSoft: '#C9CEDB',

  /* Brand fills */
  teal: '#2EC4B6',
  coral: '#FF6B6B',
  yellow: '#FFD166',
  blue: '#3A86FF',

  /* Two more story colours, for card edges only */
  orange: '#FB8500',
  purple: '#9B5DE5',

  /** A coral that carries large white letters (letter badges): 3.6:1. */
  coralBold: '#EB5050',

  /* Text steps of the brand colours (4.5:1 or better on cream and white) */
  tealDeep: '#17746C',
  coralDeep: '#B83232',
  blueDeep: '#2563D9',

  /* Tints: quiet backgrounds for notes, banners and badges */
  yellowSoft: '#FFE8A3',
  yellowTint: '#FFF3D0',
  tealTint: '#DFF5F2',
  coralTint: '#FFE3E3',
  blueTint: '#E4EEFF',

  /* The camera frame and other dark panels */
  night: '#1F2235',
  nightDeep: '#0F172A',
  nightLine: '#94A3B8',
  /** Coral that stays readable on the dark camera frame. */
  coralOnDark: '#FF8A80',
  good: '#34D399',
  bad: '#FF7A6B',
  skeleton: '#7DD3FC',
  recording: '#FF3B30',

  /* Scrims and glass over the camera */
  scrim: 'rgba(43, 45, 66, 0.55)',
  glass: 'rgba(15, 23, 42, 0.7)',
  trackOnDark: 'rgba(255, 255, 255, 0.35)',

  disabled: '#D9D2C6',
} as const;

/** Spacing steps. Use these for padding, margin and gap. */
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Type scale. `micro` is only for upper-case tags and the debug panel. */
export const fontSize = {
  micro: 11,
  xs: 12,
  /** Only in the fixed-height parts of Sign Stories (camera bar, compact cards), where 14 would add a line. */
  tight: 13,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  h2: 22,
  h1: 26,
  display: 34,
  hero: 56,
  jumbo: 88,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '700',
  bold: '800',
  black: '900',
} as const;

export const lineHeight = {
  xs: 17,
  sm: 20,
  md: 23,
  lg: 26,
} as const;

/** Two shadows only: a resting card and something floating above the page. */
export const shadow = {
  card: {
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  raised: {
    shadowColor: colors.ink,
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
} as const;

export const layout = {
  /** Smallest size of anything you can tap. */
  hit: 44,
  /** Height of a main button. */
  button: 52,
  pagePad: 20,
  pagePadNarrow: 16,
  /** A single reading column (home, sign card, dialogs). */
  column: 480,
  /** Below this width a screen is treated as a phone. */
  phone: 480,
} as const;

/** The white card most content sits on. */
export const cardStyle = {
  backgroundColor: colors.card,
  borderRadius: radius.xl,
  ...shadow.card,
} as const;

/** Small upper-case label ("Streak", "Hints", "Sign 2 of 5"). */
export const eyebrowStyle = {
  fontSize: fontSize.xs,
  fontWeight: fontWeight.bold,
  color: colors.inkSoft,
  textTransform: 'uppercase',
  letterSpacing: 0.6,
} as const;

/** Underlined text link. */
export const linkStyle = {
  fontSize: fontSize.sm,
  fontWeight: fontWeight.bold,
  color: colors.blueDeep,
  textDecorationLine: 'underline',
} as const;
