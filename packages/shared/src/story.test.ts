import { describe, expect, test } from 'bun:test';
import { GENRES, genreScenes, isGenreId } from './genres';
import { SIGN_LETTERS, STILL_LETTERS } from './hand';
import {
  CHOICE_IDS,
  INTRO_SCENE_ID,
  findRepeats,
  genreEndingIds,
  getScene,
  isSameOption,
  scenes,
  splitCue,
  validateScene,
  type SceneValidation,
  type StoryChoice,
  type StoryScene,
} from './story';

function makeChoice(id: StoryChoice['id'], overrides: Partial<StoryChoice> = {}): StoryChoice {
  return {
    id,
    intent: `intent ${id}`,
    text: `text for choice ${id}`,
    nextSceneId: INTRO_SCENE_ID,
    ...overrides,
  };
}

function makeScene(choices: StoryChoice[]): StoryScene {
  return { id: 'test-scene', prompt: 'A test prompt.', choices };
}

function validChoices(): StoryChoice[] {
  return [
    makeChoice('A', { intent: 'express a need' }),
    makeChoice('B', { intent: 'ask direction' }),
    makeChoice('C', { intent: 'transport' }),
    makeChoice('D', { intent: 'exit politely' }),
  ];
}

function errorsOf(result: SceneValidation): string[] {
  return result.ok ? [] : result.errors;
}

describe('validateScene', () => {
  test('rejects a scene whose prompt is missing or blank', () => {
    const scene = getScene(INTRO_SCENE_ID)!;
    for (const prompt of ['', '   ', undefined]) {
      const result = validateScene({ ...scene, prompt } as StoryScene);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.join(' ')).toContain('non-empty prompt');
    }
  });

  test('accepts a well-formed scene', () => {
    expect(validateScene(makeScene(validChoices()))).toEqual({ ok: true });
  });

  test('accepts every scene in the bundled story', () => {
    expect(scenes.length).toBeGreaterThan(0);
    for (const scene of scenes) {
      expect(validateScene(scene)).toEqual({ ok: true });
    }
  });

  test('exposes the expected choice ids', () => {
    expect(CHOICE_IDS).toEqual(['A', 'B', 'C', 'D']);
  });

  test('rejects a scene that does not have exactly four choices', () => {
    const tooFew = validateScene(makeScene(validChoices().slice(0, 3)));
    expect(tooFew.ok).toBe(false);
    expect(errorsOf(tooFew).join(' ')).toContain('exactly 4 choices');

    const tooMany = validateScene(
      makeScene([...validChoices(), makeChoice('A', { intent: 'extra intent' })]),
    );
    expect(tooMany.ok).toBe(false);
    expect(errorsOf(tooMany).join(' ')).toContain('exactly 4 choices');
  });

  test('rejects duplicate choice ids', () => {
    const choices = [
      makeChoice('A'),
      makeChoice('A', { intent: 'another intent' }),
      makeChoice('B'),
      makeChoice('C'),
    ];
    const result = validateScene(makeScene(choices));
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('duplicate id');
  });

  test('rejects choice ids outside of A, B, C, D', () => {
    const choices = [
      makeChoice('A'),
      makeChoice('B'),
      makeChoice('C'),
      makeChoice('A', { id: 'E' as unknown as StoryChoice['id'], intent: 'bogus' }),
    ];
    const result = validateScene(makeScene(choices));
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('invalid id');
  });

  test('rejects duplicate intents regardless of casing', () => {
    const choices = [
      makeChoice('A', { intent: 'Ask Direction' }),
      makeChoice('B', { intent: 'ask direction' }),
      makeChoice('C', { intent: 'transport' }),
      makeChoice('D', { intent: 'exit politely' }),
    ];
    const result = validateScene(makeScene(choices));
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('duplicate intent');
  });

  test('rejects empty or whitespace-only intents', () => {
    const choices = [
      makeChoice('A', { intent: '   ' }),
      makeChoice('B'),
      makeChoice('C'),
      makeChoice('D'),
    ];
    const result = validateScene(makeScene(choices));
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('non-empty intent');
  });

  test('rejects empty or whitespace-only choice text', () => {
    const choices = [
      makeChoice('A'),
      makeChoice('B', { text: '  ' }),
      makeChoice('C'),
      makeChoice('D'),
    ];
    const result = validateScene(makeScene(choices));
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('non-empty text');
  });
});

