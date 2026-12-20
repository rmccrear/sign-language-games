/**
 * Motion letters: J and Z are movements, so no single frame shows them.
 *
 * The player holds the start handshape still for a moment ("arming"), draws
 * the letter in one go, and stops. We follow one fingertip (J: pinky, Z: index)
 * and score the shape of its path. There is no second pose to hold: J is the I
 * handshape and Z a pointing finger at both ends, so two poses would say
 * nothing about the movement.
 *
 * Every number in MOTION is a starting guess. No real J or Z recordings exist
 * yet; tune with takes from the Contribute screen (docs/calibration.md).
 */
import { CAMERA_ASPECT, trueShape } from './camera';
import { measureHand, scoreLetter } from './classify';
import { LM, type HandLandmarks, type Landmark, type MotionLetter } from './hand';

export const MOTION = {
  /** Camera width / height. x is multiplied by this so x and y share a unit. */
  aspect: CAMERA_ASPECT,
  /** Hold the start handshape still this long to arm. */
  armMs: 300,
  /** Handshape score needed on frames while arming. */
  armShape: 0.7,
  /** "Still": every tip position in the window is within this many hand sizes of the window's mean. */
  stillRadius: 0.15,
  /** Stricter, for ending a matching stroke: a slow stroke must not look like a stop. */
  settleRadius: 0.1,
  /** Strictest, for moving the armed position along with a drifting hand. */
  driftRadius: 0.08,
  /** The stroke starts when the tip is this far (hand sizes) from the armed position. */
  startDistance: 0.2,
  /** Shortest and longest stroke, from leaving the armed position to the last movement. */
  minMs: { J: 300, Z: 500 },
  maxMs: { J: 2000, Z: 3000 },
  /** Still this long ends the stroke if the path already reads as the letter. */
  settleMs: 200,
  /** Still this long ends the stroke even if it does not (a pause at a corner is shorter). */
  giveUpMs: 600,
  /** The hand may vanish this long at any point without losing the attempt. */
  dropoutMs: 250,
  /** Loose handshape check over the stroke: blur and turning the hand both lower scores. */
  strokeShape: 0.35,
  strokeShapeFraction: 0.4,
  /** A tip jump bigger than this (hand sizes) in less than glitchMs is a tracking glitch. */
  glitchDistance: 1.2,
  glitchMs: 100,
  /** Strokes with a smaller extent (hand sizes) are drift or repositioning, not an attempt. */
  minAttempt: 0.35,
} as const;

/** One fingertip position. x/y are raw landmark coordinates (0..1 of the image), for drawing the trail. */
export type TrailPoint = { x: number; y: number; t: number };

/**
 * idle: waiting for the start handshape. arming: handshape seen, must stay still.
 * ready: draw now. drawing: the stroke is under way. done: the letter was recognized.
 */
export type MotionPhase = 'idle' | 'arming' | 'ready' | 'drawing' | 'done';

export type MotionState = {
  letter: MotionLetter;
  phase: MotionPhase;
  /** Fingertip path: the recent still window before a stroke, then the stroke itself. */
  trail: readonly TrailPoint[];
  /** Coaching for the player, or null. After a missed stroke this says why, until the next stroke starts. */
  hint: string | null;
  /** Latest start-handshape score, 0..1 (0 when no hand). */
  shape: number;
  /** When the start handshape was last good (ms). */
  shapeSeen: number | null;
  /** When the current phase began (ms), null in idle. */
  since: number | null;
  /** Wrist to middle knuckle at arming, aspect-corrected: the length unit of the stroke. */
  handSize: number;
  /** Timestamp of the last frame with a hand. */
  lastSeen: number | null;
  /** Stroke length in ms once done, else 0. */
  strokeMs: number;
  /** Frames seen and frames with a good enough handshape during this stroke. */
  strokeFrames: number;
  strokeShapeFrames: number;
};

/** match: it is the letter. miss: a real attempt that is not (hint says why). ignore: the hand was only moving back or drifting. */
export type StrokeScore = { result: 'match' | 'miss' | 'ignore'; hint: string | null };

/** Timer slack: frame times are not exact multiples of the windows. */
const SLACK_MS = 5;

const TIP: Record<MotionLetter, number> = { J: LM.PINKY_TIP, Z: LM.INDEX_TIP };

export const MOTION_HINTS = {
  hook: 'Add the hook: curve to the side at the bottom',
  down: 'Start the J by moving straight down',
  strokes: 'A Z has three strokes: across, down at a slant, across',
  bigger: 'Draw it bigger',
  slower: 'Slow down a little so the camera can follow',
  stop: 'Stop at the end of the letter',
  lost: 'Keep your hand where the camera can see it',
  shape: {
    J: 'Keep only your pinky up while you draw',
    Z: 'Keep your index finger pointing while you draw',
  },
} as const;

