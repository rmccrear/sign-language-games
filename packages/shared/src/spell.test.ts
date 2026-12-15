import { describe, expect, test } from 'bun:test';
import { spellExpected, spellStart, spellStep } from './spell';
import type { SpellState } from './spell';

const WORDS = ['FOOD', 'LOST', 'CAB', 'BYE'];

describe('spellStart', () => {
  test('returns the empty start state', () => {
    const s = spellStart(WORDS);
    expect(s.words).toEqual(['FOOD', 'LOST', 'CAB', 'BYE']);
    expect(s.typed).toBe('');
    expect(s.candidates).toEqual(['FOOD', 'LOST', 'CAB', 'BYE']);
    expect(s.done).toBeNull();
    expect(s.closeCount).toBe(0);
    expect(s.misses).toBe(0);
  });

  test('upper-cases lower-case input words', () => {
    const s = spellStart(['food', 'Lost', 'cAb']);
    expect(s.words).toEqual(['FOOD', 'LOST', 'CAB']);
    expect(s.candidates).toEqual(['FOOD', 'LOST', 'CAB']);
    expect(spellExpected(s)).toEqual(['F', 'L', 'C']);
  });
});

describe('spellExpected', () => {
  test('lists distinct next letters in candidate order', () => {
    const s = spellStart(WORDS);
    expect(spellExpected(s)).toEqual(['F', 'L', 'C', 'B']);
  });

  test('is [] when done', () => {
    let s = spellStart(['CAB']);
    for (const ch of ['C', 'A', 'B'] as const) {
      s = spellStep(s, ch, 'exact');
    }
    expect(s.done).toBe('CAB');
    expect(spellExpected(s)).toEqual([]);
  });
});

describe('spellStep', () => {
  test("stepping 'C' narrows candidates to ['CAB'] and expects ['A']", () => {
    const s0 = spellStart(WORDS);
    const s1 = spellStep(s0, 'C', 'exact');
    expect(s1.typed).toBe('C');
    expect(s1.candidates).toEqual(['CAB']);
    expect(s1.done).toBeNull();
    expect(spellExpected(s1)).toEqual(['A']);
    expect(s1.misses).toBe(0);
    expect(s1.closeCount).toBe(0);
  });

  test('a wrong letter increments misses only', () => {
    const s0 = spellStart(['FOOD', 'CAB']);
    const s1 = spellStep(s0, 'L', 'exact');
    expect(s1.misses).toBe(1);
    expect(s1.typed).toBe('');
    expect(s1.candidates).toEqual(['FOOD', 'CAB']);
    expect(s1.done).toBeNull();
    expect(s1.closeCount).toBe(0);
    expect(s1.words).toEqual(['FOOD', 'CAB']);
    // repeated misses stack
    expect(spellStep(s1, 'L', 'close').misses).toBe(2);
    expect(spellStep(s1, 'L', 'close').closeCount).toBe(0);
  });

  test('spelling F-O-O-D sets done to FOOD (double letter works)', () => {
    let s: SpellState = spellStart(WORDS);
    s = spellStep(s, 'F', 'exact');
    expect(s.candidates).toEqual(['FOOD']);
    expect(spellExpected(s)).toEqual(['O']);
    expect(s.done).toBeNull();

    s = spellStep(s, 'O', 'exact');
    expect(s.typed).toBe('FO');
    expect(s.candidates).toEqual(['FOOD']);
    expect(spellExpected(s)).toEqual(['O']);
    expect(s.done).toBeNull();

    s = spellStep(s, 'O', 'exact');
    expect(s.typed).toBe('FOO');
    expect(s.candidates).toEqual(['FOOD']);
    expect(spellExpected(s)).toEqual(['D']);
    expect(s.done).toBeNull();

    s = spellStep(s, 'D', 'exact');
    expect(s.typed).toBe('FOOD');
    expect(s.candidates).toEqual(['FOOD']);
    expect(s.done).toBe('FOOD');
    expect(spellExpected(s)).toEqual([]);
    expect(s.misses).toBe(0);
  });

  test("closeCount counts 'close' tiers", () => {
    let s = spellStart(['CAB']);
    s = spellStep(s, 'C', 'close');
    expect(s.closeCount).toBe(1);
    s = spellStep(s, 'A', 'exact');
    expect(s.closeCount).toBe(1);
    s = spellStep(s, 'B', 'close');
    expect(s.closeCount).toBe(2);
    expect(s.done).toBe('CAB');
  });

  test('stepping after done returns the same state', () => {
    let s = spellStart(['CAB']);
    for (const ch of ['C', 'A', 'B'] as const) {
      s = spellStep(s, ch, 'exact');
    }
    expect(s.done).toBe('CAB');
    const after = spellStep(s, 'A', 'exact');
    expect(after).toBe(s);
    expect(after.misses).toBe(0);
    expect(after.typed).toBe('CAB');
  });

  test("shared prefix ['CAB','COLD'] keeps both candidates after 'C'", () => {
    const s0 = spellStart(['CAB', 'COLD']);
    expect(spellExpected(s0)).toEqual(['C']);
    const s1 = spellStep(s0, 'C', 'exact');
    expect(s1.candidates).toEqual(['CAB', 'COLD']);
    expect(s1.done).toBeNull();
    expect(spellExpected(s1)).toEqual(['A', 'O']);

    const s2 = spellStep(s1, 'O', 'exact');
    expect(s2.candidates).toEqual(['COLD']);
    expect(spellExpected(s2)).toEqual(['L']);
  });
});

describe('purity', () => {
  test('does not mutate input arrays or state objects', () => {
    const words = ['cab', 'cold'];
    const wordsCopy = [...words];

    const s0 = spellStart(words);
    expect(words).toEqual(wordsCopy);
    const s0Snapshot = {
      words: [...s0.words],
      typed: s0.typed,
      candidates: [...s0.candidates],
      done: s0.done,
      closeCount: s0.closeCount,
      misses: s0.misses,
    };

    const s1 = spellStep(s0, 'C', 'close');
    expect(s1).not.toBe(s0);
    expect(s0).toEqual(s0Snapshot);

    const s1Snapshot = {
      words: [...s1.words],
      typed: s1.typed,
      candidates: [...s1.candidates],
      done: s1.done,
      closeCount: s1.closeCount,
      misses: s1.misses,
    };
    const expectedBefore = spellExpected(s1);
    const expectedAgain = spellExpected(s1);
    expect(expectedAgain).toEqual(expectedBefore);
    expect(expectedAgain).not.toBe(expectedBefore);

    const s2 = spellStep(s1, 'A', 'exact');
    expect(s2).not.toBe(s1);
    expect(s1).toEqual(s1Snapshot);
    expect(words).toEqual(wordsCopy);
  });
});
