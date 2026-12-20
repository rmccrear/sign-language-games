import type { StoryScene } from '../story';

export const fantasy4: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-7',
    prompt: 'On the cloudy mountain top, a wise old unicorn guards a glowing fire flower. It says it will give the flower to whoever pleases it. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'tidy the mane',
        text: "Fix the unicorn's long, tangled mane.",
        nextSceneId: 'fantasy-spell-8a',
        word: 'FIX',
      },
      {
        id: 'B',
        intent: 'make no sound',
        text: 'Be very quiet and let the unicorn rest.',
        nextSceneId: 'fantasy-spell-8b',
        word: 'QUIET',
      },
      {
        id: 'C',
        intent: 'share a snack',
        text: 'Mix a sweet berry snack for the unicorn.',
        nextSceneId: 'fantasy-spell-8c',
        word: 'MIX',
      },
      {
        id: 'D',
        intent: 'give a big hug',
        text: 'Give the unicorn an extra big hug.',
        nextSceneId: 'fantasy-spell-8d',
        word: 'EXTRA',
      },
    ],
  },
  {
    id: 'fantasy-spell-8a',
    prompt: "You fixed the unicorn's tangled mane, and it hands you the fire flower with a big smile. The dragon sniffs the flower, and warm fire puffs out of its nose. What do you do now?",
    choices: [
      {
        id: 'A',
        intent: 'leap for joy',
        text: 'Jump for joy with the dragon and unicorn.',
        nextSceneId: 'spell-end',
        word: 'JUMP',
      },
      {
        id: 'B',
        intent: 'fly home fast',
        text: 'Zoom home through the clouds on the flying rug.',
        nextSceneId: 'spell-end',
        word: 'ZOOM',
      },
      {
        id: 'C',
        intent: 'share a meal',
        text: 'Share a warm pizza with the dragon and unicorn.',
        nextSceneId: 'spell-end',
        word: 'PIZZA',
      },
      {
        id: 'D',
        intent: 'play a tune',
        text: "Play the unicorn's banjo and sing along.",
        nextSceneId: 'spell-end',
        word: 'BANJO',
      },
    ],
  },
  {
    id: 'fantasy-spell-8b',
    prompt: 'You were so quiet that the unicorn dozed off, and the fire flower rolls gently to your feet. The dragon sniffs the flower, and a small flame dances on its nose. What do you do now?',
    choices: [
      {
        id: 'A',
        intent: 'make it laugh',
        text: 'Tell your best joke to the sleepy unicorn.',
        nextSceneId: 'spell-end',
        word: 'JOKE',
      },
      {
        id: 'B',
        intent: 'put coat on',
        text: 'Zip up your jacket and fly home on the rug.',
        nextSceneId: 'spell-end',
        word: 'ZIP',
      },
      {
        id: 'C',
        intent: 'take a nap',
        text: 'Curl up for a cozy snooze with the dragon.',
        nextSceneId: 'spell-end',
        word: 'SNOOZE',
      },
      {
        id: 'D',
        intent: 'draw a path',
        text: 'Draw a twisty maze in the cloud dust.',
        nextSceneId: 'spell-end',
        word: 'MAZE',
      },
    ],
  },
  {
    id: 'fantasy-spell-8c',
    prompt: 'You mixed a sweet berry snack, and the unicorn munches it happily before handing you the fire flower. The dragon sniffs the flower, and warm sparks fly from its nose. What do you do now?',
    choices: [
      {
        id: 'A',
        intent: 'spread sweet topping',
        text: 'Make toast with sweet berry jelly for everyone.',
        nextSceneId: 'spell-end',
        word: 'JELLY',
      },
      {
        id: 'B',
        intent: 'weave through clouds',
        text: 'Zigzag down the mountain on the flying rug.',
        nextSceneId: 'spell-end',
        word: 'ZIGZAG',
      },
      {
        id: 'C',
        intent: 'dance in circles',
        text: 'Dance in happy circles until you feel dizzy.',
        nextSceneId: 'spell-end',
        word: 'DIZZY',
      },
      {
        id: 'D',
        intent: 'watch sparks pop',
        text: 'Watch the little fire fizz and sparkle.',
        nextSceneId: 'spell-end',
        word: 'FIZZ',
      },
    ],
  },
  {
    id: 'fantasy-spell-8d',
    prompt: 'You gave the unicorn an extra big hug, and it hugs you back before handing over the fire flower. The dragon sniffs the flower, and a happy flame pops out of its nose. What do you do now?',
    choices: [
      {
        id: 'A',
        intent: 'clap to music',
        text: 'Clap along to a happy jazz tune.',
        nextSceneId: 'spell-end',
        word: 'JAZZ',
      },
      {
        id: 'B',
        intent: 'spot cloud shapes',
        text: 'Spot the zebra hiding in the clouds.',
        nextSceneId: 'spell-end',
        word: 'ZEBRA',
      },
      {
        id: 'C',
        intent: 'sit by fire',
        text: 'Sit and enjoy the warm fire together.',
        nextSceneId: 'spell-end',
        word: 'ENJOY',
      },
      {
        id: 'D',
        intent: 'snuggle on rug',
        text: 'Get cozy with the dragon on the rug.',
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
    ],
  },
];
