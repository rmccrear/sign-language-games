import { describe, expect, test } from 'bun:test';
import { rankInContext } from './context';
import type { HandLandmarks, SignLetter } from './hand';
import { stillHolding, type AcceptedSign } from './hand-change';
import { makeHand } from './hand-fixtures';
import { RELEASE_THRESHOLD, holdStep, initialHold } from './hold';
import { createScoreSmoother } from './smooth';
import { spellExpected, spellStart, spellStep } from './spell';
import { spellingScenes } from './spelling-story';

const FRAME_MS = 33;
const HOLD = 750;

/**
 * Plays hands to the game one frame at a time, the way useSignInput does, and
 * returns what it accepted. `gate` off shows the game before held signs were
 * told apart from new ones.
 */
function play(words: readonly string[], gate = true) {
  const smoother = createScoreSmoother();
  let hold = initialHold();
  let spell = spellStart(words);
  let accepted: AcceptedSign | null = null;
  let now = 0;
  return {
    typed: () => spell.typed,
    frame(hand: HandLandmarks) {
      now += FRAME_MS;
      const last = accepted;
      const raw = rankInContext(hand, spellExpected(spell)).map((g) =>
        gate && last && stillHolding(last, hand, g.letter)
          ? { ...g, score: Math.min(g.score, RELEASE_THRESHOLD - 0.01) }
          : g,
      );
      const top = smoother.update(raw, now)[0];
      const next = holdStep(hold, { letter: top?.letter ?? null, score: top?.score ?? 0, now }, { holdMs: HOLD });
      if (next.confirmed !== null && hold.confirmed === null) {
        spell = spellStep(spell, next.confirmed, 'exact');
        accepted = { letter: next.confirmed, hand };
      }
      hold = next;
    },
  };
}

/** Spells a word the way a real hand does: straight from one letter to the next, never leaving the frame. */
function spellWithoutDropping(words: readonly string[], word: string): string {
  const game = play(words);
  let seed = 0;
  for (const letter of word) {
    const before = game.typed();
    for (let t = 0; t < 3000 && game.typed() === before; t += FRAME_MS) {
      game.frame(makeHand(letter as SignLetter, { jitter: 0.003, seed: seed++ }));
    }
  }
  return game.typed();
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

describe('a sign that is still held', () => {
  // Reported by a player: H, O, O was enough for HOOD. Their loose O counted as D.
  const o = makeHand('O');
  const d = makeHand('D');
  const loose = (t: number): HandLandmarks =>
    o.map((p, i) => ({ x: p.x + (d[i]!.x - p.x) * t, y: p.y + (d[i]!.y - p.y) * t, z: p.z + (d[i]!.z - p.z) * t }));
  const holdLooseO = (gate: boolean) => {
    const game = play(['OD'], gate);
    for (let t = 0; t < 1200; t += FRAME_MS) game.frame(loose(0.2));
    for (let t = 0; t < 3000; t += FRAME_MS) game.frame(loose(0.5));
    return game;
  };

  test('a loosening O used to be accepted as the D after it', () => {
    expect(holdLooseO(false).typed()).toBe('OD');
  });

  test('now it waits for a real D', () => {
    const game = holdLooseO(true);
    expect(game.typed()).toBe('O');
    for (let t = 0; t < 1500; t += FRAME_MS) game.frame(d);
    expect(game.typed()).toBe('OD');
  });
});
