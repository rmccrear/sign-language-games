/**
 * Synthetic J and Z movements for tests and the keyboard simulation.
 * The whole hand is carried along an ideal stroke: still, stroke, still.
 */
import type { Landmark, MotionLetter } from './hand';
import { makeHand, type FixturePose } from './hand-fixtures';

/** A point on a path, in hand sizes from where the stroke starts (y grows DOWN). */
export type PathPoint = { x: number; y: number };
export type MotionPath = readonly PathPoint[];

/** Down, then a hook to the side that curls back up a little. */
const J_PATH: MotionPath = [
  { x: 0, y: 0 },
  { x: 0, y: 1.1 },
  ...Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 1) / 8) * 150 * (Math.PI / 180);
    return { x: 0.4 - 0.4 * Math.cos(a), y: 1.1 + 0.4 * Math.sin(a) };
  }),
];
/**
 * Across, down at a slant, across. The first stroke goes to the signer's right,
 * which is left in the camera image (the on-screen preview is mirrored).
 */
const Z_PATH: MotionPath = [
  { x: 0, y: 0 },
  { x: -1.2, y: 0 },
  { x: 0, y: 1.2 },
  { x: -1.2, y: 1.2 },
];
export const MOTION_PATHS: Record<MotionLetter, MotionPath> = { J: J_PATH, Z: Z_PATH };

/** The point a fraction u (0..1) of the way along a path, by length. */
export function pointOnPath(path: MotionPath, u: number): PathPoint {
  const first = path[0] ?? { x: 0, y: 0 };
  const steps = path.slice(1).map((p, i) => {
    const from = path[i] ?? first;
    return { from, to: p, length: Math.hypot(p.x - from.x, p.y - from.y) };
  });
  let left = Math.min(1, Math.max(0, u)) * steps.reduce((sum, s) => sum + s.length, 0);
  for (const { from, to, length } of steps) {
    if (left <= length) {
      const k = length === 0 ? 0 : left / length;
      return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
    }
    left -= length;
  }
  return path[path.length - 1] ?? first;
}

export type MotionHandOptions = {
  /** Handshape. Default: the letter's own. */
  pose?: FixturePose;
  /** Path to follow. Default: the letter's own. */
  path?: MotionPath;
  /** Still time before the stroke, ms. Default 500. */
  leadMs?: number;
  /** Stroke time, ms. Default 900 (J) or 1400 (Z). */
  strokeMs?: number;
  /** Stroke size multiplier. Default 1. */
  size?: number;
  /** Tilts the stroke (not the hand), degrees clockwise. */
  tiltDeg?: number;
  /** Mirrors the hand and the stroke (a left hand). */
  mirror?: boolean;
  /** Hand size multiplier (closer to the camera). */
  handScale?: number;
  jitter?: number;
  seed?: number;
};

const PALM = 0.15;
const ASPECT = 4 / 3;

/** The simulated hand `t` ms after it appears. */
export function makeMotionHand(
  letter: MotionLetter,
  t: number,
  opts: MotionHandOptions = {},
): Landmark[] {
  const strokeMs = opts.strokeMs ?? (letter === 'J' ? 900 : 1400);
  const p = pointOnPath(opts.path ?? MOTION_PATHS[letter], (t - (opts.leadMs ?? 500)) / strokeMs);
  const a = ((opts.tiltDeg ?? 0) * Math.PI) / 180;
  const handScale = opts.handScale ?? 1;
  const unit = PALM * handScale * (opts.size ?? 1);
  const x = (p.x * Math.cos(a) - p.y * Math.sin(a)) * (opts.mirror ? -1 : 1);
  const y = p.x * Math.sin(a) + p.y * Math.cos(a);
  return makeHand(opts.pose ?? letter, {
    scale: handScale,
    mirror: opts.mirror,
    // Landmark x is a fraction of a 4:3 image's width, y of its height.
    translate: { x: (x * unit) / ASPECT, y: y * unit },
    jitter: opts.jitter,
    seed: opts.seed,
  });
}
