import { describe, expect, test } from 'bun:test';
import {
  SPELLING_CHAPTERS,
  SPELLING_END_ID,
  newSpellingLetters,
  spellingChapter,
  spellingLetters,
  spellingProblems,
} from './spelling-rules';
import {
  SPELLING_STORIES,
  getSpellingStory,
  isSpellingGenreId,
  spellingScenes,
  type SpellingGenreId,
} from './spelling-story';
import { getScene } from './story';

const CHAPTERS = [1, 2, 3, 4, 5, 6, 7, 8];

describe('spelling stories', () => {
  test('every story follows the spelling rules', () => {
    for (const story of SPELLING_STORIES) {
      expect(spellingProblems(story.scenes, story.prefix ?? story.prefix, CHAPTERS), story.id).toEqual([]);
    }
  });

  test('every path spells one word per chapter, then ends in that story\'s endings', () => {
    for (const story of SPELLING_STORIES) {
      const walk = (id: string, chapter: number, from: string): void => {
        if (id === SPELLING_END_ID) {
          expect(chapter, story.id).toBe(SPELLING_CHAPTERS + 1);
          expect(story.endingIds, story.id).toContain(from);
          return;
        }
        const scene = getScene(id);
        expect(scene, `${story.id}: ${id}`).toBeDefined();
        expect(spellingChapter(id), `${story.id}: ${id}`).toBe(chapter);
        for (const choice of scene!.choices) {
          expect(choice.word, `${story.id}: ${id} ${choice.id}`).toBeTruthy();
          walk(choice.nextSceneId, chapter + 1, id);
        }
      };
      walk(story.introSceneId, 1, story.introSceneId);
    }
  });

  test('scene ids are unique across all the stories', () => {
    const ids = spellingScenes.map((scene) => scene.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('adventure keeps its original scene ids', () => {
    const adventure = getSpellingStory('adventure');
    expect(adventure.prefix).toBe('spell-');
    expect(adventure.introSceneId).toBe('spell-1');
    expect(adventure.endingIds).toEqual(['spell-8a', 'spell-8b', 'spell-8c', 'spell-8d']);
  });

  test('spellingProblems reports a broken story', () => {
    const story = getSpellingStory('fantasy');
    const broken = story.scenes.map((scene, index) =>
      index === 0
        ? {
            ...scene,
            choices: scene.choices.map((choice, choiceIndex) =>
              choiceIndex === 0 ? { ...choice, word: 'ZAP' } : choice,
            ),
          }
        : scene,
    );
    const problems = spellingProblems(broken, story.prefix, CHAPTERS);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.some((problem) => problem.includes('ZAP'))).toBe(true);
  });

  test('opens with ten letters, then adds one pack per chapter', () => {
    expect(spellingLetters(1).join('')).toBe('ABCDOLIYFG');
    expect(newSpellingLetters(1)).toEqual(spellingLetters(1));
    expect(newSpellingLetters(2)).toEqual([]);
    expect(newSpellingLetters(3).join('')).toBe('TSE');
    expect(newSpellingLetters(8).join('')).toBe('JZ');
  });

  test('other stories have no chapter', () => {
    expect(spellingChapter('intro')).toBeNull();
    expect(spellingChapter(SPELLING_END_ID)).toBeNull();
  });

  test('isSpellingGenreId knows every story and nothing else', () => {
    for (const story of SPELLING_STORIES) expect(isSpellingGenreId(story.id)).toBe(true);
    expect(isSpellingGenreId('spelling')).toBe(false);
    expect(isSpellingGenreId(undefined)).toBe(false);
  });

  test('getSpellingStory throws on an unknown id', () => {
    expect(() => getSpellingStory('nope' as unknown as SpellingGenreId)).toThrow();
  });
});
