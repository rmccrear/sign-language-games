/**
 * Pure, framework-free progress model for loading the hand tracker
 * (MediaPipe engine + model bundle). Everything here is a function of a
 * snapshot plus a timestamp, so it is trivially testable and reusable by any
 * UI layer.
 */

/**
 * Uncompressed sizes in bytes. Used as the progress totals because compressed
 * responses do not report a usable Content-Length while streaming.
 */
export const EXPECTED_BYTES = { engine: 14_754_812, model: 7_819_105 } as const;

export type LoadPhase = 'idle' | 'downloading' | 'warmup' | 'ready' | 'error';

export type LoadSnapshot = {
  phase: LoadPhase;
  engineBytes: number;
  modelBytes: number;
  startedAt: number | null;
  warmupStartedAt: number | null;
  error: string | null;
};

/** The state before anything has started loading. */
export const initialLoadSnapshot: LoadSnapshot = {
  phase: 'idle',
  engineBytes: 0,
  modelBytes: 0,
  startedAt: null,
  warmupStartedAt: null,
  error: null,
};

/** Derived, render-ready view of a LoadSnapshot. */
export type LoadView = {
  fraction: number;
  percent: number;
  label: string;
  detail: string | null;
  slow: boolean;
  verySlow: boolean;
};

const TOTAL_BYTES = EXPECTED_BYTES.engine + EXPECTED_BYTES.model;
/** Downloads fill the first 85% of the bar; warmup eases through the last 15%. */
const DOWNLOAD_SHARE = 0.85;
const WARMUP_SHARE = 0.15;
/** Time constant (ms) of the warmup easing curve. */
const WARMUP_TAU_MS = 3000;
/** Warmup easing never reaches the end of the bar on its own. */
const MAX_WARMUP_EASE = 0.95;
const SLOW_MS = 30_000;
const VERY_SLOW_MS = 60_000;

const ERROR_FALLBACK = 'Check your connection and try again.';
const VERY_SLOW_DETAIL =
  'This is taking longer than usual. Check your connection, or reload the page.';
const SLOW_DETAIL =
  'Still working — the first load on a slow connection can take up to a minute.';
const DOWNLOADING_DETAIL = 'First load only — after this it is cached.';

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Bytes downloaded so far, clamped to what we expect to receive. */
function loadedBytes(s: LoadSnapshot): number {
  const engine = Math.max(0, Math.min(s.engineBytes, EXPECTED_BYTES.engine));
  const model = Math.max(0, Math.min(s.modelBytes, EXPECTED_BYTES.model));
  return engine + model;
}

/** Human-readable megabyte size with one decimal, e.g. '4.2 MB'. */
export function formatMB(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function downloadFraction(s: LoadSnapshot): number {
  return clamp01(loadedBytes(s) / TOTAL_BYTES);
}

/** 0 at the moment warmup starts, easing towards 1 with a 3s time constant. */
function warmupEase(s: LoadSnapshot, now: number): number {
  if (s.warmupStartedAt == null) return 0;
  const elapsed = Math.max(0, now - s.warmupStartedAt);
  return Math.min(MAX_WARMUP_EASE, 1 - Math.exp(-elapsed / WARMUP_TAU_MS));
}

function rawFraction(s: LoadSnapshot, now: number): number {
  const dl = downloadFraction(s);
  if (s.phase === 'idle') return 0;
  if (s.phase === 'downloading' || s.phase === 'error') {
    return DOWNLOAD_SHARE * dl;
  }
  if (s.phase === 'warmup') {
    return DOWNLOAD_SHARE + WARMUP_SHARE * warmupEase(s, now);
  }
  return 1; // ready
}

function labelFor(s: LoadSnapshot): string {
  if (s.phase === 'idle') return 'Getting ready…';
  if (s.phase === 'downloading') {
    return `Downloading hand tracker… ${formatMB(loadedBytes(s))} / ${formatMB(TOTAL_BYTES)}`;
  }
  if (s.phase === 'warmup') return 'Starting hand tracking…';
  if (s.phase === 'ready') return 'Ready!';
  return 'Could not load hand tracking';
}

function detailFor(
  s: LoadSnapshot,
  slow: boolean,
  verySlow: boolean,
): string | null {
  if (s.phase === 'error') return s.error ?? ERROR_FALLBACK;
  if (verySlow) return VERY_SLOW_DETAIL;
  if (slow) return SLOW_DETAIL;
  if (s.phase === 'downloading') return DOWNLOADING_DETAIL;
  return null;
}

/**
 * Turn a LoadSnapshot into a render-ready view at time `now` (ms, same clock
 * as the snapshot timestamps). Pure: same inputs always give the same output.
 */
export function loadView(s: LoadSnapshot, now: number): LoadView {
  const fraction = clamp01(rawFraction(s, now));
  const percent = Math.floor(fraction * 100);

  const elapsed = s.startedAt == null ? 0 : now - s.startedAt;
  const active = s.phase === 'downloading' || s.phase === 'warmup';
  const slow = active && elapsed >= SLOW_MS;
  const verySlow = active && elapsed >= VERY_SLOW_MS;

  return {
    fraction,
    percent,
    label: labelFor(s),
    detail: detailFor(s, slow, verySlow),
    slow,
    verySlow,
  };
}