describe('story', () => {
  test('getScene returns the intro scene with four intent-distinct choices', () => {
    const intro = getScene(INTRO_SCENE_ID);
    expect(intro).toBeDefined();
    expect(intro?.id).toBe(INTRO_SCENE_ID);
    expect(intro?.choices).toHaveLength(4);
    const intents = (intro?.choices ?? []).map((choice) => choice.intent.toLowerCase());
    expect(new Set(intents).size).toBe(4);
  });

  test('every choice points at a scene that exists', () => {
    for (const scene of scenes) {
      for (const choice of scene.choices) {
        expect(getScene(choice.nextSceneId)).toBeDefined();
      }
    }
  });

  test('every genre opens on its own scene and has four endings that loop back to it', () => {
    for (const genre of GENRES) {
      expect(getScene(genre.introSceneId)).toBeDefined();
      const endings = genreEndingIds(genre.id);
      expect(new Set(endings).size).toBe(4);
      for (const id of endings) {
        const choices = getScene(id)?.choices ?? [];
        expect(choices).toHaveLength(4);
        expect(choices.every((choice) => choice.nextSceneId === genre.introSceneId)).toBe(true);
      }
    }
  });

  test('scene ids are unique and every scene belongs to a genre', () => {
    expect(new Set(genreScenes.map((scene) => scene.id)).size).toBe(genreScenes.length);
    const reachable = GENRES.flatMap((g) => [g.introSceneId, ...genreEndingIds(g.id)]);
    expect([...reachable].sort()).toEqual(scenes.map((scene) => scene.id).sort());
  });

  test('isGenreId only accepts known genres', () => {
    expect(isGenreId('space')).toBe(true);
    expect(isGenreId('western')).toBe(false);
    expect(isGenreId(null)).toBe(false);
  });

  test('getScene returns undefined for unknown ids', () => {
    expect(getScene('does-not-exist')).toBeUndefined();
  });
});

describe('spelling words', () => {
  test('every bundled scene has four words with distinct first letters', () => {
    expect(scenes.length).toBeGreaterThan(0);
    for (const scene of scenes) {
      const words = scene.choices.map((choice) => choice.word);
      expect(words).toHaveLength(4);
      for (const word of words) {
        expect(typeof word).toBe('string');
        expect((word ?? '').length).toBeGreaterThanOrEqual(2);
      }
      const firstLetters = words.map((word) => (word ?? '').charAt(0));
      expect(new Set(firstLetters).size).toBe(4);
    }
  });

  test('rejects a scene where only some choices have a word', () => {
    const choices = [
      makeChoice('A', { intent: 'express a need', word: 'FOOD' }),
      makeChoice('B', { intent: 'ask direction' }),
      makeChoice('C', { intent: 'transport' }),
      makeChoice('D', { intent: 'exit politely' }),
    ];
    const result = validateScene(makeScene(choices));
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('missing a word');
  });

  test('rejects a word containing a letter the game cannot recognize', () => {
    const choices = [
      makeChoice('A', { intent: 'express a need', word: 'FOOD' }),
      makeChoice('B', { intent: 'ask direction', word: 'LOST' }),
      makeChoice('C', { intent: 'transport', word: 'CAB' }),
      makeChoice('D', { intent: 'exit politely', word: 'BUZZ' }),
    ];
    const result = validateScene(makeScene(choices), STILL_LETTERS);
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('uses letters the game cannot recognize yet');
  });

  test('rejects a word using a letter outside the allowed letters', () => {
    const choices = [
      makeChoice('A', { intent: 'express a need', word: 'FOOD' }),
      makeChoice('B', { intent: 'ask direction', word: 'LOST' }),
      makeChoice('C', { intent: 'transport', word: 'CAB' }),
      makeChoice('D', { intent: 'exit politely', word: 'BYE' }),
    ];
    const scene = makeScene(choices);
    const withoutY = SIGN_LETTERS.filter((letter) => letter !== 'Y');
    const result = validateScene(scene, withoutY);
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('uses letters the game cannot recognize yet');
    expect(validateScene(scene)).toEqual({ ok: true });
  });

  test('rejects words that start with the same letter', () => {
    const choices = [
      makeChoice('A', { intent: 'express a need', word: 'FOOD' }),
      makeChoice('B', { intent: 'ask direction', word: 'FOLD' }),
      makeChoice('C', { intent: 'transport', word: 'CAB' }),
      makeChoice('D', { intent: 'exit politely', word: 'BYE' }),
    ];
    const result = validateScene(makeScene(choices));
    expect(result.ok).toBe(false);
    expect(errorsOf(result).join(' ')).toContain('words must start with different letters');
  });

  test('accepts a scene with no words at all', () => {
    expect(validateScene(makeScene(validChoices()))).toEqual({ ok: true });
  });
});

