import type { StoryScene } from '../story';

export const spooky4: readonly StoryScene[] = [
  {
    id: 'spooky-spell-7',
    prompt:
      'Now you know: Tom got home safe. He grew old and his days were good, and every night at nine he set a light in the window so his sister could find her way. The clock strikes nine — what do you do?',
    choices: [
      {
        id: 'A',
        intent: 'what came after',
        text: 'Tell Elsie everything that happened next.',
        nextSceneId: 'spooky-spell-8a',
        word: 'NEXT',
      },
      {
        id: 'B',
        intent: 'sit still beside her',
        text: 'Sit with her in the quiet.',
        nextSceneId: 'spooky-spell-8b',
        word: 'QUIET',
      },
      {
        id: 'C',
        intent: 'a gift from Tom',
        text: 'Give her the music box he mended for her.',
        nextSceneId: 'spooky-spell-8c',
        word: 'BOX',
      },
      {
        id: 'D',
        intent: 'out to the garden',
        text: 'Walk her to the garden exit, where a small light is waiting.',
        nextSceneId: 'spooky-spell-8d',
        word: 'EXIT',
      },
    ],
  },
  {
    id: 'spooky-spell-8a',
    prompt:
      'You tell Elsie everything that happened next. She laughs out loud, and the whole house seems to breathe out, like a long-held sigh. What now?',
    choices: [
      {
        id: 'A',
        intent: 'candlelight in every room',
        text: 'Light every candle until the windows blaze.',
        nextSceneId: 'spell-end',
        word: 'BLAZE',
      },
      {
        id: 'B',
        intent: 'share the margin scribble',
        text: 'Tell her the joke Tom wrote in the margin.',
        nextSceneId: 'spell-end',
        word: 'JOKE',
      },
      {
        id: 'C',
        intent: 'one last farewell',
        text: 'Wave as she fades into the morning haze.',
        nextSceneId: 'spell-end',
        word: 'HAZE',
      },
      {
        id: 'D',
        intent: 'a slow turn',
        text: 'Dance one slow waltz with her in the hall.',
        nextSceneId: 'spell-end',
        word: 'WALTZ',
      },
    ],
  },
  {
    id: 'spooky-spell-8b',
    prompt:
      'You sit with Elsie in the quiet. Somebody small sits down on her other side. She does not need to turn her head to know who it is. What next?',
    choices: [
      {
        id: 'A',
        intent: 'let the cat sleep',
        text: 'Let the ghost cat doze in your lap.',
        nextSceneId: 'spell-end',
        word: 'DOZE',
      },
      {
        id: 'B',
        intent: 'hands held together',
        text: 'Watch the two of them join hands at last.',
        nextSceneId: 'spell-end',
        word: 'JOIN',
      },
      {
        id: 'C',
        intent: 'look up at stars',
        text: 'Gaze at the stars, all three of you.',
        nextSceneId: 'spell-end',
        word: 'GAZE',
      },
      {
        id: 'D',
        intent: 'the last missing piece',
        text: 'Help them finish the puzzle they left.',
        nextSceneId: 'spell-end',
        word: 'PUZZLE',
      },
    ],
  },
  {
    id: 'spooky-spell-8c',
    prompt:
      'You give Elsie the music box Tom mended for her. It plays the birthday tune. One by one the candles light themselves. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'sweet on a plate',
        text: 'Serve the birthday jelly at last.',
        nextSceneId: 'spell-end',
        word: 'JELLY',
      },
      {
        id: 'B',
        intent: 'a medal for patience',
        text: 'Give her the prize for the longest game of hide and seek.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
      {
        id: 'C',
        intent: 'cake after a century',
        text: 'Enjoy a party one hundred years late.',
        nextSceneId: 'spell-end',
        word: 'ENJOY',
      },
      {
        id: 'D',
        intent: 'breath on the flames',
        text: 'Feel the breeze as she blows out the candles.',
        nextSceneId: 'spell-end',
        word: 'BREEZE',
      },
    ],
  },
  {
    id: 'spooky-spell-8d',
    prompt:
      'You walk Elsie to the garden exit, where a small light waits. A boy with a lantern is standing at the gate. Elsie starts to run. What now?',
    choices: [
      {
        id: 'A',
        intent: 'the old counting game',
        text: 'Count down from ten to zero, as they always did.',
        nextSceneId: 'spell-end',
        word: 'ZERO',
      },
      {
        id: 'B',
        intent: 'hold your lamp up',
        text: 'Seize your own lantern and light the path.',
        nextSceneId: 'spell-end',
        word: 'SEIZE',
      },
      {
        id: 'C',
        intent: 'your own warm bed',
        text: 'Go home to your cozy bed, with one light still in the window.',
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
      {
        id: 'D',
        intent: 'two glad voices',
        text: 'Hear them both shout for joy at the gate.',
        nextSceneId: 'spell-end',
        word: 'JOY',
      },
    ],
  },
];
