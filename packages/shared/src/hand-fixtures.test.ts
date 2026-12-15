import { describe, expect, test } from 'bun:test';
import { makeHand, type FixturePose } from './hand-fixtures';
import { LM, type Landmark } from './hand';

const ALL_POSES: FixturePose[] = ['A', 'B', 'C', 'D', 'open', 'fist'];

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

function palmSize(hand: readonly Landmark[]): number {
  return dist(at(hand, LM.WRIST), at(hand, LM.MIDDLE_MCP));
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
