import { describe, expect, test } from 'bun:test';
import { LETTER_PACKS } from './hand';
import { spellingPart1 } from './spelling-part1';
import { spellingPart2 } from './spelling-part2';
import { spellingPart3 } from './spelling-part3';
import { spellingPart4 } from './spelling-part4';
import {
  SPELLING_END_ID,
  SPELLING_STORY,
  newSpellingLetters,
  spellingChapter,
  spellingEndingIds,
  spellingLetters,
  spellingScenes,
} from './spelling-story';
import { getScene, splitCue, validateScene, type StoryScene } from './story';

const BRANCHES = ['a', 'b', 'c', 'd'];
const LAST = LETTER_PACKS.length;
const idsOf = (chapter: number) =>
  chapter % 2 === 1 ? [`spell-${chapter}`] : BRANCHES.map((b) => `spell-${chapter}${b}`);

/** Every broken rule, in words, so whoever writes the story can fix it. */
function problems(scenes: readonly StoryScene[], chapters: readonly number[]): string[] {
  const out: string[] = [];
  const expectedIds = chapters.flatMap(idsOf);
  if (scenes.map((s) => s.id).join() !== expectedIds.join()) {
    out.push(`scene ids must be exactly, in order: ${expectedIds.join(', ')}`);
  }
  const used = new Set<string>();
  for (const scene of scenes) {
    const chapter = spellingChapter(scene.id);
    if (chapter === null) continue;
    const allowed = spellingLetters(chapter);
    const fresh = newSpellingLetters(chapter) as readonly string[];
    const valid = validateScene(scene, allowed);
    if (!valid.ok) out.push(...valid.errors);
    if (scene.prompt.length < 40 || scene.prompt.length > 220) {
      out.push(`${scene.id}: prompt must be 40-220 characters, is ${scene.prompt.length}`);
    }
    scene.choices.forEach((choice, i) => {
      const at = `${scene.id} choice ${choice.id}`;
      const word = choice.word ?? '';
      if (!/^[A-Z]{3,6}$/.test(word)) out.push(`${at}: word "${word}" must be 3-6 capital letters`);
      if (chapter > 2 && ![...word].some((l) => fresh.includes(l))) {
        out.push(`${at}: word "${word}" must use at least one of this chapter's new letters ${fresh.join(' ')}`);
      }
      if (used.has(word)) out.push(`${at}: word "${word}" is already used; every word must be different`);
      used.add(word);
      if (!splitCue(choice.text, word)) {
        out.push(`${at}: text must contain "${word}" as a whole word (any case): "${choice.text}"`);
      }
      if (choice.text.length > 90) out.push(`${at}: text must be at most 90 characters`);
      if (choice.cue !== undefined) out.push(`${at}: must not have a cue`);
      const next =
        chapter === LAST
          ? SPELLING_END_ID
          : chapter % 2 === 1
            ? `spell-${chapter + 1}${BRANCHES[i]}`
            : `spell-${chapter + 1}`;
      if (choice.nextSceneId !== next) out.push(`${at}: nextSceneId must be "${next}"`);
    });
  }
  for (const chapter of chapters) {
    const words = scenes
      .filter((s) => spellingChapter(s.id) === chapter)
      .flatMap((s) => s.choices.map((c) => c.word ?? ''))
      .join('');
    // The ten opening letters are shared between chapters 1 and 2.
    if (chapter === 1) continue;
    const missing = newSpellingLetters(chapter).filter((l) => !words.includes(l));
    if (missing.length) out.push(`chapter ${chapter}: no word uses the new letter(s) ${missing.join(', ')}`);
  }
  return out;
}

describe('spelling story parts', () => {
  test('part 1 (chapters 1 and 2)', () => expect(problems(spellingPart1, [1, 2])).toEqual([]));
  test('part 2 (chapters 3 and 4)', () => expect(problems(spellingPart2, [3, 4])).toEqual([]));
  test('part 3 (chapters 5 and 6)', () => expect(problems(spellingPart3, [5, 6])).toEqual([]));
  test('part 4 (chapters 7 and 8)', () => expect(problems(spellingPart4, [7, 8])).toEqual([]));
});

describe('spelling story as a whole', () => {
  test('every rule holds across all the parts', () => {
    expect(problems(spellingScenes, [1, 2, 3, 4, 5, 6, 7, 8])).toEqual([]);
  });

  test('every path from the opening spells one word per chapter, then ends', () => {
    const walk = (id: string, chapter: number): void => {
      if (id === SPELLING_END_ID) return expect(chapter).toBe(LAST + 1);
      const scene = getScene(id);
      expect(scene, id).toBeDefined();
      expect(spellingChapter(id)).toBe(chapter);
      for (const choice of scene!.choices) {
        expect(choice.word, `${id} ${choice.id}`).toBeTruthy();
        walk(choice.nextSceneId, chapter + 1);
      }
    };
    walk(SPELLING_STORY.introSceneId, 1);
  });

  test('opens with ten letters, then adds one pack per chapter', () => {
    expect(spellingLetters(1).join('')).toBe('ABCDOLIYFG');
    expect(newSpellingLetters(1)).toEqual(spellingLetters(1));
    expect(newSpellingLetters(2)).toEqual([]);
    expect(newSpellingLetters(3).join('')).toBe('TSE');
    expect(newSpellingLetters(8).join('')).toBe('JZ');
  });

  test('the endings are the last chapter', () => {
    expect([...spellingEndingIds]).toEqual(idsOf(LAST));
  });

  test('other stories have no chapter', () => {
    expect(spellingChapter('intro')).toBeNull();
    expect(spellingChapter(SPELLING_END_ID)).toBeNull();
  });
});
