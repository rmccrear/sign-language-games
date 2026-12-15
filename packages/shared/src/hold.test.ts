import { expect, test } from 'bun:test';
import { HOLD_MS, MATCH_THRESHOLD } from './hand';
import { holdStep, initialHold } from './hold';

test('steady hold confirms at holdMs', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(0);
  expect(state.progress).toBe(0);
  expect(state.confirmed).toBeNull();

  state = holdStep(state, { letter: 'A', score: 0.9, now: HOLD_MS / 2 });
  expect(state.progress).toBeCloseTo(0.5, 5);
  expect(state.confirmed).toBeNull();

  state = holdStep(state, { letter: 'A', score: 0.9, now: HOLD_MS });
  expect(state.progress).toBe(1);
  expect(state.confirmed).toBe('A');

  state = holdStep(state, { letter: 'A', score: 0.9, now: HOLD_MS + 100 });
  expect(state.progress).toBe(1);
  expect(state.confirmed).toBe('A');
});

test('switching letters resets progress and confirmed', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });
  state = holdStep(state, { letter: 'A', score: 0.9, now: 300 });
  expect(state.progress).toBeCloseTo(0.5, 5);

  state = holdStep(state, { letter: 'B', score: 0.9, now: 300 });
  expect(state.letter).toBe('B');
  expect(state.since).toBe(300);
  expect(state.progress).toBe(0);
  expect(state.confirmed).toBeNull();

  state = holdStep(state, { letter: 'B', score: 0.9, now: 300 + HOLD_MS });
  expect(state.progress).toBe(1);
  expect(state.confirmed).toBe('B');

  // Switching after confirmation clears confirmed immediately.
  state = holdStep(state, { letter: 'C', score: 0.9, now: 300 + HOLD_MS + 10 });
  expect(state.letter).toBe('C');
  expect(state.confirmed).toBeNull();
});

test('dropout within grace keeps progress', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });
  state = holdStep(state, { letter: 'A', score: 0.9, now: 300 });
  expect(state.progress).toBeCloseTo(0.5, 5);

  state = holdStep(state, { letter: null, score: 0, now: 350 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(0);
  expect(state.progress).toBeCloseTo(0.5, 5);
  expect(state.confirmed).toBeNull();

  state = holdStep(state, { letter: 'A', score: 0.9, now: 400 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(0);
  expect(state.progress).toBeCloseTo(400 / HOLD_MS, 5);
});

test('dropout beyond grace resets, including confirmed', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });
  state = holdStep(state, { letter: 'A', score: 0.9, now: HOLD_MS });
  expect(state.confirmed).toBe('A');

  // 100ms dropout is within grace: confirmed is preserved.
  state = holdStep(state, { letter: null, score: 0, now: HOLD_MS + 100 });
  expect(state.letter).toBe('A');
  expect(state.confirmed).toBe('A');
  expect(state.progress).toBe(1);

  // More than grace since the last actual match: reset.
  state = holdStep(state, { letter: null, score: 0, now: HOLD_MS + 200 });
  expect(state.letter).toBeNull();
  expect(state.since).toBeNull();
  expect(state.progress).toBe(0);
  expect(state.confirmed).toBeNull();

  state = holdStep(state, { letter: 'A', score: 0.9, now: HOLD_MS + 250 });
  expect(state.since).toBe(HOLD_MS + 250);
  expect(state.progress).toBe(0);
  expect(state.confirmed).toBeNull();
});

test('below-threshold score does not count as a match', () => {
  let state = initialHold();

  state = holdStep(state, {
    letter: 'A',
    score: MATCH_THRESHOLD - 0.01,
    now: 0,
  });
  expect(state.letter).toBeNull();
  expect(state.progress).toBe(0);

  state = holdStep(state, { letter: 'A', score: 0.9, now: 100 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(100);
  expect(state.progress).toBe(0);

  // A below-threshold frame is a dropout, not progress.
  state = holdStep(state, {
    letter: 'A',
    score: MATCH_THRESHOLD - 0.01,
    now: 200,
  });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(100);
  expect(state.progress).toBe(0);

  state = holdStep(state, { letter: 'A', score: 0.9, now: 300 });
  expect(state.since).toBe(100);
  expect(state.progress).toBeCloseTo(200 / HOLD_MS, 5);
});

test('custom holdMs, threshold and graceMs are honored', () => {
  const opts = { holdMs: 1000, threshold: 0.9, graceMs: 50 };
  let state = initialHold();

  // 0.85 is below the custom threshold.
  state = holdStep(state, { letter: 'C', score: 0.85, now: 0 }, opts);
  expect(state.letter).toBeNull();

  state = holdStep(state, { letter: 'C', score: 0.95, now: 10 }, opts);
  expect(state.letter).toBe('C');
  expect(state.since).toBe(10);
  expect(state.progress).toBe(0);

  state = holdStep(state, { letter: 'C', score: 0.95, now: 510 }, opts);
  expect(state.progress).toBeCloseTo(0.5, 5);

  // 20ms dropout < graceMs=50 keeps progress.
  state = holdStep(state, { letter: null, score: 0, now: 530 }, opts);
  expect(state.letter).toBe('C');
  expect(state.since).toBe(10);
  expect(state.progress).toBeCloseTo(0.5, 5);

  // Resume: (560 - 10) / 1000 = 0.55.
  state = holdStep(state, { letter: 'C', score: 0.95, now: 560 }, opts);
  expect(state.since).toBe(10);
  expect(state.progress).toBeCloseTo(0.55, 5);

  // 60ms dropout >= graceMs=50 resets.
  state = holdStep(state, { letter: null, score: 0, now: 620 }, opts);
  expect(state.letter).toBeNull();
  expect(state.progress).toBe(0);

  // Custom holdMs confirmation.
  state = holdStep(state, { letter: 'D', score: 0.95, now: 1000 }, opts);
  state = holdStep(state, { letter: 'D', score: 0.95, now: 2000 }, opts);
  expect(state.progress).toBe(1);
  expect(state.confirmed).toBe('D');
});
