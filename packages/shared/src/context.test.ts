import { describe, expect, test } from 'bun:test';
import {
  LETTER_FAMILY,
  gradeInContext,
  rankInContext,
  type ContextGrade,
} from './context';
import { makeHand } from './hand-fixtures';
import { SIGN_LETTERS, STILL_LETTERS, type SignLetter } from './hand';

function first(grades: readonly ContextGrade[]): ContextGrade {
  const grade = grades[0];
  if (!grade) throw new Error('expected at least one grade');
  return grade;
}

describe('LETTER_FAMILY', () => {
  test('covers every SIGN_LETTERS letter exactly once', () => {
    expect(Object.keys(LETTER_FAMILY)).toHaveLength(SIGN_LETTERS.length);
    expect(Object.keys(LETTER_FAMILY).sort()).toEqual([...SIGN_LETTERS].sort());
    for (const letter of SIGN_LETTERS) {
      expect(LETTER_FAMILY[letter]).toBeDefined();
    }
  });
});

describe('gradeInContext', () => {
  test('grades each letter exact on its own fixture', () => {
    for (const letter of STILL_LETTERS) {
      const plain = gradeInContext(makeHand(letter), letter);
      expect(plain.tier).toBe('exact');
      const mirrored = gradeInContext(makeHand(letter, { mirror: true }), letter);
      expect(mirrored.tier).toBe('exact');
    }
  });

  test('rescues a fist-family lookalike as close with coaching', () => {
    const cases: readonly [SignLetter, SignLetter, SignLetter][] = [
      ['A', 'T', 'A'],
      ['A', 'S', 'A'],
      ['A', 'E', 'A'],
      ['S', 'T', 'S'],
    ];
    for (const [handLetter, expected, lookalike] of cases) {
      const grade = gradeInContext(makeHand(handLetter), expected);
      expect(grade.tier).toBe('close');
      expect(grade.lookalike).toBe(lookalike);
      expect(grade.hints[0]?.startsWith(`Close! That looked like ${lookalike}`)).toBe(true);
    }
  });

  test('different family is a miss', () => {
    expect(gradeInContext(makeHand('B'), 'T').tier).toBe('miss');
    expect(gradeInContext(makeHand('open'), 'A').tier).toBe('miss');
  });

  test('score matches the documented tier source', () => {
    const close = gradeInContext(makeHand('A'), 'T');
    expect(close.tier).toBe('close');
    expect(close.score).toBe(close.familyScore);

    const exact = gradeInContext(makeHand('F'), 'F');
    expect(exact.tier).toBe('exact');
    expect(exact.score).toBe(exact.exactScore);

    const miss = gradeInContext(makeHand('B'), 'T');
    expect(miss.tier).toBe('miss');
    expect(miss.score).toBe(miss.exactScore);
  });
});

describe('rankInContext', () => {
  test('puts exact first', () => {
    const top = first(rankInContext(makeHand('F'), ['F', 'L', 'C', 'B']));
    expect(top.letter).toBe('F');
    expect(top.tier).toBe('exact');
  });

  test('uses context to prefer the only fist-family candidate', () => {
    const top = first(rankInContext(makeHand('A'), ['T', 'L', 'C', 'B']));
    expect(top.letter).toBe('T');
    expect(top.tier).toBe('close');
  });

  test('dedupes expected letters, first occurrence wins', () => {
    const ranked = rankInContext(makeHand('A'), ['T', 'T', 'L', 'L', 'T']);
    expect(ranked.map((grade) => grade.letter)).toEqual(['T', 'L']);
  });
});
