import { describe, expect, test } from 'bun:test';
import { spellEarns, spellExpected, spellStart, spellStep, spellUndo } from './spell';
import type { SpellState } from './spell';

const WORDS = ['FOOD', 'LOST', 'CAB', 'BYE'];
const UNDO_WORDS = ['FOG', 'DOG', 'CALL', 'COLD'];

describe('spellStart', () => {
  test('returns the empty start state', () => {
    const s = spellStart(WORDS);
    expect(s.words).toEqual(['FOOD', 'LOST', 'CAB', 'BYE']);
    expect(s.typed).toBe('');
    expect(s.candidates).toEqual(['FOOD', 'LOST', 'CAB', 'BYE']);
    expect(s.done).toBeNull();
    expect(s.closeCount).toBe(0);
    expect(s.misses).toBe(0);
    expect(s.tiers).toEqual([]);
    expect(s.credited).toEqual([]);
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

  test("records 'tiers' and 'credited' keys for accepted letters", () => {
    const s0 = spellStart(UNDO_WORDS);
    expect(s0.tiers).toEqual([]);
    expect(s0.credited).toEqual([]);

    const s1 = spellStep(s0, 'F', 'exact');
    expect(s1.tiers).toEqual(['exact']);
    expect(s1.credited).toEqual(['0:F']);

    const s2 = spellStep(s1, 'O', 'close');
    expect(s2.tiers).toEqual(['exact', 'close']);
    expect(s2.credited).toEqual(['0:F', '1:O']);
    expect(s2.closeCount).toBe(1);
  });
});

describe('spellUndo', () => {
  test("undo after a wrong-but-accepted first letter restores the full start", () => {
    const s0 = spellStart(UNDO_WORDS);
    const s1 = spellStep(s0, 'D', 'exact');
    expect(s1.typed).toBe('D');
    expect(s1.candidates).toEqual(['DOG']);

    const s2 = spellUndo(s1);
    expect(s2.typed).toBe('');
    expect(s2.candidates).toEqual(['FOG', 'DOG', 'CALL', 'COLD']);
    expect(spellExpected(s2)).toEqual(['F', 'D', 'C']);
    expect(s2.done).toBeNull();
    expect(s2.tiers).toEqual([]);
  });

  test('undo removes only the last letter', () => {
    const s0 = spellStart(UNDO_WORDS);
    const s1 = spellStep(spellStep(s0, 'C', 'exact'), 'O', 'exact');
    expect(s1.typed).toBe('CO');
    expect(s1.candidates).toEqual(['COLD']);

    const s2 = spellUndo(s1);
    expect(s2.typed).toBe('C');
    expect(s2.candidates).toEqual(['CALL', 'COLD']);
    expect(spellExpected(s2)).toEqual(['A', 'O']);
  });

  test("undo of a 'close' letter lowers closeCount; undo of an 'exact' letter does not", () => {
    const s0 = spellStart(UNDO_WORDS);
    const s1 = spellStep(spellStep(s0, 'F', 'exact'), 'O', 'close');
    expect(s1.closeCount).toBe(1);
    expect(s1.credited).toEqual(['0:F', '1:O']);

    const s2 = spellUndo(s1); // removes the close 'O'
    expect(s2.closeCount).toBe(0);
    expect(s2.credited).toEqual(['0:F', '1:O']); // credited stays the same after undo

    const s3 = spellStep(s2, 'O', 'exact');
    expect(s3.credited).toEqual(['0:F', '1:O']); // 1:O already credited, not duplicated
    const s4 = spellUndo(s3); // removes the exact 'O'
    expect(s4.closeCount).toBe(0);
    expect(s4.credited).toEqual(['0:F', '1:O']);
  });

  test('undo with nothing typed returns the same object', () => {
    const s0 = spellStart(UNDO_WORDS);
    expect(spellUndo(s0)).toBe(s0);
  });

  test('undo after done returns the same object', () => {
    let s = spellStart(UNDO_WORDS);
    s = spellStep(s, 'F', 'exact');
    s = spellStep(s, 'O', 'exact');
    s = spellStep(s, 'G', 'exact');
    expect(s.done).toBe('FOG');

    const after = spellUndo(s);
    expect(after).toBe(s);
    expect(after.done).toBe('FOG');
  });

  test('undo does not change misses', () => {
    const s0 = spellStart(UNDO_WORDS);
    const missed = spellStep(s0, 'B', 'exact');
    expect(missed.misses).toBe(1);

    const s1 = spellStep(missed, 'F', 'exact');
    expect(s1.typed).toBe('F');
    const s2 = spellUndo(s1);
    expect(s2.misses).toBe(1);
    expect(s2.typed).toBe('');
  });

  test('undo does not mutate its input', () => {
    let s = spellStart(UNDO_WORDS);
    s = spellStep(s, 'F', 'exact');
    s = spellStep(s, 'O', 'close');
    const before = JSON.parse(JSON.stringify(s));

    const undone = spellUndo(s);
    expect(undone).not.toBe(s);
    expect(JSON.parse(JSON.stringify(s))).toEqual(before);
    expect(s.typed).toBe('FO');
    expect(s.candidates).toEqual(['FOG']);
    expect(s.closeCount).toBe(1);
  });
});

describe('spellEarns', () => {
  test('true for a first-time pair; false for refills and misses', () => {
    const s0 = spellStart(UNDO_WORDS);
    const s1 = spellStep(s0, 'F', 'exact');
    expect(spellEarns(s0, s1)).toBe(true); // 0:F first time

    const back = spellUndo(s1); // credited keeps 0:F
    expect(back.credited).toEqual(['0:F']);

    const refill = spellStep(back, 'F', 'exact'); // same letter again
    expect(refill.typed).toBe('F');
    expect(spellEarns(back, refill)).toBe(false);

    const other = spellStep(back, 'D', 'exact'); // different letter, same position: earns
    expect(other.typed).toBe('D');
    expect(spellEarns(back, other)).toBe(true);

    const next = spellStep(refill, 'O', 'exact'); // a genuinely new pair 1:O
    expect(spellEarns(refill, next)).toBe(true);

    const missed = spellStep(next, 'B', 'exact'); // a miss earns nothing
    expect(missed.misses).toBe(1);
    expect(spellEarns(next, missed)).toBe(false);
  });

  test('DOG/FOG offer: D, undo, F — the corrected F at position 0 earns', () => {
    const s0 = spellStart(UNDO_WORDS);
    const d = spellStep(s0, 'D', 'exact');
    expect(d.typed).toBe('D');
    const undone = spellUndo(d);
    const afterF = spellStep(undone, 'F', 'exact');
    expect(afterF.typed).toBe('F');
    expect(afterF.credited).toEqual(['0:D', '0:F']);
    expect(spellEarns(undone, afterF)).toBe(true);
  });

  test('D, undo, D again earns nothing', () => {
    const s0 = spellStart(UNDO_WORDS);
    const d = spellStep(s0, 'D', 'exact');
    const undone = spellUndo(d);
    const again = spellStep(undone, 'D', 'exact');
    expect(again.credited).toEqual(['0:D']);
    expect(spellEarns(undone, again)).toBe(false);
  });

  test('D, undo, F, undo, D earns nothing; O after that D earns', () => {
    const s0 = spellStart(UNDO_WORDS);
    const d = spellStep(s0, 'D', 'exact');
    const afterF = spellStep(spellUndo(d), 'F', 'exact');
    const undone = spellUndo(afterF);
    expect(undone.credited).toEqual(['0:D', '0:F']);

    const againD = spellStep(undone, 'D', 'exact');
    expect(spellEarns(undone, againD)).toBe(false); // 0:D already credited

    const afterO = spellStep(againD, 'O', 'exact'); // 1:O was never credited
    expect(afterO.typed).toBe('DO');
    expect(spellEarns(againD, afterO)).toBe(true);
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
      tiers: [...s0.tiers],
      credited: [...s0.credited],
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
      tiers: [...s1.tiers],
      credited: [...s1.credited],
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
