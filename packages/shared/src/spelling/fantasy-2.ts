import type { StoryScene } from '../story';

export const fantasy2: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-3',
    prompt: 'You and the little dragon reach the castle gate. It is shut tight, and a guard is snoring loudly on the other side. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'wait at gate',
        text: 'Stay by the gate and listen to the guard snore.',
        nextSceneId: 'fantasy-spell-4a',
        word: 'STAY',
      },
      {
        id: 'B',
        intent: 'climb and peek',
        text: 'Lift yourself up the gate and peek over the top.',
        nextSceneId: 'fantasy-spell-4b',
        word: 'LIFT',
      },
      {
        id: 'C',
        intent: 'offer small present',
        text: 'Offer the sleeping guard a little gift through the gap.',
        nextSceneId: 'fantasy-spell-4c',
        word: 'GIFT',
      },
      {
        id: 'D',
        intent: 'knock with eyes shut',
        text: 'Close your eyes and knock on the gate.',
        nextSceneId: 'fantasy-spell-4d',
        word: 'CLOSE',
      },
    ],
  },
  {
    id: 'fantasy-spell-4a',
    prompt: 'You stay by the gate and listen. The snore stops, and a sleepy guard peeks through a little hatch. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'greet the guard',
        text: 'Say hello to the guard through the hatch.',
        nextSceneId: 'fantasy-spell-5',
        word: 'HELLO',
      },
      {
        id: 'B',
        intent: 'observe and wait',
        text: 'Watch the guard and wait for the snore again.',
        nextSceneId: 'fantasy-spell-5',
        word: 'WATCH',
      },
      {
        id: 'C',
        intent: 'explain with hint',
        text: 'Give the guard a clue about the lost fire.',
        nextSceneId: 'fantasy-spell-5',
        word: 'CLUE',
      },
      {
        id: 'D',
        intent: 'pull dragon tail',
        text: 'Tug the dragon by the tail to show the guard.',
        nextSceneId: 'fantasy-spell-5',
        word: 'TUG',
      },
    ],
  },
  {
    id: 'fantasy-spell-4b',
    prompt: 'You lift yourself up the gate and peek over the top. A guard sits below with a big sandwich, and a sleepy cat curls on his hat. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'call down politely',
        text: 'Shout a polite greeting down to the guard.',
        nextSceneId: 'fantasy-spell-5',
        word: 'SHOUT',
      },
      {
        id: 'B',
        intent: 'duck out of sight',
        text: 'Hide behind the gate and peek again.',
        nextSceneId: 'fantasy-spell-5',
        word: 'HIDE',
      },
      {
        id: 'C',
        intent: 'brush gate clean',
        text: 'Brush the dust off the gate so the guard looks up.',
        nextSceneId: 'fantasy-spell-5',
        word: 'DUST',
      },
      {
        id: 'D',
        intent: 'make gate squeak',
        text: 'Turn the wheel on the gate to make it squeak.',
        nextSceneId: 'fantasy-spell-5',
        word: 'WHEEL',
      },
    ],
  },
  {
    id: 'fantasy-spell-4c',
    prompt: 'You offer your gift through the gap. The guard smiles, opens the gate a crack, and sneezes just like the dragon. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'give big squeeze',
        text: 'Give the guard a big hug for opening the gate.',
        nextSceneId: 'fantasy-spell-5',
        word: 'HUG',
      },
      {
        id: 'B',
        intent: 'make silly face',
        text: 'Make the guard laugh with a silly face.',
        nextSceneId: 'fantasy-spell-5',
        word: 'LAUGH',
      },
      {
        id: 'C',
        intent: 'answer about snack',
        text: 'Guess what the dragon likes to eat for lunch.',
        nextSceneId: 'fantasy-spell-5',
        word: 'GUESS',
      },
      {
        id: 'D',
        intent: 'walk behind guard',
        text: 'Follow the guard through the gate into the castle.',
        nextSceneId: 'fantasy-spell-5',
        word: 'FOLLOW',
      },
    ],
  },
  {
    id: 'fantasy-spell-4d',
    prompt: 'You close your eyes and knock on the gate. A soft voice asks who is there, and the gate wobbles. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'quiet the dragon',
        text: 'Hush the dragon so the guard can hear you.',
        nextSceneId: 'fantasy-spell-5',
        word: 'HUSH',
      },
      {
        id: 'B',
        intent: 'move fingers fast',
        text: 'Wiggle your fingers through the little peephole.',
        nextSceneId: 'fantasy-spell-5',
        word: 'WIGGLE',
      },
      {
        id: 'C',
        intent: 'bend politely',
        text: 'Bow politely to the guard on the other side.',
        nextSceneId: 'fantasy-spell-5',
        word: 'BOW',
      },
      {
        id: 'D',
        intent: 'display empty hands',
        text: 'Show the guard your empty hands.',
        nextSceneId: 'fantasy-spell-5',
        word: 'SHOW',
      },
    ],
  },
];
