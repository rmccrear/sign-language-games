import type { StoryScene } from '../story';

export const mystery4: readonly StoryScene[] = [
  {
    id: 'mystery-spell-7',
    prompt:
      'In the last carriage a proud magpie sits in a nest of shiny things, with the golden cup right in the middle. She will give it back if you please her. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'sit very still',
        text: 'Sit very quiet and let her look at you.',
        nextSceneId: 'mystery-spell-8a',
        word: 'QUIET',
      },
      {
        id: 'B',
        intent: 'offer something shiny',
        text: 'Hold out your shiny pencil box for her.',
        nextSceneId: 'mystery-spell-8b',
        word: 'BOX',
      },
      {
        id: 'C',
        intent: 'sound like a mouse',
        text: 'Squeak like a happy mouse for her.',
        nextSceneId: 'mystery-spell-8c',
        word: 'SQUEAK',
      },
      {
        id: 'D',
        intent: 'mend the nest',
        text: 'Fix the loose twigs at the edge of her nest.',
        nextSceneId: 'mystery-spell-8d',
        word: 'FIX',
      },
    ],
  },
  {
    id: 'mystery-spell-8a',
    prompt:
      'You sat very quiet, and the magpie liked that a lot. She rolls the golden cup out of her nest with her beak. What do you do now?',
    choices: [
      {
        id: 'A',
        intent: 'do a little dance',
        text: 'Join the magpie in a little happy dance.',
        nextSceneId: 'spell-end',
        word: 'JOIN',
      },
      {
        id: 'B',
        intent: 'pack it away',
        text: 'Zip the cup into your backpack and wave goodbye.',
        nextSceneId: 'spell-end',
        word: 'ZIP',
      },
      {
        id: 'C',
        intent: 'stroll home slowly',
        text: 'Enjoy a slow stroll home under the bright stars.',
        nextSceneId: 'spell-end',
        word: 'ENJOY',
      },
      {
        id: 'D',
        intent: 'keep it warm',
        text: 'Make the cup cozy inside your wool scarf.',
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
    ],
  },
  {
    id: 'mystery-spell-8b',
    prompt:
      'You held out your shiny pencil box, and the magpie loved it. She swaps it for the golden cup. What do you do now?',
    choices: [
      {
        id: 'A',
        intent: 'run back fast',
        text: 'Jog back to school with the cup held tight.',
        nextSceneId: 'spell-end',
        word: 'JOG',
      },
      {
        id: 'B',
        intent: 'hum like a bee',
        text: 'Buzz around the carriage like a happy bee.',
        nextSceneId: 'spell-end',
        word: 'BUZZ',
      },
      {
        id: 'C',
        intent: 'weave and giggle',
        text: 'Zigzag down the platform, giggling to yourself.',
        nextSceneId: 'spell-end',
        word: 'ZIGZAG',
      },
      {
        id: 'D',
        intent: 'stare a while',
        text: 'Gaze at the golden cup for one more minute.',
        nextSceneId: 'spell-end',
        word: 'GAZE',
      },
    ],
  },
  {
    id: 'mystery-spell-8c',
    prompt:
      'Your little squeak made the magpie tilt her head and chirp with joy. She lets you take the golden cup. What do you do now?',
    choices: [
      {
        id: 'A',
        intent: 'leap with joy',
        text: 'Jump for joy and hug the cup tight.',
        nextSceneId: 'spell-end',
        word: 'JUMP',
      },
      {
        id: 'B',
        intent: 'hurry back',
        text: 'Zoom back to school before the bell rings.',
        nextSceneId: 'spell-end',
        word: 'ZOOM',
      },
      {
        id: 'C',
        intent: 'glide past',
        text: 'Breeze past the ticket gate with a wave.',
        nextSceneId: 'spell-end',
        word: 'BREEZE',
      },
      {
        id: 'D',
        intent: 'show it off',
        text: 'Hold the cup high like a shiny prize.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
    ],
  },
  {
    id: 'mystery-spell-8d',
    prompt:
      'You tucked the loose twigs back into her nest, and the magpie was so pleased. She pushes the golden cup right up to your hands. What do you do now?',
    choices: [
      {
        id: 'A',
        intent: 'wrap it snugly',
        text: 'Tuck the golden cup inside your warm jacket.',
        nextSceneId: 'spell-end',
        word: 'JACKET',
      },
      {
        id: 'B',
        intent: 'smile brightly',
        text: 'Dazzle the magpie with your biggest smile.',
        nextSceneId: 'spell-end',
        word: 'DAZZLE',
      },
      {
        id: 'C',
        intent: 'hop off quickly',
        text: 'Count down to zero and hop off the train at your stop.',
        nextSceneId: 'spell-end',
        word: 'ZERO',
      },
      {
        id: 'D',
        intent: 'tingle with joy',
        text: 'Fizz over with joy and skip back to school.',
        nextSceneId: 'spell-end',
        word: 'FIZZ',
      },
    ],
  },
];
