import { genreScenes, getGenre, type GenreId } from './genres';
import { SIGN_LETTERS } from './hand';

export type StoryChoiceId = 'A' | 'B' | 'C' | 'D';

export interface StoryChoice {
  id: StoryChoiceId;
  intent: string;
  text: string;
  nextSceneId: string;
  /**
   * Phase 3 (spelling): an upper-case word the player fingerspells to pick
   * this choice, using only SIGN_LETTERS letters and tied to the choice's
   * meaning (FOOD, LOST, CAB, BYE). Optional: generated scenes may omit it.
   * validateScene: if any choice has a word, all four must, each word must be
   * 2-6 SIGN_LETTERS letters, and their FIRST letters must be distinct (so
   * the first sign already decides which choice is being spelled).
   */
  word?: string;
}

export interface StoryScene {
  id: string;
  prompt: string;
  choices: StoryChoice[];
}

export type SceneValidation = { ok: true } | { ok: false; errors: string[] };

export const INTRO_SCENE_ID = 'intro';
export const CHOICE_IDS: readonly StoryChoiceId[] = ['A', 'B', 'C', 'D'];

type ChoiceEntry = { intent: string; text: string; word?: string };

/** Builds an outcome scene whose four choices all loop back to the intro scene. */
function loopBackScene(
  id: string,
  prompt: string,
  entries: [ChoiceEntry, ChoiceEntry, ChoiceEntry, ChoiceEntry],
): StoryScene {
  const [a, b, c, d] = entries;
  const makeChoice = (choiceId: StoryChoiceId, entry: ChoiceEntry): StoryChoice => ({
    id: choiceId,
    intent: entry.intent,
    text: entry.text,
    nextSceneId: INTRO_SCENE_ID,
    ...(entry.word !== undefined ? { word: entry.word } : {}),
  });
  return {
    id,
    prompt,
    choices: [
      makeChoice('A', a),
      makeChoice('B', b),
      makeChoice('C', c),
      makeChoice('D', d),
    ],
  };
}

const intro: StoryScene = {
  id: INTRO_SCENE_ID,
  prompt:
    'You step into the busy station cafe. Trains rumble overhead, the queue is long, and the barista looks at you expectantly. What do you say?',
  choices: [
    {
      id: 'A',
      intent: 'express a need',
      text: "I'm hungry - could I order a warm sandwich and a coffee, please?",
      nextSceneId: 'ordering-food',
      word: 'FOOD',
    },
    {
      id: 'B',
      intent: 'ask direction',
      text: 'Excuse me, which way is north from here?',
      nextSceneId: 'asking-directions',
      word: 'LOST',
    },
    {
      id: 'C',
      intent: 'transport',
      text: 'Where do I catch the bus to the city centre?',
      nextSceneId: 'taking-the-bus',
      word: 'CAB',
    },
    {
      id: 'D',
      intent: 'exit politely',
      text: 'Hello! Thank you, I have to head off now - goodbye.',
      nextSceneId: 'leaving-politely',
      word: 'BYE',
    },
  ],
};

const orderingFood = loopBackScene(
  'ordering-food',
  'The barista nods and points at the pastry case. The cafe is still crowded - what next?',
  [
    { intent: 'express a need', text: 'I would also like a glass of water, please.', word: 'SODA' },
    { intent: 'ask direction', text: 'Thank you - and which way is north from the platform?', word: 'EAST' },
    { intent: 'transport', text: 'Is the bus stop for the city centre close by?', word: 'CAB' },
    { intent: 'exit politely', text: 'That is everything, thank you. Goodbye!', word: 'BYE' },
  ],
);

const askingDirections = loopBackScene(
  'asking-directions',
  'They point towards the big clock on the wall. A train announcement crackles overhead - what next?',
  [
    { intent: 'express a need', text: "Actually, I'm hungry - is there time to grab a bite first?", word: 'FOOD' },
    { intent: 'ask direction', text: 'So north is past the ticket gates, right?', word: 'LEFT' },
    { intent: 'transport', text: 'And the bus stop is that way too?', word: 'CAB' },
    { intent: 'exit politely', text: 'Thank you very much. Have a good day - goodbye!', word: 'BYE' },
  ],
);

const takingTheBus = loopBackScene(
  'taking-the-bus',
  'The bus is due in five minutes and the queue is moving. What do you do?',
  [
    { intent: 'express a need', text: "I'm hungry - can I buy something quick before the bus comes?", word: 'FOOD' },
    { intent: 'ask direction', text: 'Is the north exit on the other side of the station?', word: 'SIDE' },
    { intent: 'transport', text: 'Does this bus stop at the city centre?', word: 'CITY' },
    { intent: 'exit politely', text: 'Thanks for the help. I will be going now - goodbye!', word: 'BYE' },
  ],
);

