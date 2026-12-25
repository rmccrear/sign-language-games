import { SIGN_LETTERS, type Landmark } from './hand';
import {
  ALL_LETTERS,
  DOMINANT_HANDS,
  SAMPLE_LABELS,
  SAMPLE_LIMITS,
  SAMPLE_SOURCES,
  SIGNER_FLUENCIES,
  type AnyLetter,
  type CompactFrame,
  type DominantHand,
  type FrameScore,
  type SampleFrame,
  type SampleLabel,
  type SampleSource,
  type SampleTake,
  type SignerFluency,
  type ValidateSampleTake,
} from './samples';

const HAND_POINT_COUNT = 21;
const MAX_FRAME_ERRORS = 10;
const MAX_STARTED_AT_LENGTH = 40;
const SIGNER_ID_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;
/** Control characters other than tab and line feed (notes are read in a terminal). */
const CONTROL_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isFiniteNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

const isOneOf = <T extends string>(v: unknown, allowed: readonly T[]): v is T =>
  typeof v === 'string' && allowed.some((a) => a === v);

function checkFrame(
  raw: unknown,
  index: number,
  prevT: number | null,
  errors: string[],
): SampleFrame | null {
  const path = `frames[${index}]`;
  if (!isPlainObject(raw)) {
    errors.push(`${path} must be an object`);
    return null;
  }

  let ok = true;

  let t: number | null = null;
  if (!isFiniteNumber(raw.t)) {
    errors.push(`${path}.t must be a finite number`);
    ok = false;
  } else if (raw.t < 0) {
    errors.push(`${path}.t must be >= 0`);
    ok = false;
  } else if (prevT !== null && raw.t < prevT) {
    errors.push(`${path}.t must be >= the previous frame's t`);
    ok = false;
  } else {
    t = raw.t;
  }

  let handedness: 'Left' | 'Right' | null = null;
  if (raw.handedness === 'Left' || raw.handedness === 'Right' || raw.handedness === null) {
    handedness = raw.handedness;
  } else {
    errors.push(`${path}.handedness must be 'Left', 'Right' or null`);
    ok = false;
  }

  let landmarks: Landmark[] | null = null;
  if (!Array.isArray(raw.landmarks)) {
    errors.push(`${path}.landmarks must be an array`);
    ok = false;
  } else {
    const rawPoints: readonly unknown[] = raw.landmarks;
    if (rawPoints.length !== HAND_POINT_COUNT) {
      errors.push(`${path}.landmarks must have 21 points`);
      ok = false;
    } else {
      const points: Landmark[] = [];
      let pointsOk = true;
      for (let j = 0; j < rawPoints.length; j++) {
        const p = `${path}.landmarks[${j}]`;
        const point = rawPoints[j];
        if (!isPlainObject(point)) {
          errors.push(`${p} must have finite numeric x, y and z`);
          pointsOk = false;
          continue;
        }
        const { x, y, z } = point;
        if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(z)) {
          errors.push(`${p} must have finite numeric x, y and z`);
          pointsOk = false;
          continue;
        }
        if (x < -1 || x > 2 || y < -1 || y > 2) {
          errors.push(`${p} x and y must be within [-1, 2]`);
          pointsOk = false;
          continue;
        }
        points.push({ x, y, z });
      }
      if (pointsOk) {
        landmarks = points;
      } else {
        ok = false;
      }
    }
  }

  let scores: FrameScore[] | null = null;
  if (!Array.isArray(raw.scores)) {
    errors.push(`${path}.scores must be an array`);
    ok = false;
  } else {
    const rawScores: readonly unknown[] = raw.scores;
    if (rawScores.length > SIGN_LETTERS.length) {
      errors.push(`${path}.scores must have at most ${SIGN_LETTERS.length} entries`);
      ok = false;
    } else {
      const parsedScores: FrameScore[] = [];
      let scoresOk = true;
      for (let j = 0; j < rawScores.length; j++) {
        const p = `${path}.scores[${j}]`;
        const entry = rawScores[j];
        if (!isPlainObject(entry)) {
          errors.push(`${p} must be an object`);
          scoresOk = false;
          continue;
        }
        const { letter, score } = entry;
        if (!isOneOf(letter, SIGN_LETTERS)) {
          errors.push(`${p}.letter must be one of ${SIGN_LETTERS.join(', ')}`);
          scoresOk = false;
          continue;
        }
        if (!isFiniteNumber(score) || score < 0 || score > 1) {
          errors.push(`${p}.score must be a finite number in [0, 1]`);
          scoresOk = false;
          continue;
        }
        parsedScores.push({ letter, score });
      }
      if (scoresOk) {
        scores = parsedScores;
      } else {
        ok = false;
      }
    }
  }

  if (!ok || t === null || landmarks === null || scores === null) return null;
  return { t, handedness, landmarks, scores };
}

