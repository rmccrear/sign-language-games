import type { StoryScene } from '../story';

export const mystery2: readonly StoryScene[] = [
  {
    id: 'mystery-spell-3',
    prompt:
      'You reach the old clock tower. The door is shut, and you hear footsteps inside. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'announce yourself',
        text: 'Ring the little BELL beside the door.',
        nextSceneId: 'mystery-spell-4a',
        word: 'BELL',
      },
      {
        id: 'B',
        intent: 'pass the note through',
        text: 'SLIDE the note under the door.',
        nextSceneId: 'mystery-spell-4b',
        word: 'SLIDE',
      },
      {
        id: 'C',
        intent: 'call through the flap',
        text: 'YELL hello through the letter box.',
        nextSceneId: 'mystery-spell-4c',
        word: 'YELL',
      },
      {
        id: 'D',
        intent: 'knock on the door',
        text: 'LIFT the big iron ring and knock.',
        nextSceneId: 'mystery-spell-4d',
        word: 'LIFT',
      },
    ],
  },
  {
    id: 'mystery-spell-4a',
    prompt:
      'Your bell rings out, and the tower door creaks open. A warm voice calls you in. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'greet the voice',
        text: 'Say HELLO to whoever is inside.',
        nextSceneId: 'mystery-spell-5',
        word: 'HELLO',
      },
      {
        id: 'B',
        intent: 'pause on the step',
        text: 'WAIT on the step and listen.',
        nextSceneId: 'mystery-spell-5',
        word: 'WAIT',
      },
      {
        id: 'C',
        intent: 'search for a lamp',
        text: 'Look for a LIGHT in the doorway.',
        nextSceneId: 'mystery-spell-5',
        word: 'LIGHT',
      },
      {
        id: 'D',
        intent: 'close the door',
        text: 'SHUT the door behind you and step in.',
        nextSceneId: 'mystery-spell-5',
        word: 'SHUT',
      },
    ],
  },
  {
    id: 'mystery-spell-4b',
    prompt:
      'Your note slides under the door and vanishes. Someone inside reads it out loud, and a little door in the wall pops open. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'call out your name',
        text: 'SHOUT your name through the open door.',
        nextSceneId: 'mystery-spell-5',
        word: 'SHOUT',
      },
      {
        id: 'B',
        intent: 'go in that way',
        text: 'USE the little door and climb inside.',
        nextSceneId: 'mystery-spell-5',
        word: 'USE',
      },
      {
        id: 'C',
        intent: 'keep the door open',
        text: 'HOLD the little door open and listen.',
        nextSceneId: 'mystery-spell-5',
        word: 'HOLD',
      },
      {
        id: 'D',
        intent: 'look for a face',
        text: 'WATCH the gap for a pair of eyes.',
        nextSceneId: 'mystery-spell-5',
        word: 'WATCH',
      },
    ],
  },
  {
    id: 'mystery-spell-4c',
    prompt:
      'Your yell echoes up the tower stairs. A voice yells back and a small hatch flips open. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'offer up the note',
        text: 'SHOW the note to the eyes in the hatch.',
        nextSceneId: 'mystery-spell-5',
        word: 'SHOW',
      },
      {
        id: 'B',
        intent: 'listen very quietly',
        text: 'HUSH and listen to the voice inside.',
        nextSceneId: 'mystery-spell-5',
        word: 'HUSH',
      },
      {
        id: 'C',
        intent: 'pull the hatch wider',
        text: 'TUG the hatch open a little more.',
        nextSceneId: 'mystery-spell-5',
        word: 'TUG',
      },
      {
        id: 'D',
        intent: 'greet the voice kindly',
        text: 'WISH the voice a good morning.',
        nextSceneId: 'mystery-spell-5',
        word: 'WISH',
      },
    ],
  },
  {
    id: 'mystery-spell-4d',
    prompt:
      'You lift the big iron ring and knock. The door swings open, and a small clock mender with oily hands beams at you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'greet the mender politely',
        text: 'BOW politely to the clock mender.',
        nextSceneId: 'mystery-spell-5',
        word: 'BOW',
      },
      {
        id: 'B',
        intent: 'talk about the cup',
        text: 'CHAT about the missing golden cup.',
        nextSceneId: 'mystery-spell-5',
        word: 'CHAT',
      },
      {
        id: 'C',
        intent: 'go up the stairs',
        text: 'FOLLOW the mender up the tower stairs.',
        nextSceneId: 'mystery-spell-5',
        word: 'FOLLOW',
      },
      {
        id: 'D',
        intent: 'offer a clean cloth',
        text: 'Hand the mender a TOWEL from the hook.',
        nextSceneId: 'mystery-spell-5',
        word: 'TOWEL',
      },
    ],
  },
];
