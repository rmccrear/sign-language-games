import { expect, test } from 'bun:test';
import { HOLD_MS, MATCH_THRESHOLD } from './hand';
import { holdCue, holdStep, initialHold, RELEASE_THRESHOLD } from './hold';

test('RELEASE_THRESHOLD is 0.55', () => {
  expect(RELEASE_THRESHOLD).toBe(0.55);
});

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
  expect(state.progress).toBeCloseTo(300 / HOLD_MS, 5);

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
  expect(state.progress).toBeCloseTo(300 / HOLD_MS, 5);

  state = holdStep(state, { letter: null, score: 0, now: 350 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(0);
  expect(state.progress).toBeCloseTo(300 / HOLD_MS, 5);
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

  // 100ms dropout is within the default 300ms grace: confirmed is preserved.
  state = holdStep(state, { letter: null, score: 0, now: HOLD_MS + 100 });
  expect(state.letter).toBe('A');
  expect(state.confirmed).toBe('A');
  expect(state.progress).toBe(1);

  // Still inside the grace window (200ms since the last real match).
  state = holdStep(state, { letter: null, score: 0, now: HOLD_MS + 200 });
  expect(state.letter).toBe('A');
  expect(state.confirmed).toBe('A');

  // More than grace since the last actual match: reset.
  state = holdStep(state, { letter: null, score: 0, now: HOLD_MS + 400 });
  expect(state.letter).toBeNull();
  expect(state.since).toBeNull();
  expect(state.progress).toBe(0);
  expect(state.confirmed).toBeNull();

  state = holdStep(state, { letter: 'A', score: 0.9, now: HOLD_MS + 450 });
  expect(state.since).toBe(HOLD_MS + 450);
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

  // A score below RELEASE_THRESHOLD is a dropout, not progress.
  state = holdStep(state, {
    letter: 'A',
    score: RELEASE_THRESHOLD - 0.05,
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

test('default graceMs is 300ms', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });

  // 299ms after the last match: still holding.
  state = holdStep(state, { letter: null, score: 0, now: 299 });
  expect(state.letter).toBe('A');

  // 300ms after the last match: reset.
  state = holdStep(state, { letter: null, score: 0, now: 300 });
  expect(state.letter).toBeNull();
  expect(state.progress).toBe(0);
});

test('hysteresis: starting a new hold requires the full threshold', () => {
  let state = initialHold();

  // Between release and match thresholds: not enough to START a hold.
  state = holdStep(state, { letter: 'A', score: 0.6, now: 0 });
  expect(state.letter).toBeNull();
  expect(state.progress).toBe(0);

  state = holdStep(state, { letter: 'A', score: RELEASE_THRESHOLD, now: 50 });
  expect(state.letter).toBeNull();

  state = holdStep(state, { letter: 'A', score: MATCH_THRESHOLD, now: 100 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(100);
  expect(state.progress).toBe(0);
});

test('hysteresis: an active hold continues at 0.6', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });
  expect(state.letter).toBe('A');

  // 0.6 is below MATCH_THRESHOLD but above RELEASE_THRESHOLD: keep going.
  state = holdStep(state, { letter: 'A', score: 0.6, now: 300 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(0);
  expect(state.progress).toBeCloseTo(300 / HOLD_MS, 5);
  expect(state.confirmed).toBeNull();

  state = holdStep(state, { letter: 'A', score: 0.58, now: HOLD_MS });
  expect(state.letter).toBe('A');
  expect(state.progress).toBe(1);
  expect(state.confirmed).toBe('A');
});

test('hysteresis: dropping below the release threshold beyond grace resets', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });
  state = holdStep(state, { letter: 'A', score: 0.9, now: 100 });
  expect(state.letter).toBe('A');

  // Below RELEASE_THRESHOLD: a dropout, but still within grace.
  state = holdStep(state, { letter: 'A', score: 0.5, now: 200 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(0);
  expect(state.progress).toBeCloseTo(100 / HOLD_MS, 5);

  // Beyond grace since the last real match (100ms): reset.
  state = holdStep(state, { letter: 'A', score: 0.5, now: 500 });
  expect(state.letter).toBeNull();
  expect(state.since).toBeNull();
  expect(state.progress).toBe(0);

  // Restarting needs the full threshold again.
  state = holdStep(state, { letter: 'A', score: 0.6, now: 600 });
  expect(state.letter).toBeNull();

  state = holdStep(state, { letter: 'A', score: 0.75, now: 700 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(700);
  expect(state.progress).toBe(0);
});

test('hysteresis: a different letter below threshold does not switch the hold', () => {
  let state = initialHold();
  state = holdStep(state, { letter: 'A', score: 0.9, now: 0 });

  // B at 0.6 is below MATCH_THRESHOLD: treated as a dropout, A stays active.
  state = holdStep(state, { letter: 'B', score: 0.6, now: 100 });
  expect(state.letter).toBe('A');
  expect(state.since).toBe(0);

  // B at/above threshold switches immediately.
  state = holdStep(state, { letter: 'B', score: 0.75, now: 200 });
  expect(state.letter).toBe('B');
  expect(state.since).toBe(200);
  expect(state.progress).toBe(0);
});

test('custom releaseThreshold is honored', () => {
  const opts = {
    holdMs: 1000,
    threshold: 0.8,
    releaseThreshold: 0.3,
    graceMs: 50,
  };
  let state = initialHold();

  state = holdStep(state, { letter: 'D', score: 0.85, now: 0 }, opts);
  expect(state.letter).toBe('D');

  // 0.4 is below the match threshold but above the custom release threshold.
  state = holdStep(state, { letter: 'D', score: 0.4, now: 500 }, opts);
  expect(state.letter).toBe('D');
  expect(state.since).toBe(0);
  expect(state.progress).toBeCloseTo(0.5, 5);

  // 0.2 is below releaseThreshold and 60ms >= graceMs=50 since the last match.
  state = holdStep(state, { letter: 'D', score: 0.2, now: 560 }, opts);
  expect(state.letter).toBeNull();
  expect(state.progress).toBe(0);
});

test('holdCue returns null at 0 and at 1', () => {
  expect(holdCue(0)).toBeNull();
  expect(holdCue(0, 'exact')).toBeNull();
  expect(holdCue(0, 'close')).toBeNull();
  expect(holdCue(0, 'miss')).toBeNull();
  expect(holdCue(1)).toBeNull();
  expect(holdCue(1, 'exact')).toBeNull();
  expect(holdCue(1, 'close')).toBeNull();
  expect(holdCue(1, 'miss')).toBeNull();
  expect(holdCue(-0.5)).toBeNull();
});

test('holdCue below 0.6 says to hold it there', () => {
  expect(holdCue(0.3)).toBe('Good, hold it there…');
  expect(holdCue(0.3, 'exact')).toBe('Good, hold it there…');
  expect(holdCue(0.3, 'miss')).toBe('Good, hold it there…');
  expect(holdCue(0.599)).toBe('Good, hold it there…');
});

test('holdCue at 0.6 and above says almost', () => {
  expect(holdCue(0.6)).toBe('Almost… keep holding');
  expect(holdCue(0.6, 'exact')).toBe('Almost… keep holding');
  expect(holdCue(0.6, 'miss')).toBe('Almost… keep holding');
  expect(holdCue(0.9)).toBe('Almost… keep holding');
  expect(holdCue(0.9, 'exact')).toBe('Almost… keep holding');
  expect(holdCue(0.9, 'miss')).toBe('Almost… keep holding');
});

test('holdCue close tier says close, hold it there while holding', () => {
  expect(holdCue(0.3, 'close')).toBe('Close… hold it there');
  expect(holdCue(0.6, 'close')).toBe('Close… hold it there');
  expect(holdCue(0.9, 'close')).toBe('Close… hold it there');
});
