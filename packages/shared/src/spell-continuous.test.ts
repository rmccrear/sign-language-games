import { describe, expect, test } from 'bun:test';
import { rankInContext } from './context';
import type { SignLetter } from './hand';
import { makeHand } from './hand-fixtures';
import { holdStep, initialHold } from './hold';
import { createScoreSmoother } from './smooth';
import { spellExpected, spellStart, spellStep } from './spell';
import { spellingScenes } from './spelling-story';

const FRAME_MS = 33;
const HOLD = 750;

/**
 * Spells a word the way a real hand does: it goes straight from one letter to
 * the next and never leaves the frame. Returns what the game accepted.
 */
function spellWithoutDropping(words: readonly string[], word: string): string {
  const smoother = createScoreSmoother();
  let hold = initialHold();
  let spell = spellStart(words);
  let now = 0;
  let seed = 0;
  for (const letter of word) {
    const before = spell.typed;
    for (let t = 0; t < 3000 && spell.typed === before; t += FRAME_MS) {
      now += FRAME_MS;
      const hand = makeHand(letter as SignLetter, { jitter: 0.003, seed: seed++ });
      const top = smoother.update(rankInContext(hand, spellExpected(spell)), now)[0];
      const next = holdStep(hold, { letter: top?.letter ?? null, score: top?.score ?? 0, now }, { holdMs: HOLD });
      if (next.confirmed !== null && hold.confirmed === null) spell = spellStep(spell, next.confirmed, 'exact');
      hold = next;
    }
  }
  return spell.typed;
}

describe('spelling without dropping the hand', () => {
  // Double letters need the repeat hold, and J and Z are drawn: both live in useSignInput.
  for (const scene of spellingScenes) {
    const words = scene.choices.map((choice) => choice.word ?? '');
    for (const word of words.filter((w) => !/(.)\1|[JZ]/.test(w))) {
      test(`${scene.id}: ${word}`, () => expect(spellWithoutDropping(words, word)).toBe(word));
    }
  }
});
