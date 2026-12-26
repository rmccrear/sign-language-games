import { describe, expect, test } from 'bun:test';
import {
  LETTER_FAMILY,
  gradeInContext,
  rankInContext,
  type ContextGrade,
} from './context';
import { makeHand } from './hand-fixtures';
import { LM, SIGN_LETTERS, STILL_LETTERS, type SignLetter } from './hand';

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
      expect(grade.hints.length).toBeGreaterThan(0);
    }
  });

  test('every inexact grade has a finger hint that names no other letter', () => {
    for (const handLetter of STILL_LETTERS) {
      for (const expected of STILL_LETTERS) {
        const grade = gradeInContext(makeHand(handLetter), expected);
        if (grade.tier === 'exact') continue;
        expect(grade.hints.length).toBeGreaterThan(0);
        for (const hint of grade.hints) {
          expect(hint).not.toMatch(/look(s|ed) like/i);
          const named: string[] = hint.match(/\b[A-Z]\b/g) ?? [];
          expect(named.filter((l) => l !== expected)).toEqual([]);
        }
      }
    }
  });

  test('C and D lead with their usual problem', () => {
    // Move only the thumb tip away from the fingers.
    const thumbAway = (letter: SignLetter, dx: number) =>
      makeHand(letter).map((p, i) => (i === LM.THUMB_TIP ? { ...p, x: p.x + dx } : p));
    expect(gradeInContext(thumbAway('C', -0.12), 'C').hints[0]).toBe(
      'Bring your index finger and thumb closer together',
    );
    expect(gradeInContext(thumbAway('D', -0.12), 'D').hints[0]).toBe(
      'Touch your thumb to your middle fingertip',
    );
  });

  /** Turn a hand about the wrist: yaw turns the palm side-on, tip leans it at the camera. */
  const turned = (letter: SignLetter, yaw: number, tip: number) => {
    // The fixture's palm is narrower than a real one (0.53 of its length, real A: 0.81).
    const narrow = makeHand(letter);
    const hand = narrow.map((p) => ({ ...p, x: narrow[0]!.x + (p.x - narrow[0]!.x) * 1.5 }));
    const wrist = hand[LM.WRIST]!;
    const rad = Math.PI / 180;
    const [cy, sy, ct, st] = [Math.cos(yaw * rad), Math.sin(yaw * rad), Math.cos(tip * rad), Math.sin(tip * rad)];
    return hand.map((p) => {
      const [dx, dy, dz] = [p.x - wrist.x, p.y - wrist.y, p.z - wrist.z];
      const z = dz * cy - dx * sy;
      return { x: wrist.x + dx * cy + dz * sy, y: wrist.y + dy * ct - z * st, z: wrist.z + dy * st + z * ct };
    });
  };
  const PALM = 'Turn your palm to face the camera';
  const UPRIGHT = 'Hold your hand upright, not tipped toward the camera';

  test('a turned or tipped hand is told to turn back first', () => {
    // Graded as T, an A hand fails either way.
    expect(gradeInContext(turned('A', 60, 0), 'T').hints[0]).toBe(PALM);
    expect(gradeInContext(turned('A', 0, 45), 'T').hints[0]).toBe(UPRIGHT);
    const straight = gradeInContext(turned('A', 0, 0), 'T').hints;
    expect(straight.length).toBeGreaterThan(0);
    expect(straight).not.toContain(PALM);
    expect(straight).not.toContain(UPRIGHT);
  });

  test('letters signed side-on or tipped are not told to turn', () => {
    for (const letter of ['C', 'D', 'O', 'F'] as const) {
      expect(gradeInContext(turned('B', 60, 0), letter).hints).not.toContain(PALM);
    }
    for (const letter of ['G', 'H', 'P', 'Q'] as const) {
      expect(gradeInContext(turned('B', 0, 45), letter).hints).not.toContain(UPRIGHT);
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
