/**
 * Hand-change gating for spelling.
 *
 * Why: while spelling, the game only grades the next letter. A player who
 * signed H, O, O and is still holding a slightly loose O can have that same
 * hand accepted as D. So after a letter is accepted, the next letter must not
 * count until the hand has moved from the accepted pose toward the new
 * letter's pose.
 */
import { LM, isMotionLetter, type HandLandmarks, type Landmark, type SignLetter } from './hand';
import { makeHand } from './hand-fixtures';

/** How far from the accepted pose toward the next letter's pose a hand must have moved, 0..1. */
export const HAND_CHANGE_MIN = 0.4;

/** The last accepted letter and the hand that was accepted for it. */
export type AcceptedSign = { letter: SignLetter; hand: HandLandmarks };

/** Below this a squared length or a palm size counts as zero. */
const EPS = 1e-9;

/** Normalized (jitter-free) fixture vectors per letter, computed once. */
const normalizedFixtures = new Map<SignLetter, number[]>();

const landmark = (hand: HandLandmarks, index: number): Landmark => {
  const point = hand[index];
  if (!point) throw new Error(`Hand is missing landmark ${index}`);
  return point;
};

/**
 * Normalize a hand into a 42-number vector: every landmark's x and y relative
 * to the wrist, divided by palm size (2D wrist-to-middle-MCP distance).
 * Translation and scale cancel out; z is dropped (it is noisy). In-plane
 * rotation is kept on purpose: H and U differ by it.
 */
const normalizeHand = (hand: HandLandmarks, mirror: boolean): number[] => {
  const wrist = landmark(hand, LM.WRIST);
  const middleMcp = landmark(hand, LM.MIDDLE_MCP);
  const palmSize = Math.max(
    Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y),
    EPS,
  );
  const vector: number[] = [];
  for (const point of hand) {
    let x = (point.x - wrist.x) / palmSize;
    const y = (point.y - wrist.y) / palmSize;
    if (mirror) x = -x;
    vector.push(x, y);
  }
  return vector;
};

/** The normalized fixture for a letter (fixtures carry no jitter). */
const fixtureVector = (letter: SignLetter): number[] => {
  const cached = normalizedFixtures.get(letter);
  if (cached) return cached;
  const vector = normalizeHand(makeHand(letter), false);
  normalizedFixtures.set(letter, vector);
  return vector;
};

const dot = (a: readonly number[], b: readonly number[]): number => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i]! * b[i]!;
  }
  return sum;
};

const subtract = (a: readonly number[], b: readonly number[]): number[] => {
  const out: number[] = [];
  for (let i = 0; i < a.length; i++) {
    out.push(a[i]! - b[i]!);
  }
  return out;
};

const distanceSq = (a: readonly number[], b: readonly number[]): number => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const delta = a[i]! - b[i]!;
    sum += delta * delta;
  }
  return sum;
};

/**
 * True when the player's accepted hand is mirrored relative to the fixtures.
 * The fixtures are one handedness. Comparing the accepted hand with the
 * accepted letter's fixture under both mirrorings is equivalent to the
 * cross-product handedness test, but stays stable under jitter and scaling.
 * The decision uses the accepted hand only and is reused for both hands.
 */
const isMirrored = (accepted: AcceptedSign): boolean => {
  const fixture = fixtureVector(accepted.letter);
  const normal = normalizeHand(accepted.hand, false);
  const mirrored = normalizeHand(accepted.hand, true);
  return distanceSq(mirrored, fixture) < distanceSq(normal, fixture);
};

/**
 * 0 = still the accepted hand, 1 = changed as much as the two letters differ
 * (may be <0 or >1). Only the component of the change along the
 * fixture-to-fixture direction counts, so movement unrelated to the letter
 * change is ignored.
 */
export function handChange(accepted: AcceptedSign, hand: HandLandmarks, next: SignLetter): number {
  const mirror = isMirrored(accepted);
  const acceptedVector = normalizeHand(accepted.hand, mirror);
  const handVector = normalizeHand(hand, mirror);
  const direction = subtract(fixtureVector(next), fixtureVector(accepted.letter));
  const lengthSq = dot(direction, direction);
  if (lengthSq < EPS) return 1;
  return dot(subtract(handVector, acceptedVector), direction) / lengthSq;
}

/** True when `hand` has not really changed since `accepted`, so it must not count as `next`. */
export function stillHolding(accepted: AcceptedSign, hand: HandLandmarks, next: SignLetter): boolean {
  if (next === accepted.letter) return false;
  if (isMotionLetter(next) || isMotionLetter(accepted.letter)) return false;
  if (handChange(accepted, hand, next) >= HAND_CHANGE_MIN) return false;

  // Jitter can pull the projection below the threshold even for a real next
  // letter. If the hand is clearly closer to the next fixture than to the
  // accepted hand, it has moved and must not be treated as still holding.
  const mirror = isMirrored(accepted);
  const acceptedVector = normalizeHand(accepted.hand, mirror);
  const handVector = normalizeHand(hand, mirror);
  const nextVector = fixtureVector(next);
  if (distanceSq(handVector, nextVector) < distanceSq(handVector, acceptedVector)) return false;

  return true;
}