export function initialMotion(letter: MotionLetter): MotionState {
  return {
    letter,
    phase: 'idle',
    trail: [],
    hint: null,
    shape: 0,
    shapeSeen: null,
    since: null,
    handSize: 0,
    lastSeen: null,
    strokeMs: 0,
    strokeFrames: 0,
    strokeShapeFrames: 0,
  };
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

/**
 * How well a hand shows the start handshape, 0..1. Z only asks for a pointing
 * index: D, X and G differ from it in the thumb, which a webcam sees badly, and
 * the movement decides anyway.
 */
export function motionShape(hand: HandLandmarks, letter: MotionLetter): number {
  if (letter === 'J') return scoreLetter(trueShape(hand), 'I').score;
  const { ratios } = measureHand(trueShape(hand));
  const folded = (ratio: number) => sigmoid((1.2 - ratio) / 0.04);
  return Math.min(
    sigmoid((ratios.index - 1.2) / 0.04),
    folded(ratios.middle),
    folded(ratios.ring),
    folded(ratios.pinky),
  );
}

// ----- path geometry (hand sizes, y grows DOWN) ------------------------------

type Point = { x: number; y: number };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const meanPoint = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

/** Ramer-Douglas-Peucker: the corners of a path, without its jitter. */
function simplify(points: readonly Point[], tolerance: number): Point[] {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || points.length < 3) return [...points];
  const chord = distance(first, last);
  let far = 0;
  let farthest = 0;
  points.forEach((p, i) => {
    const d =
      chord < 1e-6
        ? distance(p, first)
        : Math.abs((last.x - first.x) * (p.y - first.y) - (last.y - first.y) * (p.x - first.x)) / chord;
    if (d > farthest) {
      far = i;
      farthest = d;
    }
  });
  if (farthest <= tolerance) return [first, last];
  return [...simplify(points.slice(0, far + 1), tolerance).slice(0, -1), ...simplify(points.slice(far), tolerance)];
}

/** Where a path turns back in x, ignoring back-and-forth smaller than `slack`. Includes both ends. */
function xTurns(points: readonly Point[], slack: number): Point[] {
  const first = points[0];
  if (!first) return [];
  const turns: Point[] = [first];
  let extreme = first;
  let direction = 0;
  for (const p of points) {
    if (direction === 0) {
      if (Math.abs(p.x - first.x) >= slack) {
        direction = Math.sign(p.x - first.x);
        extreme = p;
      }
    } else if ((p.x - extreme.x) * direction >= 0) {
      extreme = p;
    } else if ((extreme.x - p.x) * direction >= slack) {
      turns.push(extreme);
      direction = -direction;
      extreme = p;
    }
  }
  if (direction !== 0) turns.push(extreme);
  return turns;
}

const DEGREES = 180 / Math.PI;

