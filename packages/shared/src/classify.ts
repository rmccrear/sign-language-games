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

function extendedPartial(ratio: number): number {
  return sigmoid((ratio - EXT_CENTER) / EXT_WIDTH);
}

function curledPartial(ratio: number): number {
  return sigmoid((CURL_CENTER - ratio) / CURL_WIDTH);
}

function halfPartial(ratio: number): number {
  return clamp01(1 - extendedPartial(ratio) - curledPartial(ratio));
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
    case 'A':
      return makeScore('A', [
        { score: curledPartial(ratios.index), hint: 'Curl your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
        {
          score: thumbBesidePartial(acrossMargin),
          hint: 'Keep your thumb beside your index finger',
        },
        {
          score: 1 - thumbOutPartial(thumbOut),
          hint: 'Tuck your thumb in beside your index finger',
        },
      ]);

    case 'B':
      return makeScore('B', [
        { score: extendedPartial(ratios.index), hint: 'Straighten your index finger' },
        { score: extendedPartial(ratios.middle), hint: 'Straighten your middle finger' },
        { score: extendedPartial(ratios.ring), hint: 'Straighten your ring finger' },
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
        { score: togetherPartial(togetherGap), hint: 'Press your fingers together' },
        { score: acrossPartial(acrossMargin), hint: 'Fold your thumb across your palm' },
      ]);

    case 'C':
      return makeScore('C', [
        { score: halfPartial(ratios.index), hint: 'Bend your index finger into a C' },
        { score: halfPartial(ratios.middle), hint: 'Bend your middle finger into a C' },
        { score: halfPartial(ratios.ring), hint: 'Bend your ring finger into a C' },
        { score: halfPartial(ratios.pinky), hint: 'Bend your pinky finger into a C' },
        {
          score: openGapPartial(features.thumbToIndexTip),
          hint: 'Open the gap between your thumb and index finger',
        },
      ]);

    case 'D':
      return makeScore('D', [
        { score: extendedPartial(ratios.index), hint: 'Straighten your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
        {
          score: thumbMiddleSmallPartial(features.thumbToMiddleTip),
          hint: 'Bring your thumb to your middle fingertip',
        },
      ]);

    case 'O':
      return makeScore('O', [
        { score: notExtendedPartial(ratios.index), hint: 'Bend your index finger' },
        { score: notCurledPartial(ratios.index), hint: 'Round your index finger' },
        { score: notExtendedPartial(ratios.middle), hint: 'Bend your middle finger' },
        { score: notCurledPartial(ratios.middle), hint: 'Round your middle finger' },
        { score: notExtendedPartial(ratios.ring), hint: 'Bend your ring finger' },
        { score: notCurledPartial(ratios.ring), hint: 'Round your ring finger' },
        { score: notExtendedPartial(ratios.pinky), hint: 'Bend your pinky finger' },
        { score: notCurledPartial(ratios.pinky), hint: 'Round your pinky finger' },
        {
          score: touchPartial(features.thumbToIndexTip),
          hint: 'Touch your fingertips to your thumb',
        },
      ]);

    case 'L':
      return makeScore('L', [
        { score: extendedPartial(ratios.index), hint: 'Straighten your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
        { score: thumbOutPartial(thumbOut), hint: 'Stick your thumb out to the side' },
        {
          score: anglePerpPartial(thumbIndexAngle),
          hint: 'Point your thumb away from your index finger',
        },
      ]);

    case 'I':
      return makeScore('I', [
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
        { score: curledPartial(ratios.index), hint: 'Curl your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        {
          score: 1 - thumbAwayPartial(thumbAway),
          hint: 'Fold your thumb across your fingers',
        },
      ]);

    case 'Y':
      return makeScore('Y', [
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
        { score: curledPartial(ratios.index), hint: 'Curl your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: thumbAwayPartial(thumbAway), hint: 'Stick your thumb out to the side' },
      ]);

    case 'F':
      return makeScore('F', [
        {
          score: touchPartial(features.thumbToIndexTip),
          hint: 'Touch your thumb to your index fingertip',
        },
        { score: notExtendedPartial(ratios.index), hint: 'Bend your index finger' },
        { score: extendedPartial(ratios.middle), hint: 'Straighten your middle finger' },
        { score: extendedPartial(ratios.ring), hint: 'Straighten your ring finger' },
        { score: extendedPartial(ratios.pinky), hint: 'Straighten your pinky finger' },
      ]);

    case 'G':
      return makeScore('G', [
        { score: extendedPartial(ratios.index), hint: 'Straighten your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
        {
          score: angleParallelPartial(thumbIndexAngle),
          hint: 'Point your thumb alongside your index finger',
        },
      ]);

    case 'S':
      return makeScore('S', [
        { score: curledPartial(ratios.index), hint: 'Curl your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
        {
          score: thumbAcrossFrontPartial(acrossMargin),
          hint: 'Wrap your thumb across the front of your fingers',
        },
        {
          score: middlePipClosePartial(thumbToMiddlePip),
          hint: 'Wrap your thumb across the front of your fingers',
        },
        {
          score: indexPipFarPartial(thumbToIndexPip),
          hint: 'Lay your thumb across your fingers, not between them',
        },
      ]);

    case 'T':
      return makeScore('T', [
        { score: curledPartial(ratios.index), hint: 'Curl your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
        {
          score: indexPipClosePartial(thumbToIndexPip),
          hint: 'Tuck your thumb between your index and middle fingers',
        },
        {
          score: fingertipsTuckedPartial(fingertipsToThumb),
          hint: 'Tuck your thumb between your index and middle fingers',
        },
      ]);

    case 'E':
      return makeScore('E', [
        { score: curledPartial(ratios.index), hint: 'Curl your index finger' },
        { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
        { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
        { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
        {
          score: fingertipsOnThumbPartial(fingertipsToThumb),
          hint: 'Curl your fingertips down onto your thumb',
        },
      ]);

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
