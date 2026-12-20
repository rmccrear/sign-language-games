import type { StoryScene } from '../story';

export const space2: readonly StoryScene[] = [
  {
    id: 'space-spell-3',
    prompt:
      'The scout ship Moth carries you to the beacon, a tall lamp on a tiny moon. It is dark, and something enormous is wrapped around it. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'land unseen',
        text: 'Land on the far side of the moon, out of sight.',
        nextSceneId: 'space-spell-4a',
        word: 'SIDE',
      },
      {
        id: 'B',
        intent: 'flash a light',
        text: 'Test it with a flash of your lights.',
        nextSceneId: 'space-spell-4b',
        word: 'TEST',
      },
      {
        id: 'C',
        intent: 'move in nearer',
        text: 'Fly in close for a better look.',
        nextSceneId: 'space-spell-4c',
        word: 'CLOSE',
      },
      {
        id: 'D',
        intent: 'drift without power',
        text: 'Cut the engine and float in toward it.',
        nextSceneId: 'space-spell-4d',
        word: 'FLOAT',
      },
    ],
  },
  {
    id: 'space-spell-4a',
    prompt:
      'You set the Moth down on the far side, out of sight. You step out into silence, and the ground hums under your boots. What next?',
    choices: [
      {
        id: 'A',
        intent: 'enter the base',
        text: 'Open the hatch at the foot of the beacon.',
        nextSceneId: 'space-spell-5',
        word: 'HATCH',
      },
      {
        id: 'B',
        intent: 'trace the marks',
        text: 'Follow the long trail in the dust.',
        nextSceneId: 'space-spell-5',
        word: 'DUST',
      },
      {
        id: 'C',
        intent: 'walk by touch',
        text: 'Feel your way along the beacon wall.',
        nextSceneId: 'space-spell-5',
        word: 'WALL',
      },
      {
        id: 'D',
        intent: 'turn on the lamp',
        text: 'Switch on your helmet light.',
        nextSceneId: 'space-spell-5',
        word: 'LIGHT',
      },
    ],
  },
  {
    id: 'space-spell-4b',
    prompt:
      'You flash your lights once, and the shape flashes back with the very same pattern. The dark goes quiet around you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'hold still a moment',
        text: 'Wait and let it go first.',
        nextSceneId: 'space-spell-5',
        word: 'WAIT',
      },
      {
        id: 'B',
        intent: 'change the color',
        text: 'Try a soft blue light on the shape.',
        nextSceneId: 'space-spell-5',
        word: 'BLUE',
      },
      {
        id: 'C',
        intent: 'send an image',
        text: 'Show it a picture of your ship.',
        nextSceneId: 'space-spell-5',
        word: 'SHOW',
      },
      {
        id: 'D',
        intent: 'say a greeting',
        text: 'Flash the code for hello.',
        nextSceneId: 'space-spell-5',
        word: 'HELLO',
      },
    ],
  },
  {
    id: 'space-spell-4c',
    prompt:
      'You fly in close for a better look. It is alive: a whale as big as a city, shimmering with stars, and an old cable is caught around her tail. What next?',
    choices: [
      {
        id: 'A',
        intent: 'lay a hand down',
        text: 'Touch her side very gently.',
        nextSceneId: 'space-spell-5',
        word: 'TOUCH',
      },
      {
        id: 'B',
        intent: 'free her tail',
        text: 'Cut the old cable away from her tail.',
        nextSceneId: 'space-spell-5',
        word: 'CUT',
      },
      {
        id: 'C',
        intent: 'steer beneath her',
        text: 'Guide the Moth in under her tail.',
        nextSceneId: 'space-spell-5',
        word: 'GUIDE',
      },
      {
        id: 'D',
        intent: 'keep the cable steady',
        text: 'Hold the cable still so it stops rubbing.',
        nextSceneId: 'space-spell-5',
        word: 'HOLD',
      },
    ],
  },
  {
    id: 'space-spell-4d',
    prompt:
      'You cut the engine and float in. You drift past an eye as big as a house, and it turns to look at you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'turn the sound off',
        text: 'Hush the radio and keep still.',
        nextSceneId: 'space-spell-5',
        word: 'HUSH',
      },
      {
        id: 'B',
        intent: 'make a peaceful sign',
        text: 'Open your arms wide to show you mean no harm.',
        nextSceneId: 'space-spell-5',
        word: 'WIDE',
      },
      {
        id: 'C',
        intent: 'bend your head low',
        text: 'Bow your head to the great eye.',
        nextSceneId: 'space-spell-5',
        word: 'BOW',
      },
      {
        id: 'D',
        intent: 'hide in the dark',
        text: 'Drift back into the shadow of the beacon.',
        nextSceneId: 'space-spell-5',
        word: 'SHADOW',
      },
    ],
  },
];
