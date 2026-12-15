/**
 * Spelling (Phase 3): fingerspell one of several words letter by letter.
 * Pure state machine; the UI feeds it confirmed letters.
 *
 * CONTRACT (written by Claude; implementation below by Fireworks).
 */
import type { SignLetter } from './hand';
import { SIGN_LETTERS } from './hand';

export type SpellState = {
  /** The words on offer, upper-case. */
  words: readonly string[];
  /** Letters confirmed so far, upper-case (e.g. "FO"). */
  typed: string;
  /** Words that still start with `typed`, in `words` order. */
  candidates: readonly string[];
  /** The word once `typed` equals one of the candidates exactly; null until then. */
  done: string | null;
  /** How many accepted letters were only 'close'. */
  closeCount: number;
  /** Rejected attempts (a letter that no candidate expects next). */
  misses: number;
};

/** Start: typed '', candidates = words, done null, counters 0. Words are upper-cased. */
export type SpellStart = (words: readonly string[]) => SpellState;

/**
 * The distinct letters some candidate expects next (in candidate order),
 * or [] when done. These are the letters the recognizer should grade.
 */
export type SpellExpected = (s: SpellState) => SignLetter[];

/**
 * Feed one confirmed letter. If done already, returns s unchanged.
 * If `letter` is not in spellExpected(s): misses + 1, nothing else changes.
 * Otherwise typed += letter, candidates filtered by the new prefix,
 * closeCount + 1 when tier is 'close', done = typed if it equals a candidate.
 * Never mutates s.
 */
export type SpellStep = (s: SpellState, letter: SignLetter, tier: 'exact' | 'close') => SpellState;

const VALID_LETTERS: ReadonlySet<string> = new Set<string>(SIGN_LETTERS);

export const spellStart: SpellStart = (words) => {
  const upper = words.map((w) => w.toUpperCase());
  return {
    words: upper,
    typed: '',
    candidates: [...upper],
    done: null,
    closeCount: 0,
    misses: 0,
  };
};

export const spellExpected: SpellExpected = (s) => {
  if (s.done !== null) return [];
  const out: SignLetter[] = [];
  const seen = new Set<string>();
  for (const word of s.candidates) {
    const next = word[s.typed.length];
    if (next === undefined) continue;
    if (!VALID_LETTERS.has(next)) continue;
    if (seen.has(next)) continue;
    seen.add(next);
    out.push(next as SignLetter);
  }
  return out;
};

export const spellStep: SpellStep = (s, letter, tier) => {
  if (s.done !== null) return s;
  if (!spellExpected(s).includes(letter)) {
    return { ...s, misses: s.misses + 1 };
  }
  const typed = s.typed + letter;
  const candidates = s.candidates.filter((w) => w.startsWith(typed));
  const done = candidates.includes(typed) ? typed : null;
  return {
    ...s,
    typed,
    candidates,
    done,
    closeCount: s.closeCount + (tier === 'close' ? 1 : 0),
  };
};
