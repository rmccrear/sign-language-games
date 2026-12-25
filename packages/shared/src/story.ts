import { genreScenes, getGenre, type GenreId } from './genres';
import { SIGN_LETTERS, type SignLetter } from './hand';
import { spellingScenes } from './spelling-story';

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
  /**
   * Single-letter mode: a word from `text` that starts with this choice's own
   * letter, highlighted as a memory hook ("B for Boo"). It is never spelled,
   * so it may use any letters. Optional: generated scenes may omit it.
   * validateScene: if any choice has a cue, all four must.
   */
  cue?: string;
}

export interface StoryScene {
  id: string;
  prompt: string;
  choices: StoryChoice[];
}

export type SceneValidation = { ok: true } | { ok: false; errors: string[] };

export const INTRO_SCENE_ID = 'intro';
export const CHOICE_IDS: readonly StoryChoiceId[] = ['A', 'B', 'C', 'D'];

type ChoiceEntry = { intent: string; text: string; word: string; cue: string };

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
    word: entry.word,
    cue: entry.cue,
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
      text: "I'm hungry - could I have an apple and a coffee, please?",
      nextSceneId: 'ordering-food',
      word: 'FOOD',
      cue: 'Apple',
    },
    {
      id: 'B',
      intent: 'transport',
      text: 'Where do I catch the bus to the middle of town?',
      nextSceneId: 'taking-the-bus',
      word: 'CAB',
      cue: 'Bus',
    },
    {
      id: 'C',
      intent: 'ask direction',
      text: "Excuse me, I'm lost - which way is the clock tower?",
      nextSceneId: 'asking-directions',
      word: 'LOST',
      cue: 'Clock',
    },
    {
      id: 'D',
      intent: 'exit politely',
      text: 'Hello! Thank you, but I have to dash - goodbye.',
      nextSceneId: 'leaving-politely',
      word: 'BYE',
      cue: 'Dash',
    },
  ],
};

// An ending never repeats one of the opening's texts or words, so each scene
// change brings new options (story.test.ts checks this for every genre).
const orderingFood = loopBackScene(
  'ordering-food',
  'The barista nods and points at the pastry case. The cafe is still crowded - what next?',
  [
    { intent: 'take it away', text: 'Add a soda, please. I will take it all on the train.', word: 'SODA', cue: 'Add' },
    { intent: 'find a seat', text: 'It smells so good! Is there a free bench outside?', word: 'GOOD', cue: 'Bench' },
    { intent: 'pay', text: 'Here is my card. What does it cost?', word: 'COST', cue: 'Card' },
    { intent: 'move on', text: 'Deal! Now, which door leads to the trains?', word: 'DEAL', cue: 'Door' },
  ],
);

const askingDirections = loopBackScene(
  'asking-directions',
  'They point towards the big clock on the wall. A train announcement crackles overhead - what next?',
  [
    { intent: 'avoid the stairs', text: 'Is there a lift, or do I climb all those stairs?', word: 'LIFT', cue: 'All' },
    { intent: 'meet someone', text: 'Great, I will meet my friend on this side of the bookshop.', word: 'SIDE', cue: 'Bookshop' },
    { intent: 'set off', text: 'Thanks! I will cross the hall and head east.', word: 'EAST', cue: 'Cross' },
    { intent: 'ask for a drawing', text: 'Could you draw a dot on my map before I set off?', word: 'DOT', cue: 'Draw' },
  ],
);

const takingTheBus = loopBackScene(
  'taking-the-bus',
  'The bus is due in five minutes and the queue is moving. What do you do?',
  [
    { intent: 'find a seat', text: 'Are all the seats taken, or may I sit here?', word: 'SIT', cue: 'All' },
    { intent: 'ask for a hand', text: 'Could you help me get this heavy bag on board?', word: 'BAG', cue: 'Bag' },
    { intent: 'buy a ticket', text: 'One ticket to the city, please!', word: 'CITY', cue: 'City' },
    { intent: 'hurry along', text: 'Driver, we are running late - can we leave now?', word: 'LATE', cue: 'Driver' },
  ],
);

