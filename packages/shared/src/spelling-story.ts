/**
 * Spelling Stories: one bundled branching story where every choice is made by
 * fingerspelling a word. Chapters 1 and 2 use the first two letter packs (A-D
 * alone spell almost nothing); each later chapter adds one pack, and every word
 * in it uses one of the new letters.
 *
 * Odd chapters are one scene whose four choices lead to the four scenes (a-d)
 * of the next chapter; those all lead to the following odd chapter:
 *
 *   spell-1 -> spell-2a..d -> spell-3 -> spell-4a..d -> ... -> spell-8a..d -> the end
 *
 * spelling-story.test.ts checks all of this for every scene.
 */
import type { GenreId } from './genres';
import { LETTER_PACKS, type SignLetter } from './hand';
import { spellingPart1 } from './spelling-part1';
import { spellingPart2 } from './spelling-part2';
import { spellingPart3 } from './spelling-part3';
import { spellingPart4 } from './spelling-part4';
import type { StoryScene } from './story';

/** Everything the story picker offers: a genre, or the spelling story. */
export type StoryId = GenreId | 'spelling';

export const SPELLING_STORY = {
  id: 'spelling',
  title: 'Spelling Stories',
  emoji: '🔤',
  blurb: 'Advanced: spell a whole word to choose. Start with ten letters and add more as you go.',
  introSceneId: 'spell-1',
} as const;

/** `nextSceneId` of the last chapter's choices: the story is over. */
export const SPELLING_END_ID = 'spell-end';

export const spellingScenes: readonly StoryScene[] = [
  ...spellingPart1,
  ...spellingPart2,
  ...spellingPart3,
  ...spellingPart4,
];

/** Collectible endings: the four scenes of the last chapter. */
export const spellingEndingIds: readonly string[] = ['a', 'b', 'c', 'd'].map(
  (branch) => `spell-${LETTER_PACKS.length}${branch}`,
);

/** The chapter (1-8) a spelling scene belongs to, or null for any other scene. */
export function spellingChapter(sceneId: string): number | null {
  const match = /^spell-(\d)[a-d]?$/.exec(sceneId);
  return match ? Number(match[1]) : null;
}

/** How many packs the story opens with. */
const OPENING_PACKS = 2;

/** Every letter a chapter's words may use. */
export function spellingLetters(chapter: number): SignLetter[] {
  return LETTER_PACKS.slice(0, Math.max(OPENING_PACKS, chapter)).flat();
}

/** The letters a chapter adds to the one before it (none in chapter 2). */
export function newSpellingLetters(chapter: number): SignLetter[] {
  return chapter === 1 ? spellingLetters(1) : spellingLetters(chapter).slice(spellingLetters(chapter - 1).length);
}
