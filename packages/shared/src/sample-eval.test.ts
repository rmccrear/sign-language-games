import { describe, expect, test } from 'bun:test';
import { asCameraSees, trueShape } from './camera';
import { makeHand } from './hand-fixtures';
import { makeMotionHand } from './motion-fixtures';
import type { FixturePose } from './hand-fixtures';
import { LM, SIGN_LETTERS } from './hand';
import type { SignLetter } from './hand';
import { evaluateTakes, takesToEvalLines } from './sample-eval';
import { rankLetters } from './classify';
import type { AnyLetter, SampleLabel, SampleTake } from './samples';

let nextSeed = 1;

/** Build a deterministic 10-frame take of `pose` hands labeled as `letter`. */
/**
 * A hand no letter accepts: the 'open' fixture with the fingers splayed wide and
 * the thumb pulled out. ('fist' now reads as E and 'open' sits on B's
 * threshold, since the classifier recognizes 13 letters.)
 */
function splayedHand(seed: number) {
  const hand = makeHand('open', { jitter: 0.003, seed }).map((p) => ({ ...p }));
  const fingers: [number[], number][] = [
    [[LM.INDEX_PIP, LM.INDEX_DIP, LM.INDEX_TIP], -1.6],
    [[LM.RING_PIP, LM.RING_DIP, LM.RING_TIP], 1.6],
    [[LM.PINKY_PIP, LM.PINKY_DIP, LM.PINKY_TIP], 3.2],
  ];
  for (const [joints, spread] of fingers) {
    joints.forEach((i, k) => {
      hand[i]!.x += spread * 0.06 * ((k + 2) / 4);
    });
  }
  [LM.THUMB_MCP, LM.THUMB_IP, LM.THUMB_TIP].forEach((i, k) => {
    hand[i]!.x -= 0.12 * ((k + 1) / 3);
  });
  return hand;
}

function makeTake(letter: AnyLetter, label: SampleLabel, pose: FixturePose | 'none'): SampleTake {
  const seed = nextSeed++;
  return {
    v: 1,
    letter,
    label,
    source: 'simulated',
    startedAt: '2024-01-01T00:00:00.000Z',
    frames: Array.from({ length: 10 }, (_, i) => ({
      t: i * 33,
      handedness: null,
      landmarks: asCameraSees(pose === 'none' ? splayedHand(seed + i) : makeHand(pose, { jitter: 0.003, seed: seed + i })),
      scores: [],
    })),
  };
}

/** Build a deterministic take with an explicit frame count. */
function makeTakeFrames(
  letter: AnyLetter,
  label: SampleLabel,
  pose: FixturePose,
  frameCount: number,
): SampleTake {
  const seed = nextSeed++;
  return {
    v: 1,
    letter,
    label,
    source: 'simulated',
    startedAt: '2024-01-01T00:00:00.000Z',
    frames: Array.from({ length: frameCount }, (_, i) => ({
      t: i * 33,
      handedness: null,
      landmarks: asCameraSees(makeHand(pose, { jitter: 0.003, seed: seed + i })),
      scores: [],
    })),
  };
}

const GOOD_POSES: readonly [SignLetter, FixturePose][] = [
  ['A', 'A'],
  ['B', 'B'],
  ['C', 'C'],
  ['D', 'D'],
];

