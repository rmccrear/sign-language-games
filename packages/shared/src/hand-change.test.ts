import { describe, expect, test } from 'bun:test';
import { gradeInContext } from './context';
import { STILL_LETTERS, isMotionLetter, type HandLandmarks, type SignLetter } from './hand';
import { HAND_CHANGE_MIN, handChange, stillHolding, type AcceptedSign } from './hand-change';
import { makeHand } from './hand-fixtures';
import { spellingScenes } from './spelling-story';

/** Linear interpolation between two hands: t=0 is `a`, t=1 is `b`. */
function blend(a: HandLandmarks, b: HandLandmarks, t: number): HandLandmarks {
  return a.map((point, i) => {
    const other = b[i];
    if (!other) throw new Error(`Hand is missing landmark ${i}`);
    return {
      x: point.x + (other.x - point.x) * t,
      y: point.y + (other.y - point.y) * t,
      z: point.z + (other.z - point.z) * t,
    };
  });
}

describe('the reported bug: a held O accepted again as D', () => {
  const o = makeHand('O');
  const d = makeHand('D');
  const accepted: AcceptedSign = { letter: 'O', hand: o };

  test('a hand blended 0.2 toward D has not really changed', () => {
    expect(handChange(accepted, blend(o, d, 0.2), 'D')).toBeLessThan(HAND_CHANGE_MIN);
    expect(stillHolding(accepted, blend(o, d, 0.2), 'D')).toBe(true);
  });

  test('a jittered O is still holding', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      expect(stillHolding(accepted, makeHand('O', { jitter: 0.01, seed }), 'D')).toBe(true);
    }
  });

  test('a real D is not still holding', () => {
    expect(stillHolding(accepted, makeHand('D', { jitter: 0.01, seed: 6 }), 'D')).toBe(false);
  });
});

describe('the bug context grading cannot see', () => {
  const o = makeHand('O');
  const d = makeHand('D');
  // Accepted as O while already slightly loose.
  const accepted: AcceptedSign = { letter: 'O', hand: blend(o, d, 0.2) };
  // Then loosened further without ever leaving the O pose family.
  const loosened = blend(o, d, 0.5);

  test('context grading accepts the loosened hand as an exact D', () => {
    expect(gradeInContext(loosened, 'D').tier).toBe('exact');
  });

  test('yet it is still the same hand, so stillHolding is true', () => {
    expect(stillHolding(accepted, loosened, 'D')).toBe(true);
  });
});

describe('adjacent letter pairs in story words', () => {
  // Each variant perturbs BOTH hands of a pair the same way, on top of jitter.
  const variants = [
    { name: 'plain', options: (seed: number) => ({ jitter: 0.01, seed }) },
    { name: 'mirrored', options: (seed: number) => ({ jitter: 0.01, seed, mirror: true }) },
    { name: 'rotated 15', options: (seed: number) => ({ jitter: 0.01, seed, rotateDeg: 15 }) },
    { name: 'rotated -15', options: (seed: number) => ({ jitter: 0.01, seed, rotateDeg: -15 }) },
    {
      name: 'scaled and translated',
      // Jitter is in image units: shrink it with the hand.
      options: (seed: number) => ({ jitter: 0.006, seed, scale: 0.6, translate: { x: 0.05, y: -0.04 } }),
    },
  ];

  test('holding the current letter is still holding; the next letter is not', () => {
    const failures: string[] = [];
    const seeds = [11, 22, 33, 44, 55];
    const seen = new Set<string>();
    for (const scene of spellingScenes) {
      const words = scene.choices.map((choice) => choice.word ?? '');
      for (const word of words) {
        for (let i = 0; i + 1 < word.length; i++) {
          const current = word[i] as SignLetter | undefined;
          const next = word[i + 1] as SignLetter | undefined;
          if (current === undefined || next === undefined) continue;
          if (current === next) continue;
          if (isMotionLetter(current) || isMotionLetter(next)) continue;
          const pair = `${current}${next}`;
          if (seen.has(pair)) continue;
          seen.add(pair);
          for (const variant of variants) {
            for (const seed of seeds) {
              const acceptedHand = makeHand(current, variant.options(seed));
              const accepted: AcceptedSign = { letter: current, hand: acceptedHand };
              // The same sign is held: a new frame, with its own wobble.
              const heldHand = makeHand(current, variant.options(seed + 500));
              if (!stillHolding(accepted, heldHand, next)) {
                failures.push(`${pair} (${variant.name}, seed ${seed}): held hand counted as changed`);
              }
              const nextHand = makeHand(next, variant.options(seed + 1000));
              if (stillHolding(accepted, nextHand, next)) {
                failures.push(`${pair} (${variant.name}, seed ${seed}): next letter counted as holding`);
              }
            }
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});

describe('double letters', () => {
  for (const letter of STILL_LETTERS) {
    test(`${letter}${letter} is never still holding`, () => {
      const accepted: AcceptedSign = {
        letter,
        hand: makeHand(letter, { jitter: 0.01, seed: 1 }),
      };
      expect(stillHolding(accepted, makeHand(letter, { jitter: 0.01, seed: 2 }), letter)).toBe(false);
    });
  }
});
