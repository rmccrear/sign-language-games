import { describe, expect, test } from 'bun:test';
import { makeHand } from './hand-fixtures';
import type { FixturePose } from './hand-fixtures';
import { SIGN_LETTERS } from './hand';
import type { SignLetter } from './hand';
import { evaluateTakes } from './sample-eval';
import type { AnyLetter, SampleLabel, SampleTake } from './samples';

let nextSeed = 1;

/** Build a deterministic 10-frame take of `pose` hands labeled as `letter`. */
function makeTake(letter: AnyLetter, label: SampleLabel, pose: FixturePose): SampleTake {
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
      landmarks: makeHand(pose, { jitter: 0.003, seed: seed + i }),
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

  test("a good 'E' take made from 'open' hands: perLetter correct 0, confusion row 'E'", () => {
    const report = evaluateTakes([makeTake('E', 'good', 'open')]);

    expect(report.perLetter['E']).toEqual({ takes: 1, correct: 0, accuracy: 0 });
    const row = report.confusion['E'];
    expect(row).toBeDefined();
    expect(Object.values(row ?? {}).reduce((a, b) => a + b, 0)).toBe(1);
    // 'E' is outside SIGN_LETTERS, so no frame can hit it.
    expect(report.takes[0]?.frameHitRate).toBe(0);
    // 'open' hands do not match any supported letter, so no false accept either.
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

  test("a mistake take that predicts 'none' is not a false accept", () => {
    const report = evaluateTakes([makeTake('A', 'mistake', 'fist')]);

    expect(report.takes[0]?.predicted).toBe('none');
    expect(report.falseAccepts).toEqual([]);
  });

  test('confusion rows contain all 5 columns', () => {
    const report = evaluateTakes(GOOD_POSES.map(([l, p]) => makeTake(l, 'good', p)));
    const expectedCols = [...SIGN_LETTERS, 'none'].sort();

    for (const letter of SIGN_LETTERS) {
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
