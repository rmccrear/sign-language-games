/**
 * Deterministic synthetic hand fixtures for tests.
 *
 * Simple 2D-ish forward kinematics in image coordinates: x grows right,
 * y grows DOWN, z is relative depth (smaller = closer to the camera).
 *
 * The base hand is an upright RIGHT hand, palm facing the camera:
 *   - wrist near the bottom-center at (0.5, 0.8),
 *   - fingers pointing up (decreasing y),
 *   - palm size (wrist -> middle MCP distance) of 0.15 by default,
 *   - thumb on the viewer's left, pinky on the viewer's right.
 *
 * Each finger is a chain MCP -> PIP -> DIP -> TIP.  Per-joint flexion
 * rotates the chain out of the image plane toward the camera (-z), so a
 * ~90deg flexion per joint folds the fingertip back down beside the palm
 * in projection (tip ends up below its MCP and PIP).
 *
 * Transforms are applied about the wrist, in this order:
 *   scale -> rotate -> mirror -> translate -> seeded jitter (always last).
 */
import type { Landmark, SignLetter } from './hand';

export type FixturePose = SignLetter | 'open' | 'fist';

export type MakeHandOptions = {
  /** Uniform scale about the wrist. Default 1 (palm size 0.15). */
  scale?: number;
  /** In-plane rotation about the wrist, degrees (image coords, y down). */
  rotateDeg?: number;
  /** Translation applied after scale/rotate/mirror. */
  translate?: { x: number; y: number };
  /** Mirror x about the wrist (x -> 2 * wristX - x). */
  mirror?: boolean;
  /** Max absolute per-point jitter added to x and y, applied last. */
  jitter?: number;
  /** Seed for the mulberry32 PRNG used by jitter. */
  seed?: number;
};

// ----- fixed base geometry -------------------------------------------------

/** Default palm size: wrist -> middle MCP distance. */
const PALM = 0.15;
/** Resting wrist position: bottom-center of the image. */
const WRIST_X = 0.5;
const WRIST_Y = 0.8;

const DEG = Math.PI / 180;

type Vec2 = [number, number];
type Flex3 = [number, number, number];
type FingerKey = 'index' | 'middle' | 'ring' | 'pinky';

/** MCP positions in palm units, relative to the wrist (negative y = up). */
const FINGER_MCP: Record<FingerKey, Vec2> = {
  index: [-0.2, -0.92],
  middle: [0.0, -1.0], // exactly one palm size above the wrist
  ring: [0.17, -0.95],
  pinky: [0.33, -0.8],
};

/** Segment lengths (MCP->PIP, PIP->DIP, DIP->TIP) in palm units.
 *  Index is ~0.07 / 0.04 / 0.03 in image units at the default palm size. */
const FINGER_SEGS: Record<FingerKey, Flex3> = {
  index: [0.47, 0.27, 0.2],
  middle: [0.52, 0.31, 0.22],
  ring: [0.48, 0.29, 0.21],
  pinky: [0.38, 0.23, 0.17],
};

/** Thumb CMC in palm units relative to the wrist (thumb side = smaller x). */
const THUMB_CMC: Vec2 = [-0.18, -0.3];
/** Thumb segment lengths (CMC->MCP, MCP->IP, IP->TIP) in palm units. */
const THUMB_SEGS: Flex3 = [0.32, 0.26, 0.21];

type FingerSpec = {
  /** In-plane direction of PIP from MCP, degrees (0 = straight up,
   *  negative = toward the thumb side, positive = toward the pinky). */
  base: number;
  /** Flexion added at each joint (MCP, PIP, DIP), degrees. */
  flex: Flex3;
};

type PoseSpec = {
  fingers: Record<FingerKey, FingerSpec>;
  /** Absolute in-plane direction (CMC->MCP, MCP->IP, IP->TIP), degrees,
   *  same convention as FingerSpec.base. */
  thumb: Flex3;
  /** Optional per-segment z offsets for the thumb, in palm units
   *  (multiplied by PALM and accumulated along the chain like x/y).
   *  Defaults to 0 for every segment, so the thumb stays in-plane. */
  thumbZ?: Flex3;
  /** How the sign is naturally held: in-plane rotation applied before opts.
   *  Degrees clockwise from upright (H sideways, P and Q pointing down). */
  heldAt?: number;
};

