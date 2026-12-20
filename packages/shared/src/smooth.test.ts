import { expect, test } from 'bun:test';
import type { LetterScore, SignLetter } from './hand';
import { createScoreSmoother } from './smooth';

function frame(
  scores: Partial<Record<SignLetter, number>>,
  hints: Partial<Record<SignLetter, string[]>> = {},
): LetterScore[] {
  const out: LetterScore[] = [];
  for (const [letter, score] of Object.entries(scores)) {
    if (score == null) continue;
    const key = letter as SignLetter;
    out.push({ letter: key, score, hints: hints[key] ?? [] });
  }
  return out;
}

function scoreOf(list: LetterScore[], letter: SignLetter): number {
  const found = list.find((s) => s.letter === letter);
  if (!found) throw new Error(`no smoothed score for ${letter}`);
  return found.score;
}

function lettersOf(list: LetterScore[]): SignLetter[] {
  return list.map((s) => s.letter);
}

test('steady input converges to the observed score', () => {
  const smoother = createScoreSmoother();

  // The first observation seeds the smoothed value.
  let out = smoother.update(frame({ A: 0.2 }), 0);
  expect(scoreOf(out, 'A')).toBeCloseTo(0.2, 5);

  // Repeated frames at 0.9 pull the average up towards 0.9.
  let now = 33;
  for (let i = 0; i < 30; i++) {
    out = smoother.update(frame({ A: 0.9 }), now);
    now += 33;
  }
  const converged = scoreOf(out, 'A');
  expect(converged).toBeCloseTo(0.9, 3);
  expect(converged).toBeLessThanOrEqual(0.9 + 1e-9);
});

test('a single-frame dip is damped', () => {
  const smoother = createScoreSmoother();
  let now = 0;
  let out: LetterScore[] = [];

  for (let i = 0; i < 5; i++) {
    out = smoother.update(frame({ A: 0.8 }), now);
    now += 33;
  }
  expect(scoreOf(out, 'A')).toBeCloseTo(0.8, 5);

  // One bad frame at 0.4: 0.45 * 0.4 + 0.55 * 0.8 = 0.62.
  out = smoother.update(frame({ A: 0.4 }), now);
  now += 33;
  const dip = scoreOf(out, 'A');
  expect(dip).toBeCloseTo(0.62, 5);
  expect(dip).toBeGreaterThan(0.55);

  // Back to 0.8: recovers above the match threshold right away.
  out = smoother.update(frame({ A: 0.8 }), now);
  expect(scoreOf(out, 'A')).toBeCloseTo(0.45 * 0.8 + 0.55 * 0.62, 5);
  expect(scoreOf(out, 'A')).toBeGreaterThan(0.69);
});

test('null scores (no hand) decay towards zero', () => {
  const smoother = createScoreSmoother();
  let out = smoother.update(frame({ A: 0.8, B: 0.6 }), 0);
  expect(lettersOf(out)).toEqual(['A', 'B']);

  const decays: number[] = [];
  for (let i = 1; i <= 4; i++) {
    out = smoother.update(null, i * 33);
    decays.push(scoreOf(out, 'A'));
  }

  expect(decays[0]).toBeCloseTo(0.4, 5);
  expect(decays[1]).toBeCloseTo(0.2, 5);
  expect(decays[2]).toBeCloseTo(0.1, 5);
  expect(decays[3]).toBeLessThan(0.1);

  // Still sorted descending after decaying.
  expect(lettersOf(out)).toEqual(['A', 'B']);
});

test('returns smoothed scores sorted descending', () => {
  const smoother = createScoreSmoother();
  const out = smoother.update(frame({ A: 0.2, B: 0.8, C: 0.5, D: 0.65 }), 0);
  expect(lettersOf(out)).toEqual(['B', 'D', 'C', 'A']);
  for (let i = 1; i < out.length; i++) {
    const prev = out[i - 1];
    const curr = out[i];
    if (!prev || !curr) throw new Error('unexpected gap in sorted output');
    expect(prev.score).toBeGreaterThanOrEqual(curr.score);
  }
});

test('reset clears smoothed state', () => {
  const smoother = createScoreSmoother();
  smoother.update(frame({ A: 0.9 }), 0);
  smoother.reset();

  expect(smoother.update(null, 33)).toEqual([]);

  // A fresh observation after reset is not blended with the old value.
  const out = smoother.update(frame({ A: 0.2 }), 66);
  expect(out).toHaveLength(1);
  expect(scoreOf(out, 'A')).toBeCloseTo(0.2, 5);
});

test('hints come from the latest frame', () => {
  const smoother = createScoreSmoother();
  smoother.update(
    [{ letter: 'A', score: 0.8, hints: ['curl your index finger'] }],
    0,
  );
  const out = smoother.update([{ letter: 'A', score: 0.8, hints: [] }], 33);
  const first = out[0];
  if (!first) throw new Error('expected one smoothed score');
  expect(first.hints).toEqual([]);
});

test('custom alpha and decayPerMissMs are honored', () => {
  const smoother = createScoreSmoother({ alpha: 0.5, decayPerMissMs: 100 });
  smoother.update(frame({ A: 0.8 }), 0);

  let out = smoother.update(frame({ A: 0.4 }), 10);
  expect(scoreOf(out, 'A')).toBeCloseTo(0.6, 5);

  // 200ms with no hand: 0.5 ** (200 / 100) = 0.25 decay.
  out = smoother.update(null, 210);
  expect(scoreOf(out, 'A')).toBeCloseTo(0.15, 5);
});

test('a letter that is no longer graded is forgotten at once', () => {
  const smoother = createScoreSmoother();
  smoother.update([{ letter: 'L', score: 0.95, hints: [] }], 0);
  const next = smoother.update([{ letter: 'O', score: 0.2, hints: [] }], 33);
  expect(next.map((s) => s.letter)).toEqual(['O']);
});
