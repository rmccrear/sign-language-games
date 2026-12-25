import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { SAMPLE_LIMITS, type SampleTake } from '@sign-language-games/shared';
import { addLocalTake, clearLocalTakes, loadLocalTakes } from './contributeStore';

/** A localStorage that refuses any value longer than `quota` characters. */
function fakeStorage(quota: number) {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (value.length > quota) throw new Error('QuotaExceededError');
      items.set(key, value);
    },
    removeItem: (key: string) => void items.delete(key),
  };
}

const globals = globalThis as { localStorage?: unknown };
const realStorage = globals.localStorage;
const useStorage = (quota: number) => {
  globals.localStorage = fakeStorage(quota);
};

function take(note: string): SampleTake {
  const frames = Array.from({ length: SAMPLE_LIMITS.minFrames }, (_, i) => ({
    t: i * 33,
    handedness: 'Right' as const,
    landmarks: Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 })),
    scores: [],
  }));
  return { v: 1, letter: 'A', label: 'good', source: 'camera', startedAt: '2026-12-24T00:00:00.000Z', frames, note };
}

const oneTakeChars = JSON.stringify([take('a')]).length;

beforeEach(() => useStorage(Number.POSITIVE_INFINITY));
afterEach(() => {
  globals.localStorage = realStorage;
});

describe('addLocalTake', () => {
  test('appends and stores the take', () => {
    expect(addLocalTake(take('a'))).toMatchObject({ saved: true });
    const second = addLocalTake(take('b'));
    expect(second.takes.map((t) => t.note)).toEqual(['a', 'b']);
    expect(loadLocalTakes().map((t) => t.note)).toEqual(['a', 'b']);
  });

  test('drops the oldest takes when storage is full, and returns what is stored', () => {
    useStorage(oneTakeChars * 2 + 10); // room for two takes
    addLocalTake(take('a'));
    addLocalTake(take('b'));
    const third = addLocalTake(take('c'));
    expect(third.saved).toBe(true);
    expect(third.takes.map((t) => t.note)).toEqual(['b', 'c']);
    expect(loadLocalTakes().map((t) => t.note)).toEqual(['b', 'c']);
  });

  test('reports failure, and keeps what was stored, when even one take does not fit', () => {
    useStorage(10);
    const result = addLocalTake(take('a'));
    expect(result).toEqual({ takes: [], saved: false });
    expect(loadLocalTakes()).toEqual([]);
  });

  test('clearLocalTakes empties the list', () => {
    addLocalTake(take('a'));
    clearLocalTakes();
    expect(loadLocalTakes()).toEqual([]);
  });
});