describe('cues', () => {
  const cued = () => [
    makeChoice('A', { text: 'Offer it an apple.', cue: 'Apple' }),
    makeChoice('B', { text: 'Shout "Boo!" loudly.', cue: 'Boo' }),
    makeChoice('C', { text: 'Follow the cat.', cue: 'Cat' }),
    makeChoice('D', { text: 'Dash away.', cue: 'Dash' }),
  ];

  test('every bundled choice has a cue', () => {
    for (const scene of scenes) {
      for (const choice of scene.choices) expect(choice.cue ?? '').not.toBe('');
    }
  });

  test('accepts cues that match their letter and text', () => {
    expect(validateScene(makeScene(cued()))).toEqual({ ok: true });
  });

  test('rejects a missing cue, a wrong letter, and a cue that is not in the text', () => {
    const [a, b, c, d] = cued() as [StoryChoice, StoryChoice, StoryChoice, StoryChoice];
    const errors = (changed: StoryChoice) =>
      errorsOf(validateScene(makeScene([a, changed, c, d]))).join(' ');
    expect(errors({ ...b, cue: undefined })).toContain('missing a cue');
    expect(errors({ ...b, cue: 'Shout' })).toContain("must start with the choice's letter B");
    expect(errors({ ...b, cue: 'Bat' })).toContain("appear in the choice's text");
  });

  test('splitCue finds whole words only, ignoring case', () => {
    expect(splitCue('Shout "Boo!" now', 'boo')).toEqual({ before: 'Shout "', match: 'Boo', after: '!" now' });
    expect(splitCue('Look in the category list', 'cat')).toBeNull();
    expect(splitCue('Anything', '.*')).toBeNull();
  });
});

describe('new options on each scene change', () => {
  test('no ending repeats an option or word from its opening', () => {
    for (const genre of GENRES) {
      const opening = getScene(genre.introSceneId)?.choices ?? [];
      for (const id of genreEndingIds(genre.id)) {
        expect(findRepeats(getScene(id) as StoryScene, opening)).toEqual({ options: [], spellings: [] });
      }
    }
  });

  test('isSameOption sees through small rewording but not a shared topic', () => {
    expect(isSameOption('Follow the trail of glitter.', 'follow the trail of glitter!')).toBe(true);
    expect(isSameOption('Follow the glitter trail outside.', 'Quickly follow the trail of glitter outside.')).toBe(true);
    expect(isSameOption('Feed the dragon an apple.', 'Ride the dragon home.')).toBe(false);
  });

  test('words may return after two scenes, options may not', () => {
    const scene = makeScene([makeChoice('A', { text: 'Pat the dog.', word: 'DOG' })]);
    const later = Array.from({ length: 8 }, (_, i) => ({ text: `other ${i}`, word: 'GO' }));
    const old = { text: 'Pat the dog.', word: 'DOG' };
    expect(findRepeats(scene, [old]).spellings).toHaveLength(1);
    expect(findRepeats(scene, [old, ...later]).spellings).toHaveLength(0);
    expect(findRepeats(scene, [old, ...later]).options).toHaveLength(1);
  });
});
