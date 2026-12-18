import { describe, expect, test } from 'bun:test';
import { makeHand, type FixturePose } from './hand-fixtures';
import { LM, type Landmark } from './hand';

const ALL_POSES: FixturePose[] = [
  'A', 'B', 'C', 'D', 'O', 'L', 'I', 'Y', 'F', 'G', 'T', 'S', 'E',
  'U', 'H', 'W', 'R', 'V', 'N', 'K', 'P', 'M', 'X', 'Q', 'open', 'fist',
];

type Pt = { x: number; y: number };

/** Safe landmark access: makeHand always returns exactly 21 points. */
function at(hand: readonly Landmark[], i: number): Landmark {
  const p = hand[i];
  if (!p) throw new Error(`missing landmark ${i}`);
  return p;
}

function dist(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function dist3(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function palmSize(hand: readonly Landmark[]): number {
  return dist(at(hand, LM.WRIST), at(hand, LM.MIDDLE_MCP));
}

/** Palm-normalized 3D distance between two landmarks. */
function gap3(hand: readonly Landmark[], i: number, j: number): number {
  return dist3(at(hand, i), at(hand, j)) / palmSize(hand);
}

/** Angle in degrees between two 3D landmark vectors (a0->a1 and b0->b1). */
function angleDeg(
  hand: readonly Landmark[],
  a0i: number,
  a1i: number,
  b0i: number,
  b1i: number,
): number {
  const a0 = at(hand, a0i);
  const a1 = at(hand, a1i);
  const b0 = at(hand, b0i);
  const b1 = at(hand, b1i);
  const ax = a1.x - a0.x;
  const ay = a1.y - a0.y;
  const az = a1.z - a0.z;
  const bx = b1.x - b0.x;
  const by = b1.y - b0.y;
  const bz = b1.z - b0.z;
  const dot = ax * bx + ay * by + az * bz;
  const magA = Math.hypot(ax, ay, az);
  const magB = Math.hypot(bx, by, bz);
  const cos = Math.min(1, Math.max(-1, dot / (magA * magB)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** (TIP, PIP) index pairs for the four fingers, in order. */
const CURL_PAIRS: ReadonlyArray<readonly [number, number]> = [
  [LM.INDEX_TIP, LM.INDEX_PIP],
  [LM.MIDDLE_TIP, LM.MIDDLE_PIP],
  [LM.RING_TIP, LM.RING_PIP],
  [LM.PINKY_TIP, LM.PINKY_PIP],
];

describe('makeHand: basic shape', () => {
  for (const pose of ALL_POSES) {
    test(`${pose}: 21 finite landmarks`, () => {
      const hand = makeHand(pose);
      expect(hand).toHaveLength(21);
      for (const p of hand) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        expect(Number.isFinite(p.z)).toBe(true);
      }
    });
  }

  test('default geometry: wrist at (0.5, 0.8), palm size ~0.15, fingers up', () => {
    const hand = makeHand('open');
    expect(at(hand, LM.WRIST).x).toBeCloseTo(0.5, 6);
    expect(at(hand, LM.WRIST).y).toBeCloseTo(0.8, 6);
    expect(palmSize(hand)).toBeCloseTo(0.15, 6);
    // fingers point up: every MCP is above the wrist (smaller y)
    for (const i of [LM.INDEX_MCP, LM.MIDDLE_MCP, LM.RING_MCP, LM.PINKY_MCP]) {
      expect(at(hand, i).y).toBeLessThan(at(hand, LM.WRIST).y);
    }
  });
});

describe('makeHand: pose semantics', () => {
  for (const pose of ['B', 'open'] as FixturePose[]) {
    test(`${pose}: index tip is above the index MCP`, () => {
      const hand = makeHand(pose);
      expect(at(hand, LM.INDEX_TIP).y).toBeLessThan(at(hand, LM.INDEX_MCP).y);
    });
  }

  for (const pose of ['A', 'fist'] as FixturePose[]) {
    test(`${pose}: all four fingertips are below their PIP joints`, () => {
      const hand = makeHand(pose);
      for (const [tip, pip] of CURL_PAIRS) {
        expect(at(hand, tip).y).toBeGreaterThan(at(hand, pip).y);
      }
    });
  }

  test('D: index straight, middle curled, thumb tip near middle tip', () => {
    const hand = makeHand('D');
    expect(at(hand, LM.INDEX_TIP).y).toBeLessThan(at(hand, LM.INDEX_MCP).y);
    expect(at(hand, LM.MIDDLE_TIP).y).toBeGreaterThan(at(hand, LM.MIDDLE_PIP).y);
    const gap = dist(at(hand, LM.THUMB_TIP), at(hand, LM.MIDDLE_TIP));
    expect(gap).toBeLessThan(0.25 * palmSize(hand));
  });

  test('C: thumb tip keeps a clear gap (~0.6 palm sizes) from the index tip', () => {
    const hand = makeHand('C');
    const gap = dist(at(hand, LM.THUMB_TIP), at(hand, LM.INDEX_TIP)) / palmSize(hand);
    expect(gap).toBeGreaterThan(0.45);
    expect(gap).toBeLessThan(0.75);
  });
});

describe('makeHand: transforms', () => {
  test('mirror flips x about the wrist and keeps y', () => {
    const base = makeHand('open');
    const mirrored = makeHand('open', { mirror: true });
    const wx = at(base, LM.WRIST).x;
    for (let i = 0; i < 21; i++) {
      expect(at(mirrored, i).x).toBeCloseTo(2 * wx - at(base, i).x, 10);
      expect(at(mirrored, i).y).toBeCloseTo(at(base, i).y, 10);
    }
  });

  test('rotation preserves the tip-to-wrist / palm-size ratio', () => {
    const base = makeHand('C');
    const rotated = makeHand('C', { rotateDeg: 37 });
    const ratio = (h: readonly Landmark[]) =>
      dist(at(h, LM.MIDDLE_TIP), at(h, LM.WRIST)) / palmSize(h);
    expect(ratio(rotated)).toBeCloseTo(ratio(base), 6);
  });

  test('scale preserves the tip-to-wrist / palm-size ratio', () => {
    const base = makeHand('C');
    const scaled = makeHand('C', { scale: 1.7 });
    const ratio = (h: readonly Landmark[]) =>
      dist(at(h, LM.MIDDLE_TIP), at(h, LM.WRIST)) / palmSize(h);
    expect(ratio(scaled)).toBeCloseTo(ratio(base), 6);
    // and the palm itself actually grows
    expect(palmSize(scaled)).toBeCloseTo(0.15 * 1.7, 6);
  });

  test('translate shifts every point by the same offset', () => {
    const base = makeHand('A');
    const moved = makeHand('A', { translate: { x: 0.1, y: -0.05 } });
    for (let i = 0; i < 21; i++) {
      expect(at(moved, i).x).toBeCloseTo(at(base, i).x + 0.1, 10);
      expect(at(moved, i).y).toBeCloseTo(at(base, i).y - 0.05, 10);
    }
  });

  test('jitter is seeded, deterministic, and bounded', () => {
    const clean = makeHand('open');
    const a = makeHand('open', { jitter: 0.01, seed: 7 });
    const b = makeHand('open', { jitter: 0.01, seed: 7 });
    const c = makeHand('open', { jitter: 0.01, seed: 8 });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    for (let i = 0; i < 21; i++) {
      expect(Math.abs(at(a, i).x - at(clean, i).x)).toBeLessThanOrEqual(0.01);
      expect(Math.abs(at(a, i).y - at(clean, i).y)).toBeLessThanOrEqual(0.01);
    }
  });
});

describe('makeHand: pack 2 poses', () => {
  test('O and F: thumb tip touches the index tip', () => {
    for (const pose of ['O', 'F'] as FixturePose[]) {
      const hand = makeHand(pose);
      expect(gap3(hand, LM.THUMB_TIP, LM.INDEX_TIP)).toBeLessThan(0.3);
    }
  });

  test('C: thumb keeps a clear gap from the index tip', () => {
    const hand = makeHand('C');
    expect(gap3(hand, LM.THUMB_TIP, LM.INDEX_TIP)).toBeGreaterThan(0.35);
  });

  test('L, G, D: index tip is above the index PIP', () => {
    for (const pose of ['L', 'G', 'D'] as FixturePose[]) {
      const hand = makeHand(pose);
      expect(at(hand, LM.INDEX_TIP).y).toBeLessThan(at(hand, LM.INDEX_PIP).y);
    }
  });

  test('L and Y: thumb tip is far from the index MCP', () => {
    for (const pose of ['L', 'Y'] as FixturePose[]) {
      const hand = makeHand(pose);
      expect(gap3(hand, LM.THUMB_TIP, LM.INDEX_MCP)).toBeGreaterThan(0.7);
    }
  });

  test('I and Y: pinky up, index curled', () => {
    for (const pose of ['I', 'Y'] as FixturePose[]) {
      const hand = makeHand(pose);
      expect(at(hand, LM.PINKY_TIP).y).toBeLessThan(at(hand, LM.PINKY_PIP).y);
      expect(at(hand, LM.INDEX_TIP).y).toBeGreaterThan(at(hand, LM.INDEX_PIP).y);
    }
  });

  test('F: middle, ring and pinky are straight', () => {
    const hand = makeHand('F');
    for (const [tip, pip] of CURL_PAIRS.slice(1)) {
      expect(at(hand, tip).y).toBeLessThan(at(hand, pip).y);
    }
  });

  test('G: thumb parallel to index; L: thumb ~perpendicular to index', () => {
    const gAngle = angleDeg(
      makeHand('G'),
      LM.THUMB_MCP,
      LM.THUMB_TIP,
      LM.INDEX_MCP,
      LM.INDEX_TIP,
    );
    expect(gAngle).toBeLessThan(35);
    const lAngle = angleDeg(
      makeHand('L'),
      LM.THUMB_MCP,
      LM.THUMB_TIP,
      LM.INDEX_MCP,
      LM.INDEX_TIP,
    );
    expect(lAngle).toBeGreaterThan(55);
  });

  test('G rotated -90deg still yields 21 finite landmarks', () => {
    const hand = makeHand('G', { rotateDeg: -90 });
    expect(hand).toHaveLength(21);
    for (const p of hand) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
      expect(Number.isFinite(p.z)).toBe(true);
    }
  });
});

describe('makeHand: pack 3 poses', () => {
  test('T: thumb tip pokes up between the fingers, near the index PIP', () => {
    const hand = makeHand('T');
    // Real T hands measure 0.19-0.33 here, but they also keep the fingertips
    // far from the thumb (0.80-0.95), which this planar fixture model cannot
    // do at the same time. The fixture is fit to pass the real-hand T rule,
    // whose index-PIP check is centered at 0.42 (docs/calibration.md).
    expect(gap3(hand, LM.THUMB_TIP, LM.INDEX_PIP)).toBeLessThan(0.42);
  });

  test('S: thumb tip wraps across the front to the middle PIP', () => {
    const hand = makeHand('S');
    expect(gap3(hand, LM.THUMB_TIP, LM.MIDDLE_PIP)).toBeLessThan(0.45);
    // the thumb lies across the front: its tip x is between the index and
    // ring MCPs, not out on the thumb side or past the pinky side.
    const x = at(hand, LM.THUMB_TIP).x;
    expect(x).toBeGreaterThan(at(hand, LM.INDEX_MCP).x);
    expect(x).toBeLessThan(at(hand, LM.RING_MCP).x);
  });

  test('E: index and middle fingertips rest on the folded thumb', () => {
    const hand = makeHand('E');
    expect(gap3(hand, LM.THUMB_TIP, LM.INDEX_TIP)).toBeLessThan(0.45);
    expect(gap3(hand, LM.THUMB_TIP, LM.MIDDLE_TIP)).toBeLessThan(0.45);
    // the index is bent down onto the thumb: its tip is below its PIP
    expect(at(hand, LM.INDEX_TIP).y).toBeGreaterThan(at(hand, LM.INDEX_PIP).y);
  });

  test('A, S, T, E: all four fingertips are below their PIP joints', () => {
    for (const pose of ['A', 'S', 'T', 'E'] as FixturePose[]) {
      const hand = makeHand(pose);
      for (const [tip, pip] of CURL_PAIRS) {
        expect(at(hand, tip).y).toBeGreaterThan(at(hand, pip).y);
      }
    }
  });
});
