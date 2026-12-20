import { describe, expect, test } from 'bun:test';
import type { HandLandmarks, MotionLetter } from './hand';
import { asCameraSees } from './camera';
import { makeHand } from './hand-fixtures';
import { makeMotionHand, pointOnPath, MOTION_PATHS, type MotionHandOptions, type MotionPath } from './motion-fixtures';
import { initialMotion, MOTION, motionShape, motionStep, scoreStroke, type MotionState } from './motion';

const LETTERS: readonly MotionLetter[] = ['J', 'Z'];
type Frame = { t: number; hand: HandLandmarks | null };

/** Frames of one attempt: still, stroke, still for `tailMs`. */
function attempt(letter: MotionLetter, opts: MotionHandOptions & { fps?: number; tailMs?: number } = {}): Frame[] {
  const stroke = opts.strokeMs ?? (letter === 'J' ? 900 : 1400);
  const end = (opts.leadMs ?? 500) + stroke + (opts.tailMs ?? 900);
  const out: Frame[] = [];
  let seed = 1;
  for (let t = 0; t <= end; t += 1000 / (opts.fps ?? 30)) {
    out.push({ t, hand: makeMotionHand(letter, t, { ...opts, seed: seed++ }) });
  }
  return out;
}

/** Runs the detector as a caller would: it stops at the first 'done'. */
function run(letter: MotionLetter, frames: readonly Frame[]) {
  let s: MotionState = initialMotion(letter);
  const phases: string[] = [s.phase];
  const hints: string[] = [];
  let doneAt: number | null = null;
  for (const f of frames) {
    s = motionStep(s, { hand: f.hand, now: 10_000 + f.t });
    if (phases[phases.length - 1] !== s.phase) phases.push(s.phase);
    if (s.hint !== null && hints[hints.length - 1] !== s.hint) hints.push(s.hint);
    if (s.phase === 'done') {
      doneAt = f.t;
      break;
    }
  }
  return { done: doneAt !== null, doneAt, phases, hints, state: s };
}

const trail = (path: MotionPath, ms = 1200, n = 30) =>
  Array.from({ length: n + 1 }, (_, i) => ({ ...pointOnPath(path, i / n), t: (i / n) * ms }));

describe('motionShape', () => {
  test('J starts from I, Z from a pointing finger (D is close enough)', () => {
    expect(motionShape(asCameraSees(makeHand('I')), 'J')).toBeGreaterThanOrEqual(MOTION.armShape);
    expect(motionShape(asCameraSees(makeHand('Z')), 'Z')).toBeGreaterThanOrEqual(MOTION.armShape);
    expect(motionShape(asCameraSees(makeHand('D')), 'Z')).toBeGreaterThanOrEqual(MOTION.armShape);
  });
  test('other hands do not arm', () => {
    for (const pose of ['open', 'fist', 'B', 'V', 'O'] as const) {
      expect(motionShape(asCameraSees(makeHand(pose)), 'J')).toBeLessThan(MOTION.armShape);
      expect(motionShape(asCameraSees(makeHand(pose)), 'Z')).toBeLessThan(MOTION.armShape);
    }
    expect(motionShape(asCameraSees(makeHand('D')), 'J')).toBeLessThan(MOTION.armShape);
    expect(motionShape(asCameraSees(makeHand('I')), 'Z')).toBeLessThan(MOTION.armShape);
  });
});