/**
 * Pose definitions (all angles in degrees).
 *
 * A, C, T, Y and E thumbs (and T's finger flexion) were re-fit so their
 * measurements match real hands from the Mendeley ASL dataset
 * (docs/calibration.md), not just the rules that were written against them.
 * D, T and packs 4-7 were fit by random search until each passes its own
 * real-hand rule with a margin, so some joint angles look arbitrary.
 */
const POSES: Record<FixturePose, PoseSpec> = {
  /** A: four fingers fully curled (~90deg+ per joint, tips folded back
   *  below their MCPs beside the palm); thumb extended upward along the
   *  side of the index finger. */
  A: {
    fingers: {
      index: { base: -4, flex: [95, 95, 95] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [-30, -15, -15],
    thumbZ: [-0.3, -0.3, -0.3],
  },
  /** B: four fingers straight (0 flexion) and pressed together; thumb
   *  folded across the palm with its tip near the ring MCP. */
  B: {
    fingers: {
      index: { base: 4, flex: [0, 0, 0] },
      middle: { base: 0, flex: [0, 0, 0] },
      ring: { base: -4, flex: [0, 0, 0] },
      pinky: { base: -9, flex: [0, 0, 0] },
    },
    thumb: [0, 70, 60],
  },
  /** C: fingers moderately bent (~35-45deg per joint) forming a curve;
   *  thumb opposed with a clear ~0.6-palm-size gap from the index tip. */
  C: {
    fingers: {
      index: { base: -5, flex: [42, 38, 40] },
      middle: { base: 0, flex: [40, 40, 40] },
      ring: { base: 6, flex: [38, 42, 40] },
      pinky: { base: 13, flex: [36, 44, 42] },
    },
    thumb: [-30, -30, -60],
    thumbZ: [-0.3, -0.3, -0.3],
  },
  /** D: index straight; middle/ring/pinky curled; thumb tip touching the
   *  middle fingertip. */
  D: {
    fingers: {
      index: { base: -4, flex: [0, 3, 0] },
      middle: { base: -12, flex: [65, 56, 54] },
      ring: { base: 2, flex: [80, 60, 31] },
      pinky: { base: 16, flex: [45, 53, 38] },
    },
    thumb: [1, 85, -33],
    thumbZ: [-0.42, -0.12, -0.23],
  },
  /** O: all four fingers bent into a rounded O (~50-55deg per joint, a bit
   *  more than C) and the thumb curved in depth so its tip meets the index
   *  tip, closing the ring. */
  O: {
    fingers: {
      index: { base: -5, flex: [55, 55, 55] },
      middle: { base: 0, flex: [52, 52, 52] },
      ring: { base: 6, flex: [50, 54, 52] },
      pinky: { base: 13, flex: [48, 56, 54] },
    },
    thumb: [-20, 10, 40],
    thumbZ: [-0.25, -0.25, -0.2],
  },
  /** L: index straight up; middle/ring/pinky fully curled; thumb straight
   *  and pointing out to the thumb side, roughly perpendicular to the index. */
  L: {
    fingers: {
      index: { base: -4, flex: [2, 3, 2] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [-60, -80, -90],
  },
  /** I: pinky straight up; index/middle/ring fully curled; thumb folded
   *  across the curled fingers like the fist pose. */
  I: {
    fingers: {
      index: { base: -4, flex: [95, 95, 95] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 10, flex: [2, 2, 2] },
    },
    thumb: [5, 70, 55],
  },
  /** Y: pinky straight and angled out toward the pinky side; index/middle/
   *  ring fully curled; thumb straight and pointing out to the thumb side. */
  Y: {
    fingers: {
      index: { base: -4, flex: [95, 95, 95] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 20, flex: [0, 0, 0] },
    },
    thumb: [-60, -75, -75],
    thumbZ: [-0.3, -0.3, -0.3],
  },
  /** F: index bent (~60deg per joint) and the thumb tip touching the index
   *  tip; middle/ring/pinky straight and slightly spread. */
  F: {
    fingers: {
      index: { base: -4, flex: [60, 60, 60] },
      middle: { base: 0, flex: [2, 2, 2] },
      ring: { base: 7, flex: [2, 2, 2] },
      pinky: { base: 16, flex: [3, 2, 2] },
    },
    thumb: [-40, 0, 45],
    thumbZ: [-0.22, -0.22, -0.2],
  },
  /** G: index straight; middle/ring/pinky curled; thumb straight and
   *  parallel to the index alongside it on the thumb side, tip below the
   *  index tip. (Real G is held sideways; the finger geometry is this one.) */
  G: {
    fingers: {
      index: { base: -4, flex: [2, 3, 2] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [-20, -8, -4],
  },
  /** T: four fingers curled into a fist (~95deg per joint); thumb tucked
   *  BETWEEN the index and middle fingers, kept mostly vertical so its tip
   *  pokes up between their PIPs (close to the index PIP) instead of lying
   *  across the fingers. */
  T: {
    fingers: {
      index: { base: -2, flex: [110, 100, 80] },
      middle: { base: -5, flex: [110, 100, 80] },
      ring: { base: 5, flex: [110, 100, 80] },
      pinky: { base: 9, flex: [110, 63, 80] },
    },
    thumb: [-24, 11, 45],
    thumbZ: [-0.19, -0.31, -0.21],
  },
  /** S: the canonical ASL fist; four fingers fully curled (same angles as
   *  the fist pose) with the thumb wrapped ACROSS THE FRONT of the curled
   *  index and middle fingers — its tip ends near the middle PIP, in front
   *  of them (negative z). */
  S: {
    fingers: {
      index: { base: -4, flex: [95, 95, 95] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [0, 45, 25],
    thumbZ: [-0.2, -0.2, -0.2],
  },
  /** E: fingers bent tightly at the middle and end joints with the MCP only
   *  partly bent, so the fingertips curl down to rest on the thumb (not
   *  tucked as deeply into the palm as A/S); thumb folded flat across the
   *  palm LOW, under the fingertips, with its tip near the ring MCP. */
  E: {
    fingers: {
      index: { base: -4, flex: [40, 110, 70] },
      middle: { base: 0, flex: [40, 110, 70] },
      ring: { base: 5, flex: [40, 110, 70] },
      pinky: { base: 12, flex: [40, 110, 70] },
    },
    thumb: [60, 30, 0],
    thumbZ: [-0.1, -0.1, -0.1],
  },
  /** U: index and middle straight up, side by side; thumb over the folded fingers. */
  U: {
    fingers: {
      index: { base: 3, flex: [2, 2, 2] },
      middle: { base: 3, flex: [2, 2, 2] },
      ring: { base: 5, flex: [92, 95, 84] },
      pinky: { base: 13, flex: [95, 95, 95] },
    },
    thumb: [-4, 52, 54],
    thumbZ: [-0.32, -0.16, -0.22],
  },
  /** H: the U handshape held sideways. */
  H: {
    fingers: {
      index: { base: 4, flex: [2, 2, 2] },
      middle: { base: 1, flex: [2, 2, 2] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [5, 50, 45],
    thumbZ: [-0.2, -0.2, -0.14],
    heldAt: 85,
  },
  /** R: index and middle up and crossed (index tip past the middle tip). */
  R: {
    fingers: {
      index: { base: 14, flex: [2, 2, 2] },
      middle: { base: -5, flex: [2, 2, 2] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [5, 50, 45],
    thumbZ: [-0.2, -0.2, -0.2],
  },
  /** V: index and middle up and spread; thumb on the folded ring finger. */
  V: {
    fingers: {
      index: { base: -12, flex: [2, 2, 2] },
      middle: { base: 8, flex: [2, 2, 2] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [5, 50, 45],
    thumbZ: [-0.2, -0.2, -0.2],
  },
  /** K: like V, with the thumb up between the two fingers. */
  K: {
    fingers: {
      index: { base: -16, flex: [15, 0, 5] },
      middle: { base: -1, flex: [20, 0, 0] },
      ring: { base: -4, flex: [120, 94, 65] },
      pinky: { base: 10, flex: [99, 93, 94] },
    },
    thumb: [9, 6, 9],
    thumbZ: [-0.08, 0.07, -0.19],
  },
  /** P: K tipped over: index down and out, middle hanging, thumb on it. */
  P: {
    fingers: {
      index: { base: -4, flex: [2, 2, 2] },
      middle: { base: 8, flex: [50, 10, 5] },
      ring: { base: 5, flex: [80, 80, 60] },
      pinky: { base: 12, flex: [80, 80, 60] },
    },
    thumb: [0, 10, 10],
    thumbZ: [-0.2, -0.2, -0.2],
    heldAt: 125,
  },
  /** W: index, middle and ring up; thumb holds the pinky down. */
  W: {
    fingers: {
      index: { base: -10, flex: [2, 2, 2] },
      middle: { base: 0, flex: [2, 2, 2] },
      ring: { base: 10, flex: [2, 2, 2] },
      pinky: { base: 20, flex: [80, 70, 60] },
    },
    thumb: [10, 60, 60],
    thumbZ: [-0.2, -0.2, -0.2],
  },
  /** N: thumb behind two draped fingers; the ring finger folds in beside it. */
  N: {
    fingers: {
      index: { base: -16, flex: [120, 120, 4] },
      middle: { base: 10, flex: [110, 101, 0] },
      ring: { base: -5, flex: [120, 91, 0] },
      pinky: { base: 21, flex: [120, 87, 1] },
    },
    thumb: [2, 61, 110],
    thumbZ: [0.08, -0.36, -0.01],
  },
  /** M: thumb behind three draped fingers. */
  M: {
    fingers: {
      index: { base: -16, flex: [120, 120, 4] },
      middle: { base: -3, flex: [120, 67, 65] },
      ring: { base: 13, flex: [120, 82, 21] },
      pinky: { base: 21, flex: [120, 87, 1] },
    },
    thumb: [76, 15, 17],
    thumbZ: [0.1, 0.03, -0.15],
  },
  /** X: fist with the index raised and hooked. */
  X: {
    fingers: {
      index: { base: -5, flex: [3, 80, 70] },
      middle: { base: 0, flex: [95, 90, 92] },
      ring: { base: 4, flex: [95, 95, 93] },
      pinky: { base: 7, flex: [95, 90, 95] },
    },
    thumb: [5, 55, 57],
    thumbZ: [-0.31, -0.16, -0.12],
  },
  /** Q: the G handshape pointing down. */
  Q: {
    fingers: {
      index: { base: -1, flex: [5, 2, 2] },
      middle: { base: 0, flex: [64, 70, 45] },
      ring: { base: 4, flex: [80, 70, 53] },
      pinky: { base: 12, flex: [80, 60, 50] },
    },
    thumb: [-23, -7, -5],
    thumbZ: [0.08, 0.03, 0.04],
    heldAt: 165,
  },
  /** open: all fingers straight and spread; thumb spread out to the side. */
  open: {
    fingers: {
      index: { base: -14, flex: [3, 2, 2] },
      middle: { base: -4, flex: [2, 2, 2] },
      ring: { base: 7, flex: [2, 2, 2] },
      pinky: { base: 19, flex: [3, 2, 2] },
    },
    thumb: [-45, -40, -35],
  },
  /** J: the I handshape (the movement is in motion-fixtures.ts). */
  J: {
    fingers: {
      index: { base: -4, flex: [95, 95, 95] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 10, flex: [2, 2, 2] },
    },
    thumb: [5, 70, 55],
  },
  /** Z: index up, the other fingers in a fist with the thumb across them. */
  Z: {
    fingers: {
      index: { base: -4, flex: [2, 3, 2] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [0, 45, 25],
    thumbZ: [-0.2, -0.2, -0.2],
  },
  /** fist: all fingers curled with the thumb wrapped across the fingers. */
  fist: {
    fingers: {
      index: { base: -4, flex: [95, 95, 95] },
      middle: { base: 0, flex: [95, 95, 95] },
      ring: { base: 5, flex: [95, 95, 95] },
      pinky: { base: 12, flex: [95, 95, 95] },
    },
    thumb: [5, 70, 55],
  },
};

// ----- forward kinematics --------------------------------------------------

/**
 * Build one finger chain [MCP, PIP, DIP, TIP].
 *
 * With base angle b and cumulative flexion phi, each segment direction is
 *   (sin(b) * cos(phi), -cos(b) * cos(phi), -sin(phi))
 * i.e. flexion curls the finger toward the camera (-z); past 90deg the
 * projected direction folds back down toward the palm (+y).
 */
function fingerChain(mcpOffset: Vec2, spec: FingerSpec, segs: Flex3): Landmark[] {
  const b = spec.base * DEG;
  const sb = Math.sin(b);
  const cb = Math.cos(b);
  let x = WRIST_X + mcpOffset[0] * PALM;
  let y = WRIST_Y + mcpOffset[1] * PALM;
  let z = 0;
  const chain: Landmark[] = [{ x, y, z }];
  let phi = 0;
  for (let i = 0; i < 3; i++) {
    // Tuple indices are statically 0..2; assert for noUncheckedIndexedAccess.
    const flex = spec.flex[i] as number;
    const seg = segs[i] as number;
    phi += flex;
    const cphi = Math.cos(phi * DEG);
    const sphi = Math.sin(phi * DEG);
    const len = seg * PALM;
    x += sb * cphi * len;
    y += -cb * cphi * len;
    z += -sphi * len;
    chain.push({ x, y, z });
  }
  return chain;
}

/**
 * Build the thumb chain [CMC, MCP, IP, TIP] from absolute segment angles.
 * Optional per-segment z offsets (palm units) are accumulated along the
 * chain like x/y; they default to 0, keeping the thumb in-plane.
 */
function thumbChain(angles: Flex3, thumbZ?: Flex3): Landmark[] {
  let x = WRIST_X + THUMB_CMC[0] * PALM;
  let y = WRIST_Y + THUMB_CMC[1] * PALM;
  let z = 0;
  const chain: Landmark[] = [{ x, y, z }];
  for (let i = 0; i < 3; i++) {
    // Tuple indices are statically 0..2; assert for noUncheckedIndexedAccess.
    const a = (angles[i] as number) * DEG;
    const len = (THUMB_SEGS[i] as number) * PALM;
    x += Math.sin(a) * len;
    y += -Math.cos(a) * len;
    z += (thumbZ?.[i] ?? 0) * PALM;
    chain.push({ x, y, z });
  }
  return chain;
}

// ----- seeded PRNG (mulberry32) ---------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ----- public API ------------------------------------------------------------

/**
 * Generate a deterministic synthetic hand (21 landmarks, MediaPipe order)
 * for the given pose, then apply the requested transforms about the wrist:
 * scale -> rotate -> mirror -> translate -> seeded jitter (last).
 *
 * Base geometry: upright right hand, palm facing the camera, wrist at
 * (0.5, 0.8), palm size 0.15, fingers pointing up (decreasing y).
 */
export function makeHand(pose: FixturePose, opts: MakeHandOptions = {}): Landmark[] {
  const spec = POSES[pose];

  // MediaPipe order: wrist, thumb (CMC/MCP/IP/TIP), then index..pinky,
  // each as (MCP, PIP, DIP, TIP).
  const base: Landmark[] = [
    { x: WRIST_X, y: WRIST_Y, z: 0 },
    ...thumbChain(spec.thumb, spec.thumbZ),
    ...fingerChain(FINGER_MCP.index, spec.fingers.index, FINGER_SEGS.index),
    ...fingerChain(FINGER_MCP.middle, spec.fingers.middle, FINGER_SEGS.middle),
    ...fingerChain(FINGER_MCP.ring, spec.fingers.ring, FINGER_SEGS.ring),
    ...fingerChain(FINGER_MCP.pinky, spec.fingers.pinky, FINGER_SEGS.pinky),
  ];

  const scale = opts.scale ?? 1;
  const rotateDeg = (opts.rotateDeg ?? 0) + (spec.heldAt ?? 0);
  const mirror = opts.mirror ?? false;
  const tx = opts.translate?.x ?? 0;
  const ty = opts.translate?.y ?? 0;
  const jitter = opts.jitter ?? 0;

  const theta = rotateDeg * DEG;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  const hand: Landmark[] = base.map((p) => {
    // scale about the wrist
    let x = WRIST_X + (p.x - WRIST_X) * scale;
    let y = WRIST_Y + (p.y - WRIST_Y) * scale;
    const z = p.z * scale;
    // rotate about the wrist (image coords, y grows down)
    const dx = x - WRIST_X;
    const dy = y - WRIST_Y;
    x = WRIST_X + dx * cosT - dy * sinT;
    y = WRIST_Y + dx * sinT + dy * cosT;
    // mirror about the vertical line through the wrist
    if (mirror) x = 2 * WRIST_X - x;
    // translate
    x += tx;
    y += ty;
    return { x, y, z };
  });

  // seeded jitter, always applied last
  if (jitter > 0) {
    const rand = mulberry32(opts.seed ?? 12345);
    for (const p of hand) {
      p.x += (rand() * 2 - 1) * jitter;
      p.y += (rand() * 2 - 1) * jitter;
    }
  }

  return hand;
}
