import {
  LM,
  MATCH_THRESHOLD,
  SIGN_LETTERS,
  type ExtractFeatures,
  type FingerName,
  type FingerState,
  type HandFeatures,
  type HandLandmarks,
  type Landmark,
  type LetterScore,
  type RankLetters,
  type ScoreLetter,
  type SignLetter,
} from './hand';

const EXT_STATE = 1.2;
const CURL_STATE = 0.95;

const EXT_CENTER = 1.21;
const EXT_WIDTH = 0.06;
const CURL_CENTER = 0.94;
const CURL_WIDTH = 0.06;

const TOGETHER_STATE_MAX = 0.34;
const TOGETHER_CENTER = 0.38;
const TOGETHER_WIDTH = 0.07;

const ACROSS_WIDTH = 0.12;
const OPEN_GAP_CENTER = 0.35;
const OPEN_GAP_WIDTH = 0.1;
const THUMB_MIDDLE_CENTER = 0.4;
const THUMB_MIDDLE_WIDTH = 0.07;

// Rounded fingers (O) sit between "extended" and "curled".
const NOT_EXT_CENTER = 1.15;
const NOT_EXT_WIDTH = 0.08;
const NOT_CURL_CENTER = 0.78;
const NOT_CURL_WIDTH = 0.06;

// Thumb tip touching the index tip (O, F).
const TOUCH_CENTER = 0.3;
const TOUCH_WIDTH = 0.08;

// Thumb sticking out away from the index MCP (L).
const THUMB_OUT_CENTER = 0.6;
const THUMB_OUT_WIDTH = 0.12;
// Thumb folded across the palm (I) vs stuck out to the side (Y).
const THUMB_AWAY_CENTER = 0.6;
const THUMB_AWAY_WIDTH = 0.12;

// Angle between thumb and index: ~0deg parallel (G), ~90deg perpendicular (L).
const ANGLE_PARALLEL_CENTER = 25;
const ANGLE_PARALLEL_WIDTH = 8;
const ANGLE_PERP_CENTER = 62;
const ANGLE_PERP_WIDTH = 8;

// Fist family (A, S, T, E): all four fingers curled, separated only by where
// the thumb tip and the fingertips sit.
//  A: thumb beside the index finger (clearly negative acrossMargin).
//  S: thumb wrapped across the FRONT of the fingers (thumb tip near the
//     middle PIP, acrossMargin positive).
//  T: thumb tip tucked between index and middle (very close to the index PIP).
//  E: fingertips resting on the thumb (small average fingertip->thumb gap).
const A_BESIDE_CENTER = -0.15;
const A_BESIDE_WIDTH = 0.06;
const S_ACROSS_CENTER = 0;
const S_ACROSS_WIDTH = 0.08;
const S_MIDDLE_PIP_CENTER = 0.25;
const S_MIDDLE_PIP_WIDTH = 0.08;
const S_INDEX_PIP_FAR_CENTER = 0.24;
const S_INDEX_PIP_FAR_WIDTH = 0.06;
const T_INDEX_PIP_CENTER = 0.32;
const T_INDEX_PIP_WIDTH = 0.06;
const T_FINGERTIPS_CENTER = 0.45;
const T_FINGERTIPS_WIDTH = 0.08;
const E_FINGERTIPS_CENTER = 0.35;
const E_FINGERTIPS_WIDTH = 0.06;