const leavingPolitely = loopBackScene(
  'leaving-politely',
  'You wave and turn back towards the busy platform. Someone bumps into you gently. What next?',
  [
    { intent: 'express a need', text: "Sorry! I'm hungry - is the cafe still open?", word: 'FOOD' },
    { intent: 'ask direction', text: 'Excuse me, which way is north from this platform?', word: 'LOST' },
    { intent: 'transport', text: 'Which platform do I need for the bus?', word: 'CAB' },
    { intent: 'exit politely', text: 'Hello again - thank you, goodbye!', word: 'BYE' },
  ],
);

const SCENES: Record<string, StoryScene> = {
  [intro.id]: intro,
  [orderingFood.id]: orderingFood,
  [askingDirections.id]: askingDirections,
  [takingTheBus.id]: takingTheBus,
  [leavingPolitely.id]: leavingPolitely,
  ...Object.fromEntries(genreScenes.map((scene) => [scene.id, scene])),
};

export const scenes: readonly StoryScene[] = Object.values(SCENES);

export function getScene(id: string): StoryScene | undefined {
  return SCENES[id];
}

/** Ids of a genre's collectible endings: the scenes its opening choices lead to. */
export function genreEndingIds(genreId: GenreId): string[] {
  const opening = getScene(getGenre(genreId).introSceneId);
  return (opening?.choices ?? []).map((choice) => choice.nextSceneId);
}

function isChoiceId(value: string): value is StoryChoiceId {
  return (CHOICE_IDS as readonly string[]).includes(value);
}

/**
 * Validates a scene: exactly four choices, ids exactly A/B/C/D, distinct
 * non-empty intents (case-insensitive) and non-empty choice text. When any
 * choice carries a spelling word, all four must, each word must be 2-6
 * SIGN_LETTERS letters, and first letters must be distinct.
 */
export function validateScene(scene: StoryScene): SceneValidation {
  const errors: string[] = [];
  const sceneLabel = scene && typeof scene.id === 'string' && scene.id.length > 0 ? scene.id : 'unknown';
  const choices: readonly StoryChoice[] = Array.isArray(scene?.choices) ? scene.choices : [];

  if (choices.length !== CHOICE_IDS.length) {
    errors.push(
      `scene "${sceneLabel}" must have exactly ${CHOICE_IDS.length} choices, found ${choices.length}`,
    );
  }

  const hasAnyWord = choices.some(
    (choice) => typeof choice?.word === 'string' && choice.word.trim().length > 0,
  );
  const seenIds = new Set<StoryChoiceId>();
  const seenIntents = new Set<string>();
  const wordFirstLetterCounts = new Map<string, number>();

  choices.forEach((choice, index) => {
    const label = `scene "${sceneLabel}" choice #${index + 1}`;
    const rawId = typeof choice?.id === 'string' ? choice.id.trim() : '';

    if (!isChoiceId(rawId)) {
      errors.push(`${label} has invalid id "${rawId}" (expected one of A, B, C, D)`);
    } else if (seenIds.has(rawId)) {
      errors.push(`${label} has duplicate id "${rawId}"`);
    } else {
      seenIds.add(rawId);
    }

    const intent = typeof choice?.intent === 'string' ? choice.intent.trim() : '';
    if (intent.length === 0) {
      errors.push(`${label} must have a non-empty intent`);
    } else {
      const intentKey = intent.toLowerCase();
      if (seenIntents.has(intentKey)) {
        errors.push(`${label} has duplicate intent "${intent}" (intents must be distinct)`);
      } else {
        seenIntents.add(intentKey);
      }
    }

    const text = typeof choice?.text === 'string' ? choice.text.trim() : '';
    if (text.length === 0) {
      errors.push(`${label} must have non-empty text`);
    }

    if (hasAnyWord) {
      const rawWord = typeof choice?.word === 'string' ? choice.word : '';
      const word = rawWord.trim().toUpperCase();
      if (word.length === 0) {
        errors.push(`${label} is missing a word (all four choices need one once any does)`);
      } else {
        if (word.length < 2 || word.length > 6) {
          errors.push(`${label} word "${word}" must be 2-6 letters long`);
        }

        const unknownLetters: string[] = [];
        for (const letter of word) {
          if (
            !(SIGN_LETTERS as readonly string[]).includes(letter) &&
            !unknownLetters.includes(letter)
          ) {
            unknownLetters.push(letter);
          }
        }
        if (unknownLetters.length > 0) {
          errors.push(
            `${label} word "${word}" uses letters the game cannot recognize yet: ${unknownLetters.join(', ')}`,
          );
        }

        const first = word.charAt(0);
        wordFirstLetterCounts.set(first, (wordFirstLetterCounts.get(first) ?? 0) + 1);
      }
    }
  });

  for (const [letter, count] of wordFirstLetterCounts) {
    if (count > 1) {
      const times = count === 2 ? 'twice' : `${count} times`;
      errors.push(
        `scene "${sceneLabel}" words must start with different letters (found "${letter}" ${times})`,
      );
    }
  }

  if (choices.length === CHOICE_IDS.length) {
    for (const id of CHOICE_IDS) {
      if (!seenIds.has(id)) {
        errors.push(`scene "${sceneLabel}" is missing choice id "${id}"`);
      }
    }
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}
