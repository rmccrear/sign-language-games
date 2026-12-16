import { describe, expect, test } from 'bun:test';
import { rankLetters } from './classify';
import { makeHand, type FixturePose } from './hand-fixtures';
import {
  SAMPLE_LIMITS,
  type AnyLetter,
  type FrameScore,
  type SampleFrame,
  type SampleTake,
} from './samples';
import { compactFrame, validateSampleTake } from './sample-validate';

function frameAt(i: number, pose: FixturePose = 'A'): SampleFrame {
  const landmarks = makeHand(pose, { jitter: 0.001, seed: i + 1 });
  const scores: FrameScore[] = rankLetters(landmarks).map(({ letter, score }) => ({ letter, score }));
  return { t: i * 100, handedness: 'Right', landmarks, scores };
}

function validTake(letter: AnyLetter = 'A'): SampleTake {
  return {
    v: 1,
    letter,
    label: 'good',
    source: 'simulated',
    startedAt: '2025-06-01T12:00:00.000Z',
    signerId: 'abc_123',
    fluency: 'fluent',
    dominantHand: 'right',
    note: 'clean take',
    frames: Array.from({ length: 10 }, (_, i) => frameAt(i)),
  };
}

function expectFails(input: unknown, ...needles: string[]): void {
  const res = validateSampleTake(input);
  expect(res.ok).toBe(false);
  if (!res.ok) {
    for (const needle of needles) {
      expect(res.errors.some((e) => e.includes(needle))).toBe(true);
    }
  }
}

function mapFrame(t: SampleTake, i: number, fn: (f: SampleFrame) => unknown): unknown {
  return {
    ...t,
    frames: t.frames.map((f, j) => (j === i ? fn(f) : f)),
  };
}

describe('validateSampleTake', () => {
  test('valid take passes, keeps optional keys, drops unknown keys at every level', () => {
    const base = validTake();
    const input: unknown = {
      ...base,
      junkTop: true,
      frames: base.frames.map((f, i) =>
        i === 0
          ? {
              ...f,
              junkFrame: 1,
              landmarks: f.landmarks.map((p, j) => (j === 0 ? { ...p, w: 9 } : p)),
              scores: f.scores.map((s, k) => (k === 0 ? { ...s, hints: ['x'], junk: 1 } : s)),
            }
          : f,
      ),
    };
    const res = validateSampleTake(input);
    expect(res.ok).toBe(true);
    if (!res.ok) throw new Error('expected success');
    expect(res.take.signerId).toBe('abc_123');
    expect(res.take.fluency).toBe('fluent');
    expect(res.take.dominantHand).toBe('right');
    expect(res.take.note).toBe('clean take');
    expect('junkTop' in res.take).toBe(false);
    const f0 = res.take.frames[0]!;
    expect('junkFrame' in f0).toBe(false);
    const src = base.frames[0]!;
    expect(f0.landmarks[0]).toEqual({
      x: src.landmarks[0]!.x,
      y: src.landmarks[0]!.y,
      z: src.landmarks[0]!.z,
    });
    expect(f0.scores[0]).toEqual({ letter: src.scores[0]!.letter, score: src.scores[0]!.score });
  });

  test('optional keys that are undefined are omitted', () => {
    const base = validTake();
    const input: unknown = {
      v: 1,
      letter: 'A',
      label: 'good',
      source: 'simulated',
      startedAt: base.startedAt,
      signerId: undefined,
      note: undefined,
      frames: base.frames,
    };
    const res = validateSampleTake(input);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect('signerId' in res.take).toBe(false);
      expect('note' in res.take).toBe(false);
      expect('fluency' in res.take).toBe(false);
    }
  });

  test("letter 'Z' (unsupported by classifier) passes", () => {
    const res = validateSampleTake(validTake('Z'));
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.take.letter).toBe('Z');
  });

  test('20 landmark points fails', () => {
    const base = validTake();
    expectFails(
      mapFrame(base, 0, (f) => ({ ...f, landmarks: f.landmarks.slice(0, 20) })),
      'frames[0].landmarks',
    );
  });

  test('NaN coordinate fails', () => {
    const base = validTake();
    expectFails(
      mapFrame(base, 2, (f) => ({
        ...f,
        landmarks: f.landmarks.map((p, j) => (j === 3 ? { ...p, y: Number.NaN } : p)),
      })),
      'frames[2].landmarks[3]',
    );
  });

  test('too few frames fails', () => {
    const base = validTake();
    expectFails({ ...base, frames: base.frames.slice(0, SAMPLE_LIMITS.minFrames - 1) }, 'frames');
  });

  test('too many frames fails', () => {
    const base = validTake();
    const many = Array.from({ length: SAMPLE_LIMITS.maxFrames + 1 }, (_, i) => ({
      ...frameAt(i % 10),
      t: i * 10,
    }));
    expectFails({ ...base, frames: many }, 'frames');
  });

  test('decreasing t fails', () => {
    const base = validTake();
    expectFails(mapFrame(base, 3, (f) => ({ ...f, t: 0 })), 'frames[3].t');
  });

  test('bad signerId fails', () => {
    expectFails({ ...validTake(), signerId: 'ab!' }, 'signerId');
  });

  test('note too long fails', () => {
    expectFails({ ...validTake(), note: 'x'.repeat(SAMPLE_LIMITS.maxNote + 1) }, 'note');
  });

  test('non-object input fails without throwing', () => {
    for (const bad of [null, undefined, 'nope', 42, [1, 2, 3]]) {
      let res: ReturnType<typeof validateSampleTake> | undefined;
      expect(() => {
        res = validateSampleTake(bad);
      }).not.toThrow();
      expect(res?.ok).toBe(false);
    }
  });

  test('stops after 10 frame errors', () => {
    const base = validTake();
    const input: unknown = {
      ...base,
      frames: base.frames.map((f) => ({ ...f, landmarks: f.landmarks.slice(0, 1), scores: 'nope' })),
    };
    const res = validateSampleTake(input);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors).toContain('too many frame errors');
  });
});