/** Down, then a curve to either side. */
function readsAsJ(points: readonly Point[]): StrokeScore {
  const corners = simplify(points, 0.12);
  const [a, b] = corners;
  if (!a || !b) return { result: 'miss', hint: MOTION_HINTS.hook };
  const fromDown = Math.abs(Math.atan2(b.x - a.x, b.y - a.y)) * DEGREES;
  if (fromDown > 55) return { result: 'miss', hint: MOTION_HINTS.down };

  let clockwise = 0;
  let counter = 0;
  for (let i = 2; i < corners.length; i++) {
    const p = corners[i - 2]!;
    const q = corners[i - 1]!;
    const r = corners[i]!;
    const u = { x: q.x - p.x, y: q.y - p.y };
    const v = { x: r.x - q.x, y: r.y - q.y };
    const turn = Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y) * DEGREES;
    if (turn > 0) clockwise += turn;
    else counter -= turn;
  }
  const turned = Math.max(clockwise, counter);
  const wobble = Math.min(clockwise, counter);

  // Sideways reach of the hook, measured across the first stroke so a tilted J counts.
  const length = Math.max(distance(a, b), 1e-6);
  const across = points.map((p) => ((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / length);
  const reach = Math.max(...across) - Math.min(...across);

  const ok = turned >= 50 && turned <= 230 && wobble < 35 && reach >= 0.2;
  return ok ? { result: 'match', hint: null } : { result: 'miss', hint: MOTION_HINTS.hook };
}

/** Three strokes: across, back down at a slant, across. Either way round. */
function readsAsZ(points: readonly Point[]): StrokeScore {
  const miss: StrokeScore = { result: 'miss', hint: MOTION_HINTS.strokes };
  const [a, b, c, d, extra] = xTurns(points, 0.25);
  if (!a || !b || !c || !d || extra) return miss;
  const flat = (p: Point, q: Point) => Math.abs(q.y - p.y) <= 0.9 * Math.abs(q.x - p.x);
  const wide = [distanceX(a, b), distanceX(b, c), distanceX(c, d)].every((dx) => dx >= 0.3);
  const ok = wide && flat(a, b) && flat(c, d) && c.y - b.y >= 0.3 && d.y - a.y >= 0.3;
  return ok ? { result: 'match', hint: null } : miss;
}
const distanceX = (p: Point, q: Point) => Math.abs(q.x - p.x);

/** Score a finished movement. Points are in hand sizes; mirrored letters (left hands) count. */
export function scoreStroke(letter: MotionLetter, points: readonly TrailPoint[]): StrokeScore {
  const ignore: StrokeScore = { result: 'ignore', hint: null };
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return ignore;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  if (Math.hypot(width, height) < MOTION.minAttempt) return ignore;

  // One straight movement up is the hand going back to start again.
  const straight = simplify(points, 0.2).length <= 2;
  if (straight && last.y - first.y < -0.3) return ignore;

  const tooSmall = letter === 'J' ? Math.max(...ys) - first.y < 0.55 && height >= width : width < 0.5 && height < 0.5;
  if (tooSmall) return { result: 'miss', hint: MOTION_HINTS.bigger };
  if (last.t - first.t < MOTION.minMs[letter]) return { result: 'miss', hint: MOTION_HINTS.slower };
  return letter === 'J' ? readsAsJ(points) : readsAsZ(points);
}

// ----- state machine ---------------------------------------------------------

/** A raw position in hand sizes. */
const toUnits = (p: TrailPoint, handSize: number): TrailPoint => ({
  x: (p.x * MOTION.aspect) / handSize,
  y: p.y / handSize,
  t: p.t,
});

/** The newest points covering `ms`, or null when the trail is shorter than that. */
function recent(trail: readonly TrailPoint[], ms: number): readonly TrailPoint[] | null {
  const end = trail[trail.length - 1];
  if (!end) return null;
  for (let i = trail.length - 1; i >= 0; i--) {
    if (end.t - trail[i]!.t >= ms - SLACK_MS) return trail.slice(i);
  }
  return null;
}

function isStill(points: readonly TrailPoint[], handSize: number, radius: number): boolean {
  const units = points.map((p) => toUnits(p, handSize));
  const center = meanPoint(units);
  return units.every((p) => distance(p, center) <= radius);
}

function sizeOf(hand: HandLandmarks): number {
  const wrist = hand[LM.WRIST] as Landmark;
  const knuckle = hand[LM.MIDDLE_MCP] as Landmark;
  return Math.max(Math.hypot((knuckle.x - wrist.x) * MOTION.aspect, knuckle.y - wrist.y), 1e-6);
}

/** Back to waiting for the start handshape; the last hint stays unless replaced. */
const toIdle = (s: MotionState, hint: string | null = s.hint): MotionState => ({
  ...initialMotion(s.letter),
  shape: s.shape,
  lastSeen: s.lastSeen,
  hint,
});

/** Feed one camera frame (null when no hand is visible). Pure. */
export function motionStep(
  prev: MotionState,
  frame: { hand: HandLandmarks | null; now: number },
): MotionState {
  const { hand, now } = frame;
  if (prev.phase === 'done') return prev;

  const lost = prev.lastSeen !== null && now - prev.lastSeen > MOTION.dropoutMs;
  const s = lost && prev.phase !== 'idle'
    ? toIdle(prev, prev.phase === 'drawing' ? MOTION_HINTS.lost : prev.hint)
    : prev;
  if (!hand) return { ...s, shape: 0 };

  const tip = hand[TIP[s.letter]] as Landmark;
  const point: TrailPoint = { x: tip.x, y: tip.y, t: now };
  const shape = motionShape(hand, s.letter);
  const goodShape = shape >= MOTION.armShape;
  const seen: MotionState = { ...s, shape, lastSeen: now, shapeSeen: goodShape ? now : s.shapeSeen };

  if (s.phase === 'idle') {
    if (!goodShape) return seen;
    return { ...seen, phase: 'arming', since: now, trail: [point], handSize: sizeOf(hand) };
  }

  const previous = s.trail[s.trail.length - 1];
  const glitch =
    previous !== undefined &&
    now - previous.t < MOTION.glitchMs &&
    distance(toUnits(point, s.handSize), toUnits(previous, s.handSize)) > MOTION.glitchDistance;
  if (glitch) return seen;

  if (s.phase === 'drawing') return drawStep(seen, point);

  if (!goodShape && now - (s.shapeSeen ?? now) > MOTION.dropoutMs && s.phase === 'arming') return toIdle(seen);

  if (s.phase === 'arming') {
    const handSize = s.handSize * 0.7 + sizeOf(hand) * 0.3;
    let trail: readonly TrailPoint[] = [...s.trail, point];
    while (trail.length > 1 && !isStill(trail, handSize, MOTION.stillRadius)) trail = trail.slice(1);
    const held = recent(trail, MOTION.armMs);
    if (held) return { ...seen, phase: 'ready', since: now, trail: held, handSize };
    return { ...seen, trail, handSize };
  }

  // ready: follow a drifting hand, or notice that the stroke has begun.
  const trail = [...s.trail, point];
  const held = recent(trail, MOTION.armMs);
  if (held && isStill(held, s.handSize, MOTION.driftRadius)) {
    if (!goodShape && now - (s.shapeSeen ?? now) > MOTION.dropoutMs) return toIdle(seen);
    return { ...seen, trail: held };
  }
  const started = trail[0]!.t;
  const armed = trail.filter((p) => p.t - started <= MOTION.armMs + SLACK_MS);
  const units = trail.map((p) => toUnits(p, s.handSize));
  const anchor = meanPoint(units.slice(0, armed.length));
  if (distance(units[units.length - 1]!, anchor) <= MOTION.startDistance) return { ...seen, trail };

  let lastStill = units.length - 1;
  while (lastStill > 0 && distance(units[lastStill]!, anchor) > MOTION.startDistance / 2) lastStill--;
  const origin: TrailPoint = {
    x: (anchor.x * s.handSize) / MOTION.aspect,
    y: anchor.y * s.handSize,
    t: trail[lastStill]!.t,
  };
  return {
    ...seen,
    phase: 'drawing',
    since: origin.t,
    trail: [origin, ...trail.slice(lastStill + 1)],
    strokeFrames: 1,
    strokeShapeFrames: shape >= MOTION.strokeShape ? 1 : 0,
  };
}

function drawStep(s: MotionState, point: TrailPoint): MotionState {
  const { letter, handSize } = s;
  const trail = [...s.trail, point];
  const next: MotionState = {
    ...s,
    trail,
    strokeFrames: s.strokeFrames + 1,
    strokeShapeFrames: s.strokeShapeFrames + (s.shape >= MOTION.strokeShape ? 1 : 0),
  };

  const settled = recent(trail, MOTION.settleMs);
  if (settled && isStill(settled, handSize, MOTION.settleRadius)) {
    const units = trail.map((p) => toUnits(p, handSize));
    const rest = meanPoint(units.slice(-settled.length));
    // Only the movement counts: cut the pause at the end down to its first point.
    let end = units.length - 1;
    while (end > 0 && distance(units[end - 1]!, rest) <= MOTION.settleRadius) end--;
    const strokeMs = units[end]!.t - units[0]!.t;
    const score = scoreStroke(letter, units.slice(0, end + 1));
    const goodShape = next.strokeShapeFrames / next.strokeFrames >= MOTION.strokeShapeFraction;
    if (score.result === 'match' && goodShape && strokeMs <= MOTION.maxMs[letter]) {
      return { ...next, phase: 'done', since: point.t, hint: null, strokeMs };
    }

    // Only moving back to the start: the hand is ready again once it has been still.
    const rearm = recent(trail, MOTION.armMs);
    if (score.result === 'ignore' && rearm && isStill(rearm, handSize, MOTION.stillRadius)) {
      return { ...toIdle(next), phase: 'ready', since: point.t, trail: rearm, handSize, shapeSeen: s.shapeSeen };
    }

    // Beginners pause at corners, so a path that is not the letter yet may go on.
    const stopped = recent(trail, MOTION.giveUpMs);
    if (stopped && isStill(stopped, handSize, MOTION.stillRadius)) {
      const reason = score.hint ?? (goodShape ? MOTION_HINTS.stop : MOTION_HINTS.shape[letter]);
      return toIdle(next, reason);
    }
  }

  if (point.t - (s.since ?? point.t) > MOTION.maxMs[letter] + MOTION.giveUpMs) return toIdle(next, MOTION_HINTS.stop);
  return next;
}
