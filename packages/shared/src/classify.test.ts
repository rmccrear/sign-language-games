import { describe, expect, test } from 'bun:test';
import { MATCH_THRESHOLD, MOTION_LETTERS, STILL_LETTERS, type SignLetter } from './hand';
import { rankLetters, scoreLetter } from './classify';
import { makeHand, type MakeHandOptions } from './hand-fixtures';
import { LETTER_FAMILY } from './context';

const LETTERS: readonly SignLetter[] = STILL_LETTERS;
const FIST_FAMILY: readonly SignLetter[] = ['A', 'S', 'T', 'E', 'M', 'N'];
/** Letters where the direction the hand points is part of the sign. */
const POINTING: readonly SignLetter[] = ['U', 'H', 'V', 'K', 'P', 'Q', 'G', 'D'];

const TRANSFORMS: MakeHandOptions[] = [
  {},
  { scale: 0.5 },
  { scale: 2 },
  { rotateDeg: 25 },
  { rotateDeg: -25 },
  { rotateDeg: 90 },
  { rotateDeg: -90 },
  { mirror: true },
  { translate: { x: 0.2, y: -0.1 } },
  ...[1, 2, 3, 4, 5].map((seed) => ({ jitter: 0.004, seed })),
];

describe('classify letters', () => {
  for (const letter of LETTERS) {
    test(`${letter} matches and ranks first across transforms`, () => {
      for (const opts of TRANSFORMS) {
        // A quarter turn makes these a different letter (U becomes H).
        if (POINTING.includes(letter) && Math.abs(opts.rotateDeg ?? 0) === 90) continue;
        const hand = makeHand(letter, opts);
        const own = scoreLetter(hand, letter);
        expect(own.score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);

        const ranked = rankLetters(hand);
        expect(ranked[0]?.letter).toBe(letter);

        const rankedOwn = ranked.find((r) => r.letter === letter);
        expect(rankedOwn?.score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
      }
    });
  }

  test('no false positives between letters', () => {
    const options: MakeHandOptions[] = [{}, { mirror: true }];
    for (const pose of STILL_LETTERS) {
      for (const opts of options) {
        const hand = makeHand(pose, opts);
        for (const other of STILL_LETTERS) {
          if (other === pose) continue;
          if (LETTER_FAMILY[pose] === LETTER_FAMILY[other]) continue;
          expect(scoreLetter(hand, other).score).toBeLessThan(MATCH_THRESHOLD);
        }
      }
    }
  });

  test('fist family: own letter ranks first', () => {
    for (const pose of FIST_FAMILY) {
      for (const opts of [{}, { mirror: true }] as MakeHandOptions[]) {
        const hand = makeHand(pose, opts);
        const ranked = rankLetters(hand, FIST_FAMILY);
        expect(ranked[0]?.letter).toBe(pose);
      }
    }
  });

  test('the direction of the hand decides U/H, K/P and G/Q', () => {
    const passes = (pose: SignLetter, rotateDeg: number, as: SignLetter) =>
      scoreLetter(makeHand(pose, { rotateDeg }), as).score >= MATCH_THRESHOLD;
    expect(passes('U', 90, 'H')).toBe(true);
    expect(passes('U', 90, 'U')).toBe(false);
    expect(passes('U', 0, 'H')).toBe(false);
    expect(passes('K', 0, 'P')).toBe(false);
    expect(passes('K', 130, 'K')).toBe(false);
    expect(passes('Q', 0, 'G')).toBe(false);
    expect(passes('G', -90, 'G')).toBe(true);
    expect(passes('G', -90, 'Q')).toBe(false);
  });

  test('open and fist are rejected appropriately', () => {
    const open = makeHand('open');
    for (const letter of ['A', 'C', 'D'] as const) {
      expect(scoreLetter(open, letter).score).toBeLessThan(MATCH_THRESHOLD);
    }
    for (const letter of ['O', 'L', 'I', 'Y', 'F', 'G', 'T', 'S', 'E'] as const) {
      expect(scoreLetter(open, letter).score).toBeLessThan(MATCH_THRESHOLD);
    }

    const fist = makeHand('fist');
    for (const letter of ['O', 'L', 'I', 'Y', 'F', 'G'] as const) {
      expect(scoreLetter(fist, letter).score).toBeLessThan(MATCH_THRESHOLD);
    }

    const fistRanked = rankLetters(makeHand('fist'));
    expect(fistRanked[0]?.letter).not.toBe('B');
  });

  test('rankLetters respects candidates and sorts descending', () => {
    const hand = makeHand('C');
    const candidates: readonly SignLetter[] = ['A', 'C', 'D'];
    const ranked = rankLetters(hand, candidates);

    expect(ranked.map((r) => r.letter).sort()).toEqual([...candidates].sort());
    expect(ranked[0]?.letter).toBe('C');

    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1]!.score).toBeGreaterThanOrEqual(ranked[i]!.score);
    }

    expect(rankLetters(hand).map((r) => r.letter).sort()).toEqual([...STILL_LETTERS].sort());
  });

  test('one frame never counts as a motion letter', () => {
    for (const letter of MOTION_LETTERS) {
      expect(scoreLetter(makeHand(letter), letter).score).toBe(0);
    }
  });

  test('low-confidence scores include hints', () => {
    for (const pose of ['open', 'fist'] as const) {
      const hand = makeHand(pose);
      for (const letter of STILL_LETTERS) {
        const result = scoreLetter(hand, letter);
        if (result.score < MATCH_THRESHOLD) {
          expect(result.hints.length).toBeGreaterThan(0);
        }
      }
    }
  });
});