export const validateSampleTake: ValidateSampleTake = (input: unknown) => {
  const errors: string[] = [];
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['input must be a plain object'] };
  }

  if (input.v !== 1) errors.push('v must be 1');

  let letter: AnyLetter | null = null;
  if (isOneOf(input.letter, ALL_LETTERS)) {
    letter = input.letter;
  } else {
    errors.push('letter must be A-Z');
  }

  let label: SampleLabel | null = null;
  if (isOneOf(input.label, SAMPLE_LABELS)) {
    label = input.label;
  } else {
    errors.push(`label must be one of ${SAMPLE_LABELS.join(', ')}`);
  }

  let source: SampleSource | null = null;
  if (isOneOf(input.source, SAMPLE_SOURCES)) {
    source = input.source;
  } else {
    errors.push(`source must be one of ${SAMPLE_SOURCES.join(', ')}`);
  }

  let startedAt: string | null = null;
  if (typeof input.startedAt !== 'string') {
    errors.push('startedAt must be a string');
  } else if (input.startedAt.length > MAX_STARTED_AT_LENGTH) {
    errors.push(`startedAt must be at most ${MAX_STARTED_AT_LENGTH} characters`);
  } else if (Number.isNaN(Date.parse(input.startedAt))) {
    errors.push('startedAt must be a valid date');
  } else {
    startedAt = input.startedAt;
  }

  let signerId: string | null = null;
  if (input.signerId !== undefined) {
    if (typeof input.signerId === 'string' && SIGNER_ID_PATTERN.test(input.signerId)) {
      signerId = input.signerId;
    } else {
      errors.push('signerId must be 4-64 characters of A-Z, a-z, 0-9, _ or -');
    }
  }

  let fluency: SignerFluency | null = null;
  if (input.fluency !== undefined) {
    if (isOneOf(input.fluency, SIGNER_FLUENCIES)) {
      fluency = input.fluency;
    } else {
      errors.push(`fluency must be one of ${SIGNER_FLUENCIES.join(', ')}`);
    }
  }

  let dominantHand: DominantHand | null = null;
  if (input.dominantHand !== undefined) {
    if (isOneOf(input.dominantHand, DOMINANT_HANDS)) {
      dominantHand = input.dominantHand;
    } else {
      errors.push(`dominantHand must be one of ${DOMINANT_HANDS.join(', ')}`);
    }
  }

  let note: string | null = null;
  if (input.note !== undefined) {
    if (typeof input.note !== 'string') {
      errors.push('note must be a string');
    } else if (input.note.length > SAMPLE_LIMITS.maxNote) {
      errors.push(`note must be at most ${SAMPLE_LIMITS.maxNote} characters`);
    } else if (CONTROL_CHARS.test(input.note)) {
      errors.push('note must not contain control characters');
    } else {
      note = input.note;
    }
  }

  let frames: SampleFrame[] | null = null;
  if (!Array.isArray(input.frames)) {
    errors.push('frames must be an array');
  } else {
    const rawFrames: readonly unknown[] = input.frames;
    let lengthOk = true;
    if (rawFrames.length < SAMPLE_LIMITS.minFrames) {
      errors.push(`frames must have at least ${SAMPLE_LIMITS.minFrames} frames`);
      lengthOk = false;
    }
    if (rawFrames.length > SAMPLE_LIMITS.maxFrames) {
      errors.push(`frames must have at most ${SAMPLE_LIMITS.maxFrames} frames`);
      lengthOk = false;
    }

    const parsedFrames: SampleFrame[] = [];
    let prevT: number | null = null;
    let frameErrors = 0;
    let stopped = false;
    for (let i = 0; i < rawFrames.length; i++) {
      if (frameErrors >= MAX_FRAME_ERRORS) {
        errors.push('too many frame errors');
        stopped = true;
        break;
      }
      const before = errors.length;
      const frame = checkFrame(rawFrames[i], i, prevT, errors);
      frameErrors += errors.length - before;
      if (frame !== null) {
        parsedFrames.push(frame);
        prevT = frame.t;
      }
    }

    if (lengthOk && !stopped && parsedFrames.length === rawFrames.length) {
      frames = parsedFrames;
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  if (
    letter === null ||
    label === null ||
    source === null ||
    startedAt === null ||
    frames === null
  ) {
    return { ok: false, errors: ['invalid take'] };
  }

  const take: SampleTake = {
    v: 1,
    letter,
    label,
    source,
    startedAt,
    frames,
  };
  if (signerId !== null) take.signerId = signerId;
  if (fluency !== null) take.fluency = fluency;
  if (dominantHand !== null) take.dominantHand = dominantHand;
  if (note !== null) take.note = note;
  return { ok: true, take };
};

const COORD_SCALE = 10 ** SAMPLE_LIMITS.decimals;
const roundCoord = (v: number): number => Math.round(v * COORD_SCALE) / COORD_SCALE;

export const compactFrame: CompactFrame = (frame) => ({
  t: Math.round(frame.t),
  handedness: frame.handedness,
  landmarks: frame.landmarks.map((p) => ({
    x: roundCoord(p.x),
    y: roundCoord(p.y),
    z: roundCoord(p.z),
  })),
  scores: frame.scores.map((s) => ({ letter: s.letter, score: roundCoord(s.score) })),
});