const leavingPolitely = loopBackScene(
  'leaving-politely',
  'You wave and turn back towards the busy platform. Someone bumps into you gently. What next?',
  [
    { intent: 'show you care', text: 'Are you all right? You look sad - let me buy you a tea.', word: 'SAD', cue: 'All' },
    { intent: 'return something', text: 'Wait, you dropped your bag! I will run after you.', word: 'BAG', cue: 'Bag' },
    { intent: 'give a warning', text: 'Careful, there is ice on the floor! Follow me around it.', word: 'ICE', cue: 'Careful' },
    { intent: 'get some air', text: 'It is easy to get dizzy in this crowd. Shall we step outside?', word: 'EASY', cue: 'Dizzy' },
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
  return SCENES[id] ?? spellingScenes.find((scene) => scene.id === id);
}

/** Ids of a genre's collectible endings: the scenes its opening choices lead to. */
export function genreEndingIds(genreId: GenreId): string[] {
  const opening = getScene(getGenre(genreId).introSceneId);
  return (opening?.choices ?? []).map((choice) => choice.nextSceneId);
}

/**
 * Splits a choice's text around its cue so the cue can be highlighted, or
 * returns null when the cue is not a whole word of the text.
 */
export function splitCue(
  text: string,
  cue: string,
): { before: string; match: string; after: string } | null {
  if (!/^[a-z]{3,}$/i.test(cue)) return null;
  const found = new RegExp(`\\b${cue}\\b`, 'i').exec(text);
  if (!found) return null;
  const end = found.index + cue.length;
  return { before: text.slice(0, found.index), match: text.slice(found.index, end), after: text.slice(end) };
}

/** What the generator needs to know so the next scene follows on and offers new options. */
export interface StorySoFar {
  /** The scene just played and the choice made in it; omitted for an unrelated scene. */
  previous?: { prompt: string; choice: string };
  /** Options already offered, oldest first. */
  seen: { text: string; word?: string }[];
  /** Letters the player has unlocked; spelling words use only these. */
  letters?: readonly SignLetter[];
}

/** How many of the latest options are remembered: six scenes' worth. */
export const MAX_SEEN_OPTIONS = 24;
/** Spelling words come from a small pool, so they only stay fresh for two scenes. */
const RECENT_WORDS = 8;

function contentWords(text: string): Set<string> {
  return new Set((text.toLowerCase().match(/[a-z]+/g) ?? []).filter((word) => word.length > 3));
}

/** True when two options say the same thing, give or take a few words. */
export function isSameOption(a: string, b: string): boolean {
  const flat = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  if (flat(a) === flat(b)) return true;
  const wordsA = contentWords(a);
  const wordsB = contentWords(b);
  const shared = [...wordsA].filter((word) => wordsB.has(word)).length;
  // One or two words in common is a shared topic, not a repeat.
  return shared >= 3 && shared / Math.min(wordsA.size, wordsB.size) >= 0.75;
}

/** Which of a scene's options and spelling words the player has already been offered. */
export function findRepeats(
  scene: StoryScene,
  seen: StorySoFar['seen'],
): { options: string[]; spellings: string[] } {
  const recentWords = new Set(seen.slice(-RECENT_WORDS).map((option) => option.word?.toUpperCase()));
  const options: string[] = [];
  const spellings: string[] = [];
  for (const { id, text, word } of scene.choices) {
    if (seen.some((option) => isSameOption(option.text, text))) {
      options.push(`choice ${id} repeats an option from an earlier scene: "${text}"`);
    }
    if (word && recentWords.has(word.toUpperCase())) {
      spellings.push(`choice ${id} word "${word}" was used in a recent scene; pick another`);
    }
  }
  return { options, spellings };
}

/** True for 'A', 'B', 'C' or 'D'. */
export function isChoiceId(value: string): value is StoryChoiceId {
  return (CHOICE_IDS as readonly string[]).includes(value);
}

/**
 * Validates a scene: exactly four choices, ids exactly A/B/C/D, distinct
 * non-empty intents (case-insensitive) and non-empty choice text. When any
 * choice carries a spelling word, all four must, each word must be 2-6
 * letters from `letters` (default: SIGN_LETTERS), and first letters must be
 * distinct. When any choice carries a cue, all four must, each starting with
 * its choice's letter and appearing in its text.
 */
export function validateScene(
  scene: StoryScene,
  letters: readonly SignLetter[] = SIGN_LETTERS,
): SceneValidation {
  const errors: string[] = [];
  const sceneLabel = scene && typeof scene.id === 'string' && scene.id.length > 0 ? scene.id : 'unknown';
  const choices: readonly StoryChoice[] = Array.isArray(scene?.choices) ? scene.choices : [];

  if (typeof scene?.prompt !== 'string' || scene.prompt.trim().length === 0) {
    errors.push(`scene "${sceneLabel}" must have a non-empty prompt`);
  }

  if (choices.length !== CHOICE_IDS.length) {
    errors.push(
      `scene "${sceneLabel}" must have exactly ${CHOICE_IDS.length} choices, found ${choices.length}`,
    );
  }

  const hasAnyWord = choices.some(
    (choice) => typeof choice?.word === 'string' && choice.word.trim().length > 0,
  );
  const hasAnyCue = choices.some((choice) => !!choice?.cue);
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

    if (hasAnyCue) {
      const cue = choice?.cue ?? '';
      if (cue.length === 0) {
        errors.push(`${label} is missing a cue (all four choices need one once any does)`);
      } else {
        if (cue.charAt(0).toUpperCase() !== rawId) {
          errors.push(`${label} cue "${cue}" must start with the choice's letter ${rawId}`);
        }
        if (splitCue(text, cue) === null) {
          errors.push(`${label} cue "${cue}" must be 3 or more letters and appear in the choice's text`);
        }
      }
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
            !(letters as readonly string[]).includes(letter) &&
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
