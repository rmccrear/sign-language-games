import { describe, expect, it } from 'bun:test';
import { rankLetters, scoreLetter } from './classify';
import { makeHand } from './hand-fixtures';
import { LM } from './hand';

/** Non-thumb fingers moved `t` of the way from the C pose toward straight B. */
function looseC(t: number, opts = {}) {
  const c = makeHand('C', opts);
  const b = makeHand('B', opts);
  return c.map((p, i) => {
    if (i <= LM.THUMB_TIP) return p; // keep C's wrist + open thumb
    const q = b[i]!;
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t };
  });
}

describe('C: tolerant of a slightly loose C, strict about what is not a C', () => {
  // Real C (Mendeley data): fingertips stay within ~0.8 palm of the thumb.
  // Opening the fingers further makes the hand stop being a C.
  for (const t of [0.1, 0.2]) {
    it(`accepts a C with fingers ${t * 100}% straightened`, () => {
      const hand = looseC(t);
      expect(scoreLetter(hand, 'C').score).toBeGreaterThanOrEqual(0.7);
      expect(rankLetters(hand)[0]!.letter).toBe('C');
    });
  }

  it('accepts a loose C seen rotated and mirrored', () => {
    const hand = looseC(0.15, { rotateDeg: 70, mirror: true });
    expect(rankLetters(hand)[0]!.letter).toBe('C');
  });

  it('still does not call a straight B a C', () => {
    for (const opts of [{}, { rotateDeg: 45 }, { mirror: true }]) {
      const b = makeHand('B', opts);
      expect(scoreLetter(b, 'C').score).toBeLessThan(0.7);
      expect(rankLetters(b)[0]!.letter).toBe('B');
    }
  });

  it('keeps A and D away from C', () => {
    expect(scoreLetter(makeHand('A'), 'C').score).toBeLessThan(0.5);
    expect(scoreLetter(makeHand('D'), 'C').score).toBeLessThan(0.5);
  });

  it('rejects a hand opened well past a C', () => {
    expect(scoreLetter(looseC(0.5), 'C').score).toBeLessThan(0.5);
  });

  it('rejects the open hand and the B hand at every angle', () => {
    for (const opts of [{}, { rotateDeg: 90 }, { mirror: true }]) {
      expect(scoreLetter(makeHand('open', opts), 'C').score).toBeLessThan(0.5);
      expect(scoreLetter(makeHand('B', opts), 'C').score).toBeLessThan(0.5);
    }
  });
});