describe('a correct letter is recognized', () => {
  for (const letter of LETTERS) {
    const ok = (name: string, opts: Parameters<typeof attempt>[1]) =>
      test(`${letter}: ${name}`, () => {
        expect(run(letter, attempt(letter, opts)).done).toBe(true);
      });
    for (const fps of [10, 15, 20, 30]) ok(`${fps} fps`, { fps });
    ok('jitter', { jitter: 0.006 });
    ok('left hand (mirrored)', { mirror: true });
    ok('tilted 20 degrees', { tiltDeg: 20 });
    ok('tilted -20 degrees', { tiltDeg: -20 });
    ok('small', { size: 0.7 });
    ok('large', { size: 1.6 });
    ok('hand close to the camera', { handScale: 1.5, size: 0.8 });
    ok('hand far from the camera', { handScale: 0.6 });
    ok('quick', { strokeMs: letter === 'J' ? 450 : 750 });
    ok('slow', { strokeMs: letter === 'J' ? 1700 : 2600 });
    ok('long wait before the stroke', { leadMs: 4000 });

    test(`${letter}: phases run in order and finish soon after stopping`, () => {
      const r = run(letter, attempt(letter));
      expect(r.phases).toEqual(['idle', 'arming', 'ready', 'drawing', 'done']);
      const stopped = 500 + (letter === 'J' ? 900 : 1400);
      expect(r.doneAt!).toBeGreaterThanOrEqual(stopped + 60);
      expect(r.doneAt!).toBeLessThanOrEqual(stopped + MOTION.settleMs + 150);
      expect(r.state.strokeMs).toBeGreaterThan(stopped - 500 - 350);
      expect(r.state.strokeMs).toBeLessThan(stopped - 500 + 250);
    });

    test(`${letter}: a short tracking dropout mid-stroke is bridged`, () => {
      const frames = attempt(letter).map((f) => (f.t > 800 && f.t < 980 ? { ...f, hand: null } : f));
      expect(run(letter, frames).done).toBe(true);
    });

    test(`${letter}: one wild frame is ignored`, () => {
      const frames = attempt(letter);
      const i = frames.findIndex((f) => f.t > 900);
      frames[i] = { t: frames[i]!.t, hand: asCameraSees(makeHand(letter, { translate: { x: 0.4, y: -0.3 } })) };
      expect(run(letter, frames).done).toBe(true);
    });

    test(`${letter}: blur that spoils half the handshapes still counts`, () => {
      const frames = attempt(letter).map((f, i) =>
        f.t > 520 && f.t < 1300 && i % 2 === 0
          ? { t: f.t, hand: makeMotionHand(letter, f.t, { pose: 'fist' }).map((p, k) =>
              // Keep the traced fingertip where it was: only the handshape is wrong.
              k === (letter === 'J' ? 20 : 8) ? f.hand![k]! : p) }
          : f);
      expect(run(letter, frames).done).toBe(true);
    });

    test(`${letter}: can be signed again after a miss`, () => {
      const down = [{ x: 0, y: 0 }, { x: 0, y: 1.3 }];
      const miss = attempt(letter, { path: down, tailMs: 1200 });
      const end = miss[miss.length - 1]!.t + 33;
      const again = attempt(letter).map((f) => ({ ...f, t: f.t + end }));
      const r = run(letter, [...miss, ...again]);
      expect(r.done).toBe(true);
      expect(r.doneAt!).toBeGreaterThan(end);
    });
  }

  test('Z with a short pause at each corner', () => {
    const p = MOTION_PATHS.Z;
    const frames: Frame[] = [];
    const at = (t: number) => {
      // 500 still, then 450 ms per stroke with 280 ms pauses between.
      const u = t - 500;
      if (u <= 0) return p[0]!;
      const k = Math.floor(u / 730);
      if (k >= 3) return p[3]!;
      return pointOnPath([p[k]!, p[k + 1]!], (u - k * 730) / 450);
    };
    for (let t = 0; t < 3400; t += 33) {
      const q = at(t);
      frames.push({ t, hand: asCameraSees(makeHand('Z', { translate: { x: q.x * 0.15, y: q.y * 0.15 } })) });
    }
    expect(run('Z', frames).done).toBe(true);
  });
});

