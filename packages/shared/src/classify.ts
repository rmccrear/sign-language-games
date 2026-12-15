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
const THUMB_MIDDLE_CENTER = 0.5;
const THUMB_MIDDLE_WIDTH = 0.1;

function dist(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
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
  const dIndexMcp = dist(thumbTip, point(LM.INDEX_MCP));
  const dRingMcp = dist(thumbTip, point(LM.RING_MCP));
  const dPinkyMcp = dist(thumbTip, point(LM.PINKY_MCP));
  const acrossMargin = (dIndexMcp - Math.min(dRingMcp, dPinkyMcp)) / palmSize;
  const thumbAcrossPalm = acrossMargin > 0;

  const thumbToMiddleTip = dist(thumbTip, point(LM.MIDDLE_TIP)) / palmSize;
  const thumbToIndexTip = dist(thumbTip, point(LM.INDEX_TIP)) / palmSize;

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
const D_THUMB_MIDDLE_CENTER = 0.65;
const D_THUMB_MIDDLE_WIDTH = 0.12;

const FINGERS_C = ['index', 'middle', 'ring', 'pinky'] as const;
const C_STRAIGHT_CENTER = 1.29;
const C_STRAIGHT_WIDTH = 0.035;
const C_CURL_CENTER = 0.88;
const C_CURL_WIDTH = 0.05;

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
  const { features, ratios, togetherGap, acrossMargin } = analyze(hand);

  if (letter === 'A') {
    return makeScore('A', [
      { score: curledPartial(ratios.index), hint: 'Curl your index finger' },
      { score: curledPartial(ratios.middle), hint: 'Curl your middle finger' },
      { score: curledPartial(ratios.ring), hint: 'Curl your ring finger' },
      { score: curledPartial(ratios.pinky), hint: 'Curl your pinky finger' },
      {
        score: 1 - acrossPartial(acrossMargin),
        hint: 'Keep your thumb beside your index finger',
      },
    ]);
  }

  if (letter === 'B') {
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

  if (letter === 'C') {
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
    ]);
  }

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
};

export const rankLetters: RankLetters = (hand, candidates = SIGN_LETTERS) => {
  const list = candidates ?? SIGN_LETTERS;
  return list
    .map((letter) => scoreLetter(hand, letter))
    .sort((a, b) => b.score - a.score);
};
