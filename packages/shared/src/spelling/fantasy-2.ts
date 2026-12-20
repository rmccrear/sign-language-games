import type { StoryScene } from '../story';

export const fantasy2: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-3',
    prompt: 'The ice castle rises from the snow, sharp and white as teeth. Behind one high window something glows red. That is the ember. How will you get in?',
    choices: [
      {
        id: 'A',
        intent: 'ask to enter',
        text: 'Walk up to the gate and ask to come in.',
        nextSceneId: 'fantasy-spell-4a',
        word: 'GATE',
      },
      {
        id: 'B',
        intent: 'use the drain',
        text: 'Slide down a frozen drain into the cellar.',
        nextSceneId: 'fantasy-spell-4b',
        word: 'SLIDE',
      },
      {
        id: 'C',
        intent: 'dress as a guard',
        text: "Borrow a guard's white coat.",
        nextSceneId: 'fantasy-spell-4c',
        word: 'COAT',
      },
      {
        id: 'D',
        intent: 'go over the roof',
        text: 'Climb along the edge of the roof.',
        nextSceneId: 'fantasy-spell-4d',
        word: 'EDGE',
      },
    ],
  },
  {
    id: 'fantasy-spell-4a',
    prompt: 'You walk up to the gate and knock. A guard made of snow blocks the way and asks what brings you. What do you say?',
    choices: [
      {
        id: 'A',
        intent: 'introduce yourself',
        text: 'Bow and tell it who you are.',
        nextSceneId: 'fantasy-spell-5',
        word: 'BOW',
      },
      {
        id: 'B',
        intent: 'prove dragon link',
        text: 'Show it a scale from the dragon.',
        nextSceneId: 'fantasy-spell-5',
        word: 'SHOW',
      },
      {
        id: 'C',
        intent: 'call it your task',
        text: 'Say that helping her is your duty.',
        nextSceneId: 'fantasy-spell-5',
        word: 'DUTY',
      },
      {
        id: 'D',
        intent: 'name your home',
        text: 'Say you are a child from the valley, and it is cold.',
        nextSceneId: 'fantasy-spell-5',
        word: 'CHILD',
      },
    ],
  },
  {
    id: 'fantasy-spell-4b',
    prompt: 'You slide down the frozen drain and land in the cellar. It is dark, and something large is breathing. Slowly you make out a white wolf. What now?',
    choices: [
      {
        id: 'A',
        intent: 'reach out',
        text: 'Hold out your hand to the wolf.',
        nextSceneId: 'fantasy-spell-5',
        word: 'WOLF',
      },
      {
        id: 'B',
        intent: 'stay still',
        text: 'Hush, and stay very still.',
        nextSceneId: 'fantasy-spell-5',
        word: 'HUSH',
      },
      {
        id: 'C',
        intent: 'use the lantern',
        text: 'Light your lantern to see by.',
        nextSceneId: 'fantasy-spell-5',
        word: 'LIGHT',
      },
      {
        id: 'D',
        intent: 'follow the red shine',
        text: 'Creep toward the red glow under the door.',
        nextSceneId: 'fantasy-spell-5',
        word: 'GLOW',
      },
    ],
  },
  {
    id: 'fantasy-spell-4c',
    prompt: "You borrow a guard's white coat, and the guards take you for one of their own. They march you inside, boots crunching in time. How do you carry on?",
    choices: [
      {
        id: 'A',
        intent: 'keep in step',
        text: 'Follow them, keeping in step.',
        nextSceneId: 'fantasy-spell-5',
        word: 'FOLLOW',
      },
      {
        id: 'B',
        intent: 'cover your face',
        text: 'Hide your face behind a shield.',
        nextSceneId: 'fantasy-spell-5',
        word: 'SHIELD',
      },
      {
        id: 'C',
        intent: 'stand near the ember',
        text: 'Offer to take the night watch by the ember.',
        nextSceneId: 'fantasy-spell-5',
        word: 'WATCH',
      },
      {
        id: 'D',
        intent: 'hide your eyes',
        text: 'Pull the hood of the coat down low.',
        nextSceneId: 'fantasy-spell-5',
        word: 'HOOD',
      },
    ],
  },
  {
    id: 'fantasy-spell-4d',
    prompt: 'You climb along the edge of the roof, and it creaks under your feet. A snow owl lands beside you and stares. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ask directions',
        text: 'Ask the snow owl the way in.',
        nextSceneId: 'fantasy-spell-5',
        word: 'OWL',
      },
      {
        id: 'B',
        intent: 'open the window',
        text: 'Lift the latch of the window.',
        nextSceneId: 'fantasy-spell-5',
        word: 'LATCH',
      },
      {
        id: 'C',
        intent: 'press close and inch',
        text: 'Cling to the wall and inch along.',
        nextSceneId: 'fantasy-spell-5',
        word: 'WALL',
      },
      {
        id: 'D',
        intent: 'go through the roof',
        text: 'Climb down through a hatch in the roof.',
        nextSceneId: 'fantasy-spell-5',
        word: 'HATCH',
      },
    ],
  },
];