describe('evaluateTakes', () => {
  test('good A/B/C/D takes are predicted correctly (accuracy 1)', () => {
    const report = evaluateTakes(GOOD_POSES.map(([l, p]) => makeTake(l, 'good', p)));

    expect(report.takes).toHaveLength(4);
    for (const ev of report.takes) {
      expect(ev.predicted as string).toBe(ev.letter);
      expect(ev.frameHitRate).toBe(1);
      expect(ev.meanTopScore).toBeGreaterThan(0);
    }
    for (const [letter] of GOOD_POSES) {
      expect(report.perLetter[letter]).toEqual({ takes: 1, correct: 1, accuracy: 1 });
      expect(report.confusion[letter]?.[letter]).toBe(1);
    }
    expect(report.falseAccepts).toEqual([]);
  });

  test("a good 'Z' take made from 'open' hands: perLetter correct 0, confusion row 'Z'", () => {
    const report = evaluateTakes([makeTake('Z', 'good', 'open')]);

    expect(report.perLetter['Z']).toEqual({ takes: 1, correct: 0, accuracy: 0 });
    const row = report.confusion['Z'];
    expect(row).toBeDefined();
    expect(Object.values(row ?? {}).reduce((a, b) => a + b, 0)).toBe(1);
    // A hand that never draws the letter cannot be a Z.
    expect(report.takes[0]?.frameHitRate).toBe(0);
    // Z is a supported letter, so a misread good take is an error in its
    // confusion row, not a false accept.
    expect(report.takes[0]?.predicted).not.toBe('Z');
    expect(report.falseAccepts).toEqual([]);
  });

  test('J and Z takes are judged by their movement', () => {
    const motionTake = (letter: 'J' | 'Z', label: SampleLabel, opts = {}): SampleTake => ({
      ...makeTake(letter, label, 'none'),
      frames: Array.from({ length: 100 }, (_, i) => ({
        t: i * 33,
        handedness: 'Right' as const,
        landmarks: makeMotionHand(letter, i * 33, opts),
        scores: [],
      })),
    });
    const still = { path: [{ x: 0, y: 0 }] };
    const report = evaluateTakes([
      motionTake('J', 'good'),
      motionTake('Z', 'good'),
      motionTake('J', 'good', still),
      motionTake('Z', 'mistake'),
    ]);
    expect(report.takes.map((t) => t.predicted)).toEqual(['J', 'Z', 'I', 'Z']);
    expect(report.takes.map((t) => t.frameHitRate)).toEqual([1, 1, 0, 1]);
    expect(report.perLetter['J']).toEqual({ takes: 2, correct: 1, accuracy: 0.5 });
    expect(report.falseAccepts).toEqual([{ letter: 'Z', label: 'mistake', predicted: 'Z' }]);
  });

  test("a good 'Z' take the classifier rejects (splayed hands) yields no false accept", () => {
    const report = evaluateTakes([makeTake('Z', 'good', 'none')]);

    expect(report.takes[0]?.predicted).toBe('none');
    expect(report.perLetter['Z']).toEqual({ takes: 1, correct: 0, accuracy: 0 });
    expect(report.takes[0]?.frameHitRate).toBe(0);
    expect(report.falseAccepts).toEqual([]);
  });

  test("a 'mistake' take for 'A' built from A hands is listed in falseAccepts", () => {
    const report = evaluateTakes([makeTake('A', 'mistake', 'A')]);

    expect(report.falseAccepts).toEqual([
      { letter: 'A', label: 'mistake', predicted: 'A' },
    ]);
    // 'mistake' takes never count towards confusion or perLetter.
    expect(report.confusion['A']).toBeUndefined();
    expect(report.perLetter['A']).toBeUndefined();
  });

  test("a 'not-sign' take that confirms a letter is a false accept, never a correct example", () => {
    const report = evaluateTakes([makeTake('A', 'not-sign', 'A')]);
    expect(report.falseAccepts).toEqual([{ letter: 'A', label: 'not-sign', predicted: 'A' }]);
    expect(report.perLetter.A).toBeUndefined();
  });

  test("not-sign takes stay out of letter eval lines and come out alone with notSignOnly", () => {
    const good = { ...makeTake('A', 'good', 'A'), id: 'good-take' };
    const neg = { ...makeTake('A', 'not-sign', 'none'), id: 'neg-take' };
    expect(takesToEvalLines([good, neg], { includeMistakes: true }).some((l) => l.file.startsWith('neg-take#'))).toBe(false);
    const only = takesToEvalLines([good, neg], { notSignOnly: true });
    expect(only.length).toBeGreaterThan(0);
    expect(only.every((l) => l.file.startsWith('neg-take#'))).toBe(true);
  });

  test("a mistake take that predicts 'none' is not a false accept", () => {
    expect(rankLetters(splayedHand(999))[0]!.score).toBeLessThan(0.7);
    const report = evaluateTakes([makeTake('A', 'mistake', 'none')]);

    expect(report.takes[0]?.predicted).toBe('none');
    expect(report.falseAccepts).toEqual([]);
  });

  test('confusion rows contain every SIGN_LETTERS column plus none', () => {
    const report = evaluateTakes(GOOD_POSES.map(([l, p]) => makeTake(l, 'good', p)));
    const expectedCols = [...SIGN_LETTERS, 'none'].sort();

    for (const [letter] of GOOD_POSES) {
      const row = report.confusion[letter];
      expect(row).toBeDefined();
      expect(Object.keys(row ?? {}).sort()).toEqual(expectedCols);
    }
  });

  test('empty input returns an empty report', () => {
    expect(evaluateTakes([])).toEqual({
      takes: [],
      confusion: {},
      perLetter: {},
      falseAccepts: [],
    });
  });
});

