/**
 * Spelling Stories: one bundled branching story per genre, where every choice is
 * made by fingerspelling a word. Chapters 1 and 2 use the first two letter packs
 * (A-D alone spell almost nothing); each later chapter adds one pack, and every
 * word in it uses one of the new letters.
 *
 * Odd chapters are one scene whose four choices lead to the four scenes (a-d)
 * of the next chapter; those all lead to the following odd chapter:
 *
 *   <prefix>1 -> <prefix>2a..d -> <prefix>3 -> <prefix>4a..d -> ... -> <prefix>8a..d -> the end
 *
 * The original lighthouse story is 'adventure' and keeps its old scene ids
 * (`spell-1`...), because saved endings refer to them. Every other genre uses
 * ids like `space-spell-1`.
 *
 * spelling-story.test.ts checks all of this for every story.
 */
import type { GenreId } from './genres';
import { SPELLING_CHAPTERS, spellingSceneIds } from './spelling-rules';
import { spellingPart1 } from './spelling-part1';
import { spellingPart2 } from './spelling-part2';
import { spellingPart3 } from './spelling-part3';
import { spellingPart4 } from './spelling-part4';
import { everyday1 } from './spelling/everyday-1';
import { everyday2 } from './spelling/everyday-2';
import { everyday3 } from './spelling/everyday-3';
import { everyday4 } from './spelling/everyday-4';
import { fantasy1 } from './spelling/fantasy-1';
import { fantasy2 } from './spelling/fantasy-2';
import { fantasy3 } from './spelling/fantasy-3';
import { fantasy4 } from './spelling/fantasy-4';
import { mystery1 } from './spelling/mystery-1';
import { mystery2 } from './spelling/mystery-2';
import { mystery3 } from './spelling/mystery-3';
import { mystery4 } from './spelling/mystery-4';
import { space1 } from './spelling/space-1';
import { space2 } from './spelling/space-2';
import { space3 } from './spelling/space-3';
import { space4 } from './spelling/space-4';
import { spooky1 } from './spelling/spooky-1';
import { spooky2 } from './spelling/spooky-2';
import { spooky3 } from './spelling/spooky-3';
import { spooky4 } from './spelling/spooky-4';
import type { StoryScene } from './story';

/** Every spelling story: the original adventure, or one of the genres. */
export type SpellingGenreId = 'adventure' | GenreId;

export interface SpellingStory {
  id: SpellingGenreId;
  title: string;
  emoji: string;
  blurb: string;
  /** Scene ids start with this: `spell-` for adventure, `<genre>-spell-` otherwise. */
  prefix: string;
  introSceneId: string;
  /** Collectible endings: the four scenes of the last chapter. */
  endingIds: readonly string[];
  scenes: readonly StoryScene[];
}

function buildStory(
  id: SpellingGenreId,
  title: string,
  emoji: string,
  blurb: string,
  scenes: readonly StoryScene[],
): SpellingStory {
  const prefix = id === 'adventure' ? 'spell-' : `${id}-spell-`;
  return {
    id,
    title,
    emoji,
    blurb,
    prefix,
    introSceneId: `${prefix}1`,
    endingIds: spellingSceneIds(prefix, SPELLING_CHAPTERS),
    scenes,
  };
}

/** Every spelling story, in the order the picker shows them. */
export const SPELLING_STORIES: readonly SpellingStory[] = [
  buildStory('adventure', 'Adventure', '🗝️', 'A sea chest washes up with your family name on it.', [
    ...spellingPart1,
    ...spellingPart2,
    ...spellingPart3,
    ...spellingPart4,
  ]),
  buildStory('fantasy', 'Fantasy', '🐉', "Somebody has stolen the dragon's fire.", [
    ...fantasy1,
    ...fantasy2,
    ...fantasy3,
    ...fantasy4,
  ]),
  buildStory('space', 'Space', '🚀', 'The beacon that guides every ship home goes dark.', [
    ...space1,
    ...space2,
    ...space3,
    ...space4,
  ]),
  buildStory('mystery', 'Mystery', '🔍', 'A giant bell vanishes from a locked tower.', [
    ...mystery1,
    ...mystery2,
    ...mystery3,
    ...mystery4,
  ]),
  buildStory('spooky', 'Spooky', '👻', 'A light in the empty house blinks at you.', [
    ...spooky1,
    ...spooky2,
    ...spooky3,
    ...spooky4,
  ]),
  buildStory('everyday', 'Everyday', '☕', 'Help a lost dog find his way back to his person.', [
    ...everyday1,
    ...everyday2,
    ...everyday3,
    ...everyday4,
  ]),
];

/** Every scene of every spelling story. */
export const spellingScenes: readonly StoryScene[] = SPELLING_STORIES.flatMap((story) => story.scenes);

export function isSpellingGenreId(value: unknown): value is SpellingGenreId {
  return SPELLING_STORIES.some((story) => story.id === value);
}

export function getSpellingStory(id: SpellingGenreId): SpellingStory {
  const story = SPELLING_STORIES.find((entry) => entry.id === id);
  if (!story) throw new Error(`Unknown spelling story "${id}"`);
  return story;
}