describe('compactFrame', () => {
  test('rounds coordinates and does not mutate the input', () => {
    const frame: SampleFrame = {
      t: 1234.5678,
      handedness: 'Right',
      landmarks: makeHand('A').map((p, i) =>
        i === 0 ? { x: 0.123456, y: 0.654321, z: -0.034567 } : { x: p.x, y: p.y, z: p.z },
      ),
      scores: [{ letter: 'A', score: 0.987654 }],
    };
    const before = structuredClone(frame);
    const out = compactFrame(frame);
    expect(out).not.toBe(frame);
    expect(out.t).toBe(1235);
    expect(out.handedness).toBe('Right');
    const p0 = out.landmarks[0]!;
    expect(p0.x).toBeCloseTo(0.12346, 10);
    expect(p0.y).toBeCloseTo(0.65432, 10);
    expect(p0.z).toBeCloseTo(-0.03457, 10);
    expect(out.scores[0]!.score).toBeCloseTo(0.98765, 10);
    const p1src = frame.landmarks[1]!;
    expect(out.landmarks[1]!.x).toBeCloseTo(Math.round(p1src.x * 1e5) / 1e5, 10);
    expect(out.landmarks[1]!.y).toBeCloseTo(Math.round(p1src.y * 1e5) / 1e5, 10);
    expect(out.landmarks[1]!.z).toBeCloseTo(Math.round(p1src.z * 1e5) / 1e5, 10);
    expect(frame).toEqual(before);
  });
});

describe("validateSampleTake: 'not-sign' label", () => {
  test("accepts a 'not-sign' take and rejects unknown labels", () => {
    expect(validateSampleTake({ ...validTake('C'), label: 'not-sign' }).ok).toBe(true);
    expectFails({ ...validTake('C'), label: 'relaxed' }, 'label must be one of');
  });
});
