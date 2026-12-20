/**
 * Hand-change gating for spelling.
 *
 * Why: while spelling, the game only grades the next letter. A player who
 * signed H, O, O and is still holding a slightly loose O can have that same
 * hand accepted as D. So after a letter is accepted, the next letter must not
 * count until the hand has really left the accepted sign.
 *
 * The limits come from real hands, not from the fixtures: the earlier rule
 * projected the movement onto the fixture-to-fixture direction and blocked
 * 12% of correct next signs (TH, SH and WH were blocked over 90% of the time)
 * because real hands do not move the way the fixtures do. Measuring the plain
 * 2D movement in palm sizes instead blocks well under 1% of correct next signs.
 *
 * Hands passed in must already be in true proportions (camera.ts trueShape):
 * the classifier's thresholds were tuned on square pictures, and the palm-size
 * normalisation below assumes x and y share one scale.
 */
import { scoreLetter } from './classify';
import { LETTER_FAMILY } from './context';
import {
  LM,
  MATCH_THRESHOLD,
  isMotionLetter,
  type HandLandmarks,
  type Landmark,
  type SignLetter,
} from './hand';

/** A hand that moved less than this, in hand sizes, is still the accepted sign. */
export const HAND_MOVE_MIN = 0.15;

/** The last accepted letter and the hand that was accepted for it. */
export type AcceptedSign = { letter: SignLetter; hand: HandLandmarks };

/** Below this a palm size counts as zero (a degenerate hand). */
const EPS = 1e-9;

const landmark = (hand: HandLandmarks, index: number): Landmark => {
  const point = hand[index];
  if (!point) throw new Error(`Hand is missing landmark ${index}`);
  return point;
};

type Point2 = { x: number; y: number };

/**
 * Every landmark's x and y relative to the wrist, divided by palm size (2D
 * wrist to middle MCP). Moving or scaling the whole hand cancels out; z is
 * dropped because it is noisy; rotation is kept on purpose, because it is a
 * real difference between signs (H is a turned U).
 */
const normalize = (hand: HandLandmarks): Point2[] => {
  const wrist = landmark(hand, LM.WRIST);
  const middleMcp = landmark(hand, LM.MIDDLE_MCP);
  const palm = Math.max(Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y), EPS);
  return hand.map((p) => ({ x: (p.x - wrist.x) / palm, y: (p.y - wrist.y) / palm }));
};

/**
 * Root mean square over the 21 landmarks of the 2D distance between the two
 * hands, after moving each wrist to 0,0 and dividing by palm size (2D wrist to
 * middle MCP, at least 1e-9). x and y only: z is noisy. Rotation counts as
 * movement (H is a turned U).
 */
export function handMovement(a: HandLandmarks, b: HandLandmarks): number {
  const na = normalize(a);
  const nb = normalize(b);
  const count = Math.min(na.length, nb.length);
  if (count === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < count; i++) {
    const pa = na[i];
    const pb = nb[i];
    if (!pa || !pb) throw new Error(`Hand is missing landmark ${i}`);
    const dx = pa.x - pb.x;
    const dy = pa.y - pb.y;
    sumSq += dx * dx + dy * dy;
  }
  return Math.sqrt(sumSq / count);
}

/**
 * True when `hand` is still the accepted sign, so it must not count as `next`.
 *
 * Two ways to still be the same sign: the hand barely moved (the player has
 * not started the next letter yet), or it still scores as the accepted letter
 * (a small wobble around the pose). Doubles and motion letters are never
 * blocked: a second O is the same handshape on purpose, and J/Z are drawn in
 * the air, so a still frame cannot tell them apart from what came before.
 *
 * Both inputs must be in true proportions (camera.ts trueShape).
 */
export function stillHolding(
  accepted: AcceptedSign,
  hand: HandLandmarks,
  next: SignLetter,
): boolean {
  if (next === accepted.letter) return false;
  if (isMotionLetter(next) || isMotionLetter(accepted.letter)) return false;
  // Look-alikes (U and R, S and E) can be a tiny movement apart, so waiting for
  // a bigger one would get the player stuck. They need no help here: grading
  // already accepts a letter only if it beats its own family, the old one too.
  if (LETTER_FAMILY[next] === LETTER_FAMILY[accepted.letter]) return false;
  // Plain movement first: it is the cheap, rotation-aware measure that the
  // real-hand data was tuned on. The score check is the safety net for a hand
  // that drifted in place without travelling a whole 0.15 hand size.
  if (handMovement(accepted.hand, hand) < HAND_MOVE_MIN) return true;
  return scoreLetter(hand, accepted.letter).score >= MATCH_THRESHOLD;
}