describe('things that are not the letter', () => {
  const line = (x: number, y: number): MotionPath => [{ x: 0, y: 0 }, { x, y }];
  const circle: MotionPath = Array.from({ length: 25 }, (_, i) => ({
    x: 0.7 * Math.sin((i / 24) * 2 * Math.PI), y: 0.7 - 0.7 * Math.cos((i / 24) * 2 * Math.PI),
  }));
  const wave: MotionPath = [0, 1, 0, 1, 0, 1].map((x) => ({ x, y: 0 }));
  const bad: Record<string, MotionPath> = {
    'straight down': line(0, 1.5),
    'straight across': line(1.5, 0),
    'diagonal': line(-1.2, 1.2),
    'straight up': line(0, -1.2),
    'circle': circle,
    'flat wave': wave,
    'long zigzag (five strokes)': [0, 1, 0, 1, 0, 1].map((x, i) => ({ x, y: i * 0.3 })),
  };
  for (const letter of LETTERS) {
    for (const [name, path] of Object.entries(bad)) {
      for (const jitter of [0, 0.005]) {
        test(`${letter}: ${name}${jitter ? ' with jitter' : ''}`, () => {
          expect(run(letter, attempt(letter, { path, jitter, strokeMs: 1300 })).done).toBe(false);
        });
      }
    }
    test(`${letter}: holding the start handshape still never confirms`, () => {
      const r = run(letter, attempt(letter, { path: line(0, 0), jitter: 0.005, tailMs: 5000 }));
      expect(r.done).toBe(false);
      expect(r.phases).toEqual(['idle', 'arming', 'ready']);
    });
    test(`${letter}: slow drift never confirms`, () => {
      expect(run(letter, attempt(letter, { path: line(0.5, 0.5), strokeMs: 4000 })).done).toBe(false);
    });
    test(`${letter}: no still start, no stroke`, () => {
      expect(run(letter, attempt(letter, { leadMs: 0 })).done).toBe(false);
    });
    test(`${letter}: the right path with the wrong handshape`, () => {
      expect(run(letter, attempt(letter, { pose: 'open' })).done).toBe(false);
    });
    test(`${letter}: opening the hand after arming`, () => {
      const frames = attempt(letter).map((f) =>
        f.t > 450 ? { t: f.t, hand: makeMotionHand(letter, f.t, { pose: 'open' }) } : f);
      expect(run(letter, frames).done).toBe(false);
    });
    test(`${letter}: losing the hand for longer than the dropout`, () => {
      const frames = attempt(letter).map((f) => (f.t > 700 && f.t < 1100 ? { ...f, hand: null } : f));
      expect(run(letter, frames).done).toBe(false);
    });
    test(`${letter}: moving the hand away without stopping`, () => {
      const frames = attempt(letter, { tailMs: 0 });
      const end = frames[frames.length - 1]!.t;
      for (let t = 33; t < 900; t += 33) frames.push({ t: end + t, hand: null });
      expect(run(letter, frames).done).toBe(false);
    });
  }
  test('J is not Z and Z is not J', () => {
    expect(run('J', attempt('J', { path: MOTION_PATHS.Z, strokeMs: 1400 })).done).toBe(false);
    expect(run('Z', attempt('Z', { path: MOTION_PATHS.J })).done).toBe(false);
  });
  test('Z missing its last stroke', () => {
    expect(run('Z', attempt('Z', { path: MOTION_PATHS.Z.slice(0, 3) })).done).toBe(false);
  });
});

describe('coaching', () => {
  const path = (...p: [number, number][]): MotionPath => p.map(([x, y]) => ({ x, y }));
  const hintOf = (letter: MotionLetter, p: MotionPath, ms?: number) => {
    const r = scoreStroke(letter, trail(p, ms));
    expect(r.result).toBe('miss');
    return r.hint ?? '';
  };
  test('J without the hook', () => expect(hintOf('J', path([0, 0], [0, 1.5]))).toMatch(/hook/i));
  test('J too small', () => expect(hintOf('J', MOTION_PATHS.J.map((p) => ({ x: p.x * 0.3, y: p.y * 0.3 })))).toMatch(/bigger/i));
  test('Z with two strokes', () => expect(hintOf('Z', MOTION_PATHS.Z.slice(0, 3))).toMatch(/three/i));
  test('Z too small', () => expect(hintOf('Z', MOTION_PATHS.Z.map((p) => ({ x: p.x * 0.25, y: p.y * 0.25 })))).toMatch(/bigger/i));
  test('too fast', () => {
    expect(hintOf('J', MOTION_PATHS.J, 150)).toMatch(/slow/i);
    expect(hintOf('Z', MOTION_PATHS.Z, 250)).toMatch(/slow/i);
  });
  test('returning the hand to the start is not an attempt', () => {
    expect(scoreStroke('J', trail(path([0.7, 1.2], [0, 0])))).toEqual({ result: 'ignore', hint: null });
    expect(scoreStroke('Z', trail(path([1.2, 1.2], [0, 0])))).toEqual({ result: 'ignore', hint: null });
    expect(scoreStroke('J', trail(path([0, 0], [0.2, 0.1])))).toEqual({ result: 'ignore', hint: null });
  });
  test('the reason for a miss stays up while the hand is moved back and held still', () => {
    const miss = attempt('J', { path: path([0, 0], [0, 1.5]), tailMs: 1500 });
    const end = miss[miss.length - 1]!.t + 33;
    const back = attempt('J', { path: path([0, 1.5], [0, 0]), leadMs: 0, strokeMs: 700, tailMs: 1500 })
      .map((f) => ({ ...f, t: f.t + end }));
    expect(run('J', [...miss, ...back]).state.hint).toMatch(/hook/i);
  });
  test('motionStep never mutates the state it is given', () => {
    let s: MotionState = initialMotion('Z');
    for (const f of attempt('Z')) {
      const before = JSON.stringify(s);
      const next = motionStep(s, { hand: f.hand, now: f.t });
      expect(JSON.stringify(s)).toBe(before);
      s = next;
    }
  });
});
