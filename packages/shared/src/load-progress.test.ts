import { expect, test } from 'bun:test';
import {
  EXPECTED_BYTES,
  formatMB,
  initialLoadSnapshot,
  loadView,
  type LoadSnapshot,
} from './load-progress';

const TOTAL = EXPECTED_BYTES.engine + EXPECTED_BYTES.model;

function snap(overrides: Partial<LoadSnapshot>): LoadSnapshot {
  return { ...initialLoadSnapshot, ...overrides };
}

test('idle shows the getting-ready state', () => {
  const v = loadView(initialLoadSnapshot, 1_000);
  expect(v.fraction).toBe(0);
  expect(v.percent).toBe(0);
  expect(v.label).toBe('Getting ready…');
  expect(v.detail).toBeNull();
  expect(v.slow).toBe(false);
  expect(v.verySlow).toBe(false);
});

test('half downloaded fills 85% of half the bar', () => {
  const v = loadView(
    snap({
      phase: 'downloading',
      engineBytes: EXPECTED_BYTES.engine / 2,
      modelBytes: EXPECTED_BYTES.model / 2,
      startedAt: 0,
    }),
    1_000,
  );

  expect(v.fraction).toBeCloseTo(0.425, 6);
  expect(v.percent).toBe(42);
  expect(v.label).toBe('Downloading hand tracker… 11.3 MB / 22.6 MB');
  expect(v.detail).toBe('First load only — after this it is cached.');
  expect(v.slow).toBe(false);
  expect(v.verySlow).toBe(false);
});

test('bytes above the expected size clamp the bar at the download share', () => {
  const v = loadView(
    snap({
      phase: 'downloading',
      engineBytes: EXPECTED_BYTES.engine * 3,
      modelBytes: EXPECTED_BYTES.model * 3,
      startedAt: 0,
    }),
    500,
  );

  expect(v.fraction).toBeCloseTo(0.85, 6);
  expect(v.percent).toBe(85);
  expect(v.label).toBe('Downloading hand tracker… 22.6 MB / 22.6 MB');
});

test('warmup easing increases over time and never exceeds 1', () => {
  const base = snap({
    phase: 'warmup',
    engineBytes: EXPECTED_BYTES.engine,
    modelBytes: EXPECTED_BYTES.model,
    startedAt: 0,
    warmupStartedAt: 1_000,
  });

  const atStart = loadView(base, 1_000); // elapsed 0
  const early = loadView(base, 4_000); // elapsed 3s
  const mid = loadView(base, 7_000); // elapsed 6s
  const capped = loadView(base, 10_000_000); // effectively infinite

  expect(atStart.fraction).toBeCloseTo(0.85, 6);
  expect(early.fraction).toBeGreaterThan(atStart.fraction);
  expect(mid.fraction).toBeGreaterThan(early.fraction);
  expect(capped.fraction).toBeGreaterThan(mid.fraction);

  // Easing is capped at 0.95, so warmup tops out at 0.85 + 0.15 * 0.95.
  expect(capped.fraction).toBeCloseTo(0.85 + 0.15 * 0.95, 6);
  expect(capped.fraction).toBeLessThanOrEqual(1);
  expect(capped.percent).toBe(99);

  expect(early.label).toBe('Starting hand tracking…');
  expect(early.detail).toBeNull();
});

test('ready is 100%', () => {
  const v = loadView(
    snap({
      phase: 'ready',
      engineBytes: EXPECTED_BYTES.engine,
      modelBytes: EXPECTED_BYTES.model,
      startedAt: 0,
      warmupStartedAt: 2_000,
    }),
    5_000,
  );

  expect(v.fraction).toBe(1);
  expect(v.percent).toBe(100);
  expect(v.label).toBe('Ready!');
  expect(v.detail).toBeNull();
  expect(v.slow).toBe(false);
  expect(v.verySlow).toBe(false);
});

test('slow at 30s and verySlow at 60s while loading', () => {
  const base = snap({
    phase: 'downloading',
    engineBytes: 1_000_000,
    startedAt: 0,
  });

  const justBefore = loadView(base, 29_999);
  expect(justBefore.slow).toBe(false);
  expect(justBefore.verySlow).toBe(false);
  expect(justBefore.detail).toBe('First load only — after this it is cached.');

  const slow = loadView(base, 30_000);
  expect(slow.slow).toBe(true);
  expect(slow.verySlow).toBe(false);
  expect(slow.detail).toBe(
    'Still working — the first load on a slow connection can take up to a minute.',
  );

  const verySlow = loadView(base, 60_000);
  expect(verySlow.slow).toBe(true);
  expect(verySlow.verySlow).toBe(true);
  expect(verySlow.detail).toBe(
    'This is taking longer than usual. Check your connection, or reload the page.',
  );

  // Warmup counts as loading too.
  const warmupSlow = loadView(
    snap({ phase: 'warmup', startedAt: 0, warmupStartedAt: 0 }),
    30_000,
  );
  expect(warmupSlow.slow).toBe(true);
  expect(warmupSlow.detail).toBe(
    'Still working — the first load on a slow connection can take up to a minute.',
  );

  // Once ready, elapsed time no longer matters.
  const readyLate = loadView(snap({ phase: 'ready', startedAt: 0 }), 90_000);
  expect(readyLate.slow).toBe(false);
  expect(readyLate.verySlow).toBe(false);
});

test('error shows its message and keeps the byte-based fraction', () => {
  const withMessage = loadView(
    snap({
      phase: 'error',
      engineBytes: EXPECTED_BYTES.engine,
      modelBytes: EXPECTED_BYTES.model,
      startedAt: 0,
      error: 'Engine failed to load',
    }),
    5_000,
  );

  expect(withMessage.label).toBe('Could not load hand tracking');
  expect(withMessage.detail).toBe('Engine failed to load');
  expect(withMessage.fraction).toBeCloseTo(0.85, 6);
  expect(withMessage.percent).toBe(85);
  expect(withMessage.slow).toBe(false);
  expect(withMessage.verySlow).toBe(false);

  const withoutMessage = loadView(
    snap({ phase: 'error', startedAt: 0, error: null }),
    5_000,
  );
  expect(withoutMessage.detail).toBe('Check your connection and try again.');
  expect(withoutMessage.fraction).toBe(0);
  expect(withoutMessage.percent).toBe(0);
});

test('formatMB renders one decimal place', () => {
  expect(formatMB(4_200_000)).toBe('4.2 MB');
  expect(formatMB(0)).toBe('0.0 MB');
  expect(formatMB(EXPECTED_BYTES.engine)).toBe('14.8 MB');
  expect(formatMB(EXPECTED_BYTES.model)).toBe('7.8 MB');
  expect(formatMB(TOTAL)).toBe('22.6 MB');
});