function dist(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

type Vec = { x: number; y: number; z: number };

function vectorBetween(a: Landmark, b: Landmark): Vec {
  return { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
}

/** Angle in degrees between two 3D vectors (0..180). */
function angleBetween(u: Vec, v: Vec): number {
  const dot = u.x * v.x + u.y * v.y + u.z * v.z;
  const lu = Math.hypot(u.x, u.y, u.z);
  const lv = Math.hypot(v.x, v.y, v.z);
  const denom = Math.max(lu * lv, 1e-9);
  const cos = Math.min(1, Math.max(-1, dot / denom));
  return (Math.acos(cos) * 180) / Math.PI;
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

type Analysis = {
  features: HandFeatures;
  ratios: Record<FingerName, number>;
  togetherGap: number;
  acrossMargin: number;
  /** Thumb tip to index MCP, in palm sizes (large when the thumb sticks out: L). */
  thumbOut: number;
  /** Thumb tip to pinky MCP, in palm sizes (small when folded across: I, large: Y). */
  thumbAway: number;
  /** Angle between thumb (MCP->TIP) and index (MCP->TIP) directions, degrees. */
  thumbIndexAngle: number;
  /** Thumb tip to index PIP, in palm sizes (small for T). */
  thumbToIndexPip: number;
  /** Thumb tip to middle PIP, in palm sizes (small for S). */
  thumbToMiddlePip: number;
  /** Average index/middle/ring tip to thumb tip, in palm sizes (small for E). */
  fingertipsToThumb: number;
};

function analyze(hand: HandLandmarks): Analysis {
  const point = (index: number): Landmark => {
    const lm = hand[index];
    if (!lm) throw new Error(`Missing hand landmark ${index}`);
    return lm;
  };

  const wrist = point(LM.WRIST);
  const palmSize = Math.max(dist(wrist, point(LM.MIDDLE_MCP)), 1e-9);

  const ratioOf = (tipIndex: number, pipIndex: number): number => {
    const tipDist = dist(wrist, point(tipIndex));
    const pipDist = Math.max(dist(wrist, point(pipIndex)), 1e-9);
    return tipDist / pipDist;
  };

  const ratios: Record<FingerName, number> = {
    thumb: ratioOf(LM.THUMB_TIP, LM.THUMB_IP),
    index: ratioOf(LM.INDEX_TIP, LM.INDEX_PIP),
    middle: ratioOf(LM.MIDDLE_TIP, LM.MIDDLE_PIP),
    ring: ratioOf(LM.RING_TIP, LM.RING_PIP),
    pinky: ratioOf(LM.PINKY_TIP, LM.PINKY_PIP),
  };

  const stateOf = (ratio: number): FingerState => {
    if (ratio >= EXT_STATE) return 'extended';
    if (ratio <= CURL_STATE) return 'curled';
    return 'half';
  };

  const fingers: Record<FingerName, FingerState> = {
    thumb: stateOf(ratios.thumb),
    index: stateOf(ratios.index),
    middle: stateOf(ratios.middle),
    ring: stateOf(ratios.ring),
    pinky: stateOf(ratios.pinky),
  };

  const thumbTip = point(LM.THUMB_TIP);
  const indexMcp = point(LM.INDEX_MCP);
  const dIndexMcp = dist(thumbTip, indexMcp);
  const dRingMcp = dist(thumbTip, point(LM.RING_MCP));
  const dPinkyMcp = dist(thumbTip, point(LM.PINKY_MCP));
  const acrossMargin = (dIndexMcp - Math.min(dRingMcp, dPinkyMcp)) / palmSize;
  const thumbAcrossPalm = acrossMargin > 0;

  const thumbOut = dIndexMcp / palmSize;
  const thumbAway = dPinkyMcp / palmSize;
  const thumbIndexAngle = angleBetween(
    vectorBetween(point(LM.THUMB_MCP), thumbTip),
    vectorBetween(indexMcp, point(LM.INDEX_TIP)),
  );

  const thumbToMiddleTip = dist(thumbTip, point(LM.MIDDLE_TIP)) / palmSize;
  const thumbToIndexTip = dist(thumbTip, point(LM.INDEX_TIP)) / palmSize;

  const thumbToIndexPip = dist(thumbTip, point(LM.INDEX_PIP)) / palmSize;
  const thumbToMiddlePip = dist(thumbTip, point(LM.MIDDLE_PIP)) / palmSize;
  const fingertipsToThumb =
    (dist(thumbTip, point(LM.INDEX_TIP)) +
      dist(thumbTip, point(LM.MIDDLE_TIP)) +
      dist(thumbTip, point(LM.RING_TIP))) /
    3 /
    palmSize;

  const togetherGap =
    (dist(point(LM.INDEX_TIP), point(LM.MIDDLE_TIP)) +
      dist(point(LM.MIDDLE_TIP), point(LM.RING_TIP)) +
      dist(point(LM.RING_TIP), point(LM.PINKY_TIP))) /
    3 /
    palmSize;
  const fingersTogether = togetherGap < TOGETHER_STATE_MAX;

  return {
    features: {
      fingers,
      thumbToMiddleTip,
      thumbToIndexTip,
      thumbAcrossPalm,
      fingersTogether,
    },
    ratios,
    togetherGap,
    acrossMargin,
    thumbOut,
    thumbAway,
    thumbIndexAngle,
    thumbToIndexPip,
    thumbToMiddlePip,
    fingertipsToThumb,
  };
}

export const extractFeatures: ExtractFeatures = (hand) => analyze(hand).features;

/** Every raw measurement the rules use (for calibration scripts and debugging). */
export const measureHand = (hand: HandLandmarks) => analyze(hand);

function extendedPartial(ratio: number): number {
  return sigmoid((ratio - EXT_CENTER) / EXT_WIDTH);
}

function curledPartial(ratio: number): number {
  return sigmoid((CURL_CENTER - ratio) / CURL_WIDTH);
}

function halfPartial(ratio: number): number {
  return clamp01(1 - extendedPartial(ratio) - curledPartial(ratio));
}

// Real-hand calibration (Mendeley ASL dataset, CC BY 4.0; see data/README.md).
const B_TOGETHER_CENTER = 0.5;
const B_TOGETHER_WIDTH = 0.08;
const B_ACROSS_OFFSET = -0.25;
const D_OTHERS = ['middle', 'ring', 'pinky'] as const;
const D_BENT_CENTER = 1.15;
const D_BENT_WIDTH = 0.06;
const D_INDEX_CENTER = 1.12;
const D_INDEX_WIDTH = 0.05;
const D_LEAD_CENTER = 0.15;
const D_LEAD_WIDTH = 0.06;
const D_THUMB_MIDDLE_CENTER = 0.47;
const D_THUMB_MIDDLE_WIDTH = 0.04;

const FINGERS_C = ['index', 'middle', 'ring', 'pinky'] as const;
const C_STRAIGHT_CENTER = 1.26;
const C_STRAIGHT_WIDTH = 0.02;
const C_CURL_CENTER = 0.97;
const C_CURL_WIDTH = 0.025;

/** Bent-but-not-a-fist, with a wide window for loose C hands. */
function cBentPartial(ratio: number): number {
  return (
    sigmoid((C_STRAIGHT_CENTER - ratio) / C_STRAIGHT_WIDTH) *
    sigmoid((ratio - C_CURL_CENTER) / C_CURL_WIDTH)
  );
}

function togetherPartial(gap: number): number {
  return sigmoid((TOGETHER_CENTER - gap) / TOGETHER_WIDTH);
}

function acrossPartial(margin: number): number {
  return sigmoid(margin / ACROSS_WIDTH);
}

function openGapPartial(thumbToIndexTip: number): number {
  return sigmoid((thumbToIndexTip - OPEN_GAP_CENTER) / OPEN_GAP_WIDTH);
}

function thumbMiddleSmallPartial(thumbToMiddleTip: number): number {
  return sigmoid((THUMB_MIDDLE_CENTER - thumbToMiddleTip) / THUMB_MIDDLE_WIDTH);
}

function notExtendedPartial(ratio: number): number {
  return sigmoid((NOT_EXT_CENTER - ratio) / NOT_EXT_WIDTH);
}

function notCurledPartial(ratio: number): number {
  return sigmoid((ratio - NOT_CURL_CENTER) / NOT_CURL_WIDTH);
}

function touchPartial(thumbToIndexTip: number): number {
  return sigmoid((TOUCH_CENTER - thumbToIndexTip) / TOUCH_WIDTH);
}

function thumbOutPartial(thumbOut: number): number {
  return sigmoid((thumbOut - THUMB_OUT_CENTER) / THUMB_OUT_WIDTH);
}

function thumbAwayPartial(thumbAway: number): number {
  return sigmoid((thumbAway - THUMB_AWAY_CENTER) / THUMB_AWAY_WIDTH);
}

function angleParallelPartial(angle: number): number {
  return sigmoid((ANGLE_PARALLEL_CENTER - angle) / ANGLE_PARALLEL_WIDTH);
}

function anglePerpPartial(angle: number): number {
  return sigmoid((angle - ANGLE_PERP_CENTER) / ANGLE_PERP_WIDTH);
}

/** A: thumb clearly on the index side (negative acrossMargin). */
function thumbBesidePartial(acrossMargin: number): number {
  return sigmoid((A_BESIDE_CENTER - acrossMargin) / A_BESIDE_WIDTH);
}

/** S: thumb wrapped across the front, towards the pinky side. */
function thumbAcrossFrontPartial(acrossMargin: number): number {
  return sigmoid((acrossMargin - S_ACROSS_CENTER) / S_ACROSS_WIDTH);
}

/** S: thumb tip lies near the middle PIP. */
function middlePipClosePartial(thumbToMiddlePip: number): number {
  return sigmoid((S_MIDDLE_PIP_CENTER - thumbToMiddlePip) / S_MIDDLE_PIP_WIDTH);
}

/** S: thumb tip is not tucked in at the index PIP (that would be T). */
function indexPipFarPartial(thumbToIndexPip: number): number {
  return sigmoid((thumbToIndexPip - S_INDEX_PIP_FAR_CENTER) / S_INDEX_PIP_FAR_WIDTH);
}

/** T: thumb tip tucked right next to the index PIP. */
function indexPipClosePartial(thumbToIndexPip: number): number {
  return sigmoid((T_INDEX_PIP_CENTER - thumbToIndexPip) / T_INDEX_PIP_WIDTH);
}

/** T: fingertips are tucked into the palm, not resting out on the thumb. */
function fingertipsTuckedPartial(fingertipsToThumb: number): number {
  return sigmoid((T_FINGERTIPS_CENTER - fingertipsToThumb) / T_FINGERTIPS_WIDTH);
}

/** E: fingertips rest down on the thumb. */
function fingertipsOnThumbPartial(fingertipsToThumb: number): number {
  return sigmoid((E_FINGERTIPS_CENTER - fingertipsToThumb) / E_FINGERTIPS_WIDTH);
}

type Partial = { score: number; hint: string };

function makeScore(letter: SignLetter, partials: Partial[]): LetterScore {
  const clamped = partials.map((p) => ({
    ...p,
    score: clamp01(p.score),
  }));

  const product = clamped.reduce((acc, p) => acc * Math.max(p.score, 1e-6), 1);
  const score = Math.pow(product, 1 / Math.max(clamped.length, 1));

  if (score >= MATCH_THRESHOLD) {
    return { letter, score, hints: [] };
  }

  const sorted = [...clamped].sort((a, b) => a.score - b.score);
  const hints = sorted.filter((p) => p.score < 0.8).map((p) => p.hint);
  if (hints.length === 0 && sorted[0]) {
    hints.push(sorted[0].hint);
  }
  return { letter, score, hints: hints.slice(0, 3) };
}


/* Real-hand calibration for A and letter packs 2-3 (Mendeley ASL dataset,
 * CC BY 4.0; see docs/calibration.md). Centers sit between the 10th/90th
 * percentiles of the letters each check has to separate. */
const above = (v: number, center: number, width: number) => sigmoid((v - center) / width);
const below = (v: number, center: number, width: number) => sigmoid((center - v) / width);
const meanOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** A finger folded into the palm (fist letters). */
const fistFinger = (r: number) => below(r, 0.92, 0.05);
/** Fingers rounded but not straight and not fisted (O). */
const roundFinger = (r: number) => above(r, 0.84, 0.035) * below(r, 1.1, 0.04);

export const scoreLetter: ScoreLetter = (hand, letter) => {
  const {
    features,
    ratios,
    togetherGap,
    acrossMargin,
    thumbOut,
    thumbAway,
    thumbIndexAngle,
    thumbToIndexPip,
    thumbToMiddlePip,
    fingertipsToThumb,
  } = analyze(hand);

  switch (letter) {
    case 'A': {
      // Fist with the thumb resting up the side: the thumb tip stays away from
      // the middle knuckle (T, S) and from the fingertips (S, E).
      return makeScore('A', [
        { score: fistFinger(ratios.index), hint: 'Curl your index finger' },
        { score: fistFinger(ratios.middle), hint: 'Curl your middle finger' },
        { score: fistFinger(ratios.ring), hint: 'Curl your ring finger' },
        { score: fistFinger(ratios.pinky), hint: 'Curl your pinky finger' },
        { score: above(thumbToMiddlePip, 0.42, 0.022), hint: 'Keep your thumb up beside your index finger, not tucked in' },
        { score: above(fingertipsToThumb, 0.66, 0.03), hint: 'Rest your thumb against the side of your fist' },
      ]);
    }

    case 'B': {
      // Calibrated on real hands (data/README.md): signers rarely fold the thumb
      // far across the palm or press the fingers fully together. Straight
      // fingers already separate B from A, C and D, so those two stay lenient.
      return makeScore('B', [
        { score: extendedPartial(ratios.index), hint: 'Straighten your index finger' },
        { score: extendedPartial(ratios.middle), hint: 'Straighten your middle finger' },
        { score: extendedPartial(ratios.ring), hint: 'Straighten your ring finger' },
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
        { score: sigmoid((B_TOGETHER_CENTER - togetherGap) / B_TOGETHER_WIDTH), hint: 'Press your fingers together' },
        { score: sigmoid((acrossMargin - B_ACROSS_OFFSET) / ACROSS_WIDTH), hint: 'Fold your thumb across your palm' },
      ]);
    }

    case 'C': {
      // Real C hands are often loose: fingers anywhere from clearly bent to
      // almost straight, and the pinky tends to stay straighter. Score the four
      // fingers together (one straighter finger should not sink the sign) and
      // use the thumb position to keep B (thumb folded across palm) out.
      const bent = (FINGERS_C.map((name) => ({ name, score: cBentPartial(ratios[name]) })));
      const mean = bent.reduce((acc, b) => acc + b.score, 0) / bent.length;
      const worst = bent.reduce((a, b) => (b.score < a.score ? b : a));
      return makeScore('C', [
        { score: mean, hint: worst.score < 0.4 && worst.name !== 'pinky' ? `Curve your ${worst.name} finger into a C` : 'Curve all your fingers into a C shape' },
        {
          score: openGapPartial(features.thumbToIndexTip),
          hint: 'Open the gap between your thumb and index finger',
        },
        { score: 1 - acrossPartial(acrossMargin), hint: 'Move your thumb under your fingers, not across your palm' },
        {
          // Keeps D out: in D the index stands well above the other fingers.
          score: sigmoid((D_LEAD_CENTER - (ratios.index - (ratios.middle + ratios.ring) / 2)) / D_LEAD_WIDTH),
          hint: 'Curve your index finger like the others',
        },
        // Tightened against relaxed / in-between hands (fingers apart, thumb
        // resting off to the side), using real C ranges (docs/calibration.md).
        { score: below(togetherGap, 0.3, 0.02), hint: 'Keep your fingers together in the C' },
        { score: below(features.thumbToMiddleTip, 0.86, 0.03), hint: 'Bring your thumb round to face your fingertips' },
        { score: below(fingertipsToThumb, 0.86, 0.03), hint: 'Bring your thumb round to face your fingertips' },
        { score: below(features.thumbToIndexTip, 0.8, 0.03), hint: 'Close the C a little: thumb closer to your index finger' },
        { score: below(thumbIndexAngle, 36, 3), hint: 'Point your thumb toward your fingertips, under the C' },
      ]);
    }

    case 'D': {
      // Calibrated on real hands: in D the middle, ring and pinky bend to meet the
      // thumb rather than curling into a fist, and the index is not always fully
      // straight. What really separates D from C is that the index stands out
      // above the other fingers and the thumb touches the middle finger.
      const othersBent =
        (D_OTHERS.reduce((acc, name) => acc + sigmoid((D_BENT_CENTER - ratios[name]) / D_BENT_WIDTH), 0)) /
        D_OTHERS.length;
      const indexLead = ratios.index - (ratios.middle + ratios.ring) / 2;
      return makeScore('D', [
        { score: sigmoid((ratios.index - D_INDEX_CENTER) / D_INDEX_WIDTH), hint: 'Point your index finger straight up' },
        { score: othersBent, hint: 'Bend your middle, ring and pinky fingers down to your thumb' },
        { score: sigmoid((indexLead - D_LEAD_CENTER) / D_LEAD_WIDTH), hint: 'Keep only your index finger up' },
        {
          score: sigmoid((D_THUMB_MIDDLE_CENTER - features.thumbToMiddleTip) / D_THUMB_MIDDLE_WIDTH),
          hint: 'Bring your thumb to your middle fingertip',
        },
      ]);
    }

    case 'O': {
      return makeScore('O', [
        { score: meanOf([ratios.index, ratios.middle, ratios.ring, ratios.pinky].map(roundFinger)), hint: 'Round all your fingers into an O' },
        { score: below(features.thumbToIndexTip, 0.3, 0.06), hint: 'Touch your fingertips to your thumb' },
        { score: below(togetherGap, 0.3, 0.06), hint: 'Keep your fingers together' },
      ]);
    }

    case 'L': {
      return makeScore('L', [
        { score: extendedPartial(ratios.index), hint: 'Point your index finger straight up' },
        { score: fistFinger(ratios.middle), hint: 'Curl your middle finger' },
        { score: fistFinger(ratios.ring), hint: 'Curl your ring finger' },
        { score: fistFinger(ratios.pinky), hint: 'Curl your pinky finger' },
        // L's thumb sticks straight out; G's thumb runs alongside the index.
        { score: above(features.thumbToIndexTip, 1.12, 0.03), hint: 'Stick your thumb out to the side to make an L' },
      ]);
    }

    case 'I': {
      return makeScore('I', [
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
        { score: fistFinger(ratios.index), hint: 'Curl your index finger' },
        { score: fistFinger(ratios.middle), hint: 'Curl your middle finger' },
        { score: fistFinger(ratios.ring), hint: 'Curl your ring finger' },
        // I keeps the thumb on the fist; Y sticks it out.
        { score: below(thumbAway, 1.24, 0.035), hint: 'Keep your thumb against your fingers' },
      ]);
    }

    case 'Y': {
      return makeScore('Y', [
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
        { score: fistFinger(ratios.index), hint: 'Curl your index finger' },
        { score: fistFinger(ratios.middle), hint: 'Curl your middle finger' },
        { score: fistFinger(ratios.ring), hint: 'Curl your ring finger' },
        { score: above(thumbAway, 1.24, 0.035), hint: 'Stick your thumb out to the side' },
      ]);
    }

    case 'F': {
      return makeScore('F', [
        { score: extendedPartial(ratios.middle), hint: 'Straighten your middle finger' },
        { score: extendedPartial(ratios.ring), hint: 'Straighten your ring finger' },
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
        { score: below(ratios.index, 1.19, 0.04), hint: 'Bend your index finger down to your thumb' },
        { score: below(features.thumbToIndexTip, 0.3, 0.05), hint: 'Touch your thumb to your index fingertip' },
      ]);
    }

    case 'G': {
      // Index points sideways with the thumb alongside it; the other fingers
      // fold. Thumb-index tip gap separates G from L; thumb far from the
      // middle fingertip separates G from D.
      return makeScore('G', [
        { score: extendedPartial(ratios.index), hint: 'Straighten your index finger' },
        // Each finger on its own: averaging let an extended middle finger
        // through (R, K, H, V, U passed as G). Real G middle <= 0.81; those
        // letters' middle >= 1.15 (docs/calibration.md).
        { score: below(ratios.middle, 0.95, 0.03), hint: 'Curl your middle finger' },
        { score: below(ratios.ring, 0.88, 0.05), hint: 'Curl your ring finger' },
        { score: below(ratios.pinky, 0.88, 0.05), hint: 'Curl your pinky' },
        { score: below(features.thumbToIndexTip, 1.12, 0.03), hint: 'Point your thumb alongside your index finger' },
        { score: above(features.thumbToMiddleTip, 0.47, 0.04), hint: 'Keep your thumb away from your middle finger' },
      ]);
    }

    case 'S': {
      // Thumb wraps across the front of the fingers: fingertips close to the
      // thumb (unlike A, T), thumb across rather than under them (unlike E).
      return makeScore('S', [
        { score: fistFinger(ratios.index), hint: 'Curl your index finger' },
        { score: fistFinger(ratios.middle), hint: 'Curl your middle finger' },
        { score: fistFinger(ratios.ring), hint: 'Curl your ring finger' },
        { score: fistFinger(ratios.pinky), hint: 'Curl your pinky finger' },
        { score: below(fingertipsToThumb, 0.64, 0.03), hint: 'Wrap your thumb across the front of your fingers' },
        { score: above(thumbIndexAngle, 83, 2.5), hint: 'Lay your thumb across your fingers, not under them' },
      ]);
    }

    case 'T': {
      // Thumb tucked between index and middle: close to both knuckles, while
      // the fingertips stay away from it (unlike S, E).
      return makeScore('T', [
        { score: fistFinger(ratios.index), hint: 'Curl your index finger' },
        { score: fistFinger(ratios.middle), hint: 'Curl your middle finger' },
        { score: fistFinger(ratios.ring), hint: 'Curl your ring finger' },
        { score: fistFinger(ratios.pinky), hint: 'Curl your pinky finger' },
        { score: below(thumbToMiddlePip, 0.42, 0.022), hint: 'Tuck your thumb between your index and middle fingers' },
        { score: below(thumbToIndexPip, 0.42, 0.05), hint: 'Tuck your thumb under your index finger' },
        { score: above(fingertipsToThumb, 0.66, 0.03), hint: 'Keep your fingertips off your thumb' },
      ]);
    }

    case 'E': {
      // Fingertips bent down onto the thumb, which tucks under them.
      return makeScore('E', [
        { score: meanOf([ratios.index, ratios.middle, ratios.ring, ratios.pinky].map((r) => below(r, 0.88, 0.025))), hint: 'Bend your fingertips down' },
        { score: below(fingertipsToThumb, 0.5, 0.06), hint: 'Curl your fingertips down onto your thumb' },
        { score: below(thumbIndexAngle, 83, 2.5), hint: 'Tuck your thumb under your fingertips' },
        { score: below(thumbOut, 0.64, 0.025), hint: 'Tuck your thumb in close to your palm' },
      ]);
    }

    default: {
      const unreachable: never = letter;
      throw new Error(`Unsupported letter: ${String(unreachable)}`);
    }
  }
};

export const rankLetters: RankLetters = (hand, candidates = SIGN_LETTERS) => {
  const list = candidates ?? SIGN_LETTERS;
  return list
    .map((letter) => scoreLetter(hand, letter))
    .sort((a, b) => b.score - a.score);
};
