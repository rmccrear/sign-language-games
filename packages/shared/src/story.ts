export type StoryChoiceId = 'A' | 'B' | 'C' | 'D';

export interface StoryChoice {
  id: StoryChoiceId;
  intent: string;
  text: string;
  nextSceneId: string;
}

export interface StoryScene {
  id: string;
  prompt: string;
  choices: StoryChoice[];
}

export type SceneValidation = { ok: true } | { ok: false; errors: string[] };

export const INTRO_SCENE_ID = 'intro';
export const CHOICE_IDS: readonly StoryChoiceId[] = ['A', 'B', 'C', 'D'];

type ChoiceEntry = { intent: string; text: string };

/** Builds an outcome scene whose four choices all loop back to the intro scene. */
function loopBackScene(
  id: string,
  prompt: string,
  entries: [ChoiceEntry, ChoiceEntry, ChoiceEntry, ChoiceEntry],
): StoryScene {
  const [a, b, c, d] = entries;
  return {
    id,
    prompt,
    choices: [
      { id: 'A', intent: a.intent, text: a.text, nextSceneId: INTRO_SCENE_ID },
      { id: 'B', intent: b.intent, text: b.text, nextSceneId: INTRO_SCENE_ID },
      { id: 'C', intent: c.intent, text: c.text, nextSceneId: INTRO_SCENE_ID },
      { id: 'D', intent: d.intent, text: d.text, nextSceneId: INTRO_SCENE_ID },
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
    },
    {
      id: 'B',
      intent: 'ask direction',
      text: 'Excuse me, which way is north from here?',
      nextSceneId: 'asking-directions',
    },
    {
      id: 'C',
      intent: 'transport',
      text: 'Where do I catch the bus to the city centre?',
      nextSceneId: 'taking-the-bus',
    },
    {
      id: 'D',
      intent: 'exit politely',
      text: 'Hello! Thank you, I have to head off now - goodbye.',
      nextSceneId: 'leaving-politely',
    },
  ],
};

const orderingFood = loopBackScene(
  'ordering-food',
  'The barista nods and points at the pastry case. The cafe is still crowded - what next?',
  [
    { intent: 'express a need', text: 'I would also like a glass of water, please.' },
    { intent: 'ask direction', text: 'Thank you - and which way is north from the platform?' },
    { intent: 'transport', text: 'Is the bus stop for the city centre close by?' },
    { intent: 'exit politely', text: 'That is everything, thank you. Goodbye!' },
  ],
);

const askingDirections = loopBackScene(
  'asking-directions',
  'They point towards the big clock on the wall. A train announcement crackles overhead - what next?',
  [
    { intent: 'express a need', text: "Actually, I'm hungry - is there time to grab a bite first?" },
    { intent: 'ask direction', text: 'So north is past the ticket gates, right?' },
    { intent: 'transport', text: 'And the bus stop is that way too?' },
    { intent: 'exit politely', text: 'Thank you very much. Have a good day - goodbye!' },
  ],
);

const takingTheBus = loopBackScene(
  'taking-the-bus',
  'The bus is due in five minutes and the queue is moving. What do you do?',
  [
    { intent: 'express a need', text: "I'm hungry - can I buy something quick before the bus comes?" },
    { intent: 'ask direction', text: 'Is the north exit on the other side of the station?' },
    { intent: 'transport', text: 'Does this bus stop at the city centre?' },
    { intent: 'exit politely', text: 'Thanks for the help. I will be going now - goodbye!' },
  ],
);

const leavingPolitely = loopBackScene(
  'leaving-politely',
  'You wave and turn back towards the busy platform. Someone bumps into you gently. What next?',
  [
    { intent: 'express a need', text: "Sorry! I'm hungry - is the cafe still open?" },
    { intent: 'ask direction', text: 'Excuse me, which way is north from this platform?' },
    { intent: 'transport', text: 'Which platform do I need for the bus?' },
    { intent: 'exit politely', text: 'Hello again - thank you, goodbye!' },
  ],
);

const SCENES: Record<string, StoryScene> = {
  [intro.id]: intro,
  [orderingFood.id]: orderingFood,
  [askingDirections.id]: askingDirections,
  [takingTheBus.id]: takingTheBus,
  [leavingPolitely.id]: leavingPolitely,
};

export const scenes: readonly StoryScene[] = Object.values(SCENES);

export function getScene(id: string): StoryScene | undefined {
  return SCENES[id];
}

function isChoiceId(value: string): value is StoryChoiceId {
  return (CHOICE_IDS as readonly string[]).includes(value);
}

/**
 * Validates a scene: exactly four choices, ids exactly A/B/C/D, distinct
 * non-empty intents (case-insensitive) and non-empty choice text.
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

  const seenIds = new Set<StoryChoiceId>();
  const seenIntents = new Set<string>();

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
  });

  if (choices.length === CHOICE_IDS.length) {
    for (const id of CHOICE_IDS) {
      if (!seenIds.has(id)) {
        errors.push(`scene "${sceneLabel}" is missing choice id "${id}"`);
      }
    }
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}