describe('takesToEvalLines', () => {
  test('mistake takes are excluded by default and included with includeMistakes', () => {
    const good: SampleTake & { id?: string } = { ...makeTake('A', 'good', 'A'), id: 'good-take' };
    const mistake: SampleTake & { id?: string } = { ...makeTake('A', 'mistake', 'A'), id: 'mistake-take' };

    const defaultLines = takesToEvalLines([good, mistake]);
    // 10 frames, every = 5 -> frame indices 0 and 5.
    expect(defaultLines).toHaveLength(2);
    expect(defaultLines.every((l) => l.file.startsWith('good-take#'))).toBe(true);

    const withMistakes = takesToEvalLines([good, mistake], { includeMistakes: true });
    expect(withMistakes).toHaveLength(4);
    expect(withMistakes.filter((l) => l.file.startsWith('mistake-take#'))).toHaveLength(2);
  });

  test('every=5 on a 12-frame take keeps frames 0, 5 and 10', () => {
    const take: SampleTake & { id?: string } = {
      ...makeTakeFrames('A', 'good', 'A', 12),
      id: 't12',
    };

    const lines = takesToEvalLines([take], { every: 5 });
    expect(lines.map((l) => l.file)).toEqual(['t12#0', 't12#5', 't12#10']);
  });

  test('every is clamped to an integer >= 1', () => {
    const take = makeTakeFrames('A', 'good', 'A', 12);

    expect(takesToEvalLines([take], { every: 0 })).toHaveLength(12);
    expect(takesToEvalLines([take], { every: -3 })).toHaveLength(12);
    expect(takesToEvalLines([take], { every: 2.9 })).toHaveLength(6);
    expect(takesToEvalLines([take], { every: 12, split: 'train' })[0]?.split).toBe('train');
  });

  test("source is the signerId (or 'anon'), plus ':sim' for simulated takes", () => {
    const simNoSigner = makeTake('A', 'good', 'A');
    const simLines = takesToEvalLines([simNoSigner], { every: 1 });
    expect(simLines).toHaveLength(10);
    expect(simLines.every((l) => l.source === 'anon:sim')).toBe(true);

    const camera: SampleTake = {
      ...makeTake('A', 'good', 'A'),
      source: 'camera',
      signerId: 'signer-123',
    };
    expect(takesToEvalLines([camera], { every: 1 })[0]?.source).toBe('signer-123');

    const simWithSigner: SampleTake = { ...makeTake('A', 'good', 'A'), signerId: 'signer-123' };
    expect(takesToEvalLines([simWithSigner], { every: 1 })[0]?.source).toBe('signer-123:sim');
  });

  test('file uses the take id when present, else `${signerId ?? anon}-${startedAt}`', () => {
    const withId: SampleTake & { id?: string } = { ...makeTake('A', 'good', 'A'), id: 'row-42' };
    expect(takesToEvalLines([withId], { every: 1 }).map((l) => l.file).slice(0, 2)).toEqual([
      'row-42#0',
      'row-42#1',
    ]);

    const withoutId = makeTake('A', 'good', 'A');
    expect(takesToEvalLines([withoutId], { every: 1 })[0]?.file).toBe(
      `anon-${withoutId.startedAt}#0`,
    );
  });

  test('each line carries 21 landmark triples, handedness, null score and the default split', () => {
    const take = makeTake('A', 'good', 'A');
    const lines = takesToEvalLines([take], { every: 1 });

    expect(lines).toHaveLength(10);
    for (const [i, line] of lines.entries()) {
      expect(line.landmarks).toHaveLength(21);
      for (const p of line.landmarks) {
        expect(p).toHaveLength(3);
        expect(p.every((v) => Number.isFinite(v))).toBe(true);
      }
      expect(line.letter).toBe('A');
      expect(line.split).toBe('contribute');
      expect(line.handedness).toBe('');
      expect(line.score).toBeNull();

      // Exported in true proportions, not as the 4:3 camera saw them.
      const src = trueShape(take.frames[i]!.landmarks)[0]!;
      expect(line.landmarks[0]).toEqual([src.x, src.y, src.z]);
    }
  });
});
