import type { StoryScene } from '../story';

export const fantasy1: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-1',
    prompt:
      'Snow is falling in midsummer. The dragon whose fire warms your valley lies grey and still. Her ember was stolen, she whispers, and taken to the ice castle. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'carry ember on foot',
        text: 'Tuck a glowing coal beside her heart and walk with her.',
        nextSceneId: 'fantasy-spell-2a',
        word: 'COAL',
      },
      {
        id: 'B',
        intent: 'ride the dragon',
        text: 'Fly there on her back before her last warmth fades.',
        nextSceneId: 'fantasy-spell-2b',
        word: 'FLY',
      },
      {
        id: 'C',
        intent: 'cross the marsh alone',
        text: 'Go ahead through the bog, the quickest way on foot.',
        nextSceneId: 'fantasy-spell-2c',
        word: 'BOG',
      },
      {
        id: 'D',
        intent: 'risk the forbidden path',
        text: 'Take the old road that nobody dares to use.',
        nextSceneId: 'fantasy-spell-2d',
        word: 'OLD',
      },
    ],
  },
  {
    id: 'fantasy-spell-2a',
    prompt:
      'You walk beside the dragon with the coal tucked near her heart. It is fading, and the wind is getting stronger. What next?',
    choices: [
      {
        id: 'A',
        intent: 'feed the flames',
        text: 'Split a dry log and build the fire up.',
        nextSceneId: 'fantasy-spell-3',
        word: 'LOG',
      },
      {
        id: 'B',
        intent: 'shield it from wind',
        text: 'Shelter the coal in a clay pot.',
        nextSceneId: 'fantasy-spell-3',
        word: 'CLAY',
      },
      {
        id: 'C',
        intent: 'make a snow shelter',
        text: 'Dig a hollow in the snow, out of the wind.',
        nextSceneId: 'fantasy-spell-3',
        word: 'DIG',
      },
      {
        id: 'D',
        intent: 'wake the ember',
        text: 'Wake the coal with a drop of lamp oil.',
        nextSceneId: 'fantasy-spell-3',
        word: 'OIL',
      },
    ],
  },
  {
    id: 'fantasy-spell-2b',
    prompt:
      'You fly high on her back above the mountains. Ice creeps along her wings, and the cold bites at your hands. How do you keep her in the air?',
    choices: [
      {
        id: 'A',
        intent: 'break off the frost',
        text: 'Chip the icy crust from her wings.',
        nextSceneId: 'fantasy-spell-3',
        word: 'ICY',
      },
      {
        id: 'B',
        intent: 'land on a ledge',
        text: 'Guide her down to rest on a cliff.',
        nextSceneId: 'fantasy-spell-3',
        word: 'CLIFF',
      },
      {
        id: 'C',
        intent: 'coax a smooth descent',
        text: 'Tell her to fold her wings and glide.',
        nextSceneId: 'fantasy-spell-3',
        word: 'FOLD',
      },
      {
        id: 'D',
        intent: 'aim for the keep',
        text: 'Be bold and steer straight for the tallest tower.',
        nextSceneId: 'fantasy-spell-3',
        word: 'BOLD',
      },
    ],
  },
  {
    id: 'fantasy-spell-2c',
    prompt:
      'You go ahead through the bog, the quickest way on foot. Pale lights drift over the black water, and a voice asks who is crossing. What do you say?',
    choices: [
      {
        id: 'A',
        intent: 'hop across the water',
        text: 'Step from lily pad to lily pad.',
        nextSceneId: 'fantasy-spell-3',
        word: 'LILY',
      },
      {
        id: 'B',
        intent: 'pay with a trinket',
        text: 'Offer the voice your gold button.',
        nextSceneId: 'fantasy-spell-3',
        word: 'GOLD',
      },
      {
        id: 'C',
        intent: 'walk toward the glow',
        text: 'Follow the lights into the fog.',
        nextSceneId: 'fantasy-spell-3',
        word: 'FOG',
      },
      {
        id: 'D',
        intent: 'make a friend',
        text: 'Ask the bog spirit to be your ally.',
        nextSceneId: 'fantasy-spell-3',
        word: 'ALLY',
      },
    ],
  },
  {
    id: 'fantasy-spell-2d',
    prompt:
      'You take the old road that nobody dares to use. Stone giants line the old road, and as you pass, one opens its eyes. What will you do?',
    choices: [
      {
        id: 'A',
        intent: 'offer it a meal',
        text: 'Share some of your food with it.',
        nextSceneId: 'fantasy-spell-3',
        word: 'FOOD',
      },
      {
        id: 'B',
        intent: 'give your word',
        text: 'Swear that you are loyal to the dragon.',
        nextSceneId: 'fantasy-spell-3',
        word: 'LOYAL',
      },
      {
        id: 'C',
        intent: 'sing them awake',
        text: 'Sing the ballad of the sleeping giants.',
        nextSceneId: 'fantasy-spell-3',
        word: 'BALLAD',
      },
      {
        id: 'D',
        intent: 'study the carved marks',
        text: 'Read the odd runes on its chest.',
        nextSceneId: 'fantasy-spell-3',
        word: 'ODD',
      },
    ],
  },
];
