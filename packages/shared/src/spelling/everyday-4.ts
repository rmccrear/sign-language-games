import type { StoryScene } from '../story';

export const everyday4: readonly StoryScene[] = [
  {
    id: 'everyday-spell-7',
    prompt:
      'At the fair you find your neighbor at her cake stall. She is busy and very glad to see you, and the cake queue is long. She needs a hand before she can open the parcel. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'save sliding cakes',
        text: 'Be quick and save the cakes sliding off the table.',
        nextSceneId: 'everyday-spell-8a',
        word: 'QUICK',
      },
      {
        id: 'B',
        intent: 'mix pink icing',
        text: 'Mix a big bowl of pink icing for her.',
        nextSceneId: 'everyday-spell-8b',
        word: 'MIX',
      },
      {
        id: 'C',
        intent: 'fix wobbly table',
        text: 'Fix the wobbly leg on her cake table.',
        nextSceneId: 'everyday-spell-8c',
        word: 'FIX',
      },
      {
        id: 'D',
        intent: 'fetch cake box',
        text: 'Fetch a strong box for her spare cake pans.',
        nextSceneId: 'everyday-spell-8d',
        word: 'BOX',
      },
    ],
  },
  {
    id: 'everyday-spell-8a',
    prompt:
      'Your quick hands save the last cakes, so she opens the parcel at last. Inside is a jug of pink lemonade that fizzes like tiny fireworks! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'dance together',
        text: 'Do a jolly dance with her behind the stall.',
        nextSceneId: 'spell-end',
        word: 'JOLLY',
      },
      {
        id: 'B',
        intent: 'claim first cup',
        text: 'Take the very first cup as your prize.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
      {
        id: 'C',
        intent: 'share the news',
        text: 'Zoom off to tell the whole fair the news.',
        nextSceneId: 'spell-end',
        word: 'ZOOM',
      },
      {
        id: 'D',
        intent: 'pour fizzy drinks',
        text: 'Pour the fizz into cups for the cake queue.',
        nextSceneId: 'spell-end',
        word: 'FIZZ',
      },
    ],
  },
  {
    id: 'everyday-spell-8b',
    prompt:
      'The icing you mix turns the cakes pink, and they sell out fast. Then she opens the parcel. Inside is a tiny pizza oven, warm and ready! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'celebrate the oven',
        text: 'Jump for joy at the tiny pizza oven.',
        nextSceneId: 'spell-end',
        word: 'JUMP',
      },
      {
        id: 'B',
        intent: 'bake a pizza',
        text: 'Bake a warm pizza for the whole queue.',
        nextSceneId: 'spell-end',
        word: 'PIZZA',
      },
      {
        id: 'C',
        intent: 'draw sauce maze',
        text: 'Draw a maze on top with the sauce.',
        nextSceneId: 'spell-end',
        word: 'MAZE',
      },
      {
        id: 'D',
        intent: 'glaze the crust',
        text: 'Glaze the crust with melted butter.',
        nextSceneId: 'spell-end',
        word: 'GLAZE',
      },
    ],
  },
  {
    id: 'everyday-spell-8c',
    prompt:
      'The table leg you fix stands strong, and she pats it with floury hands. Then she opens the parcel. Inside is a puzzle of a zebra on the beach! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'start the puzzle',
        text: 'Tip out the puzzle pieces on the table.',
        nextSceneId: 'spell-end',
        word: 'PUZZLE',
      },
      {
        id: 'B',
        intent: 'find zebra piece',
        text: 'Hunt for the zebra piece first.',
        nextSceneId: 'spell-end',
        word: 'ZEBRA',
      },
      {
        id: 'C',
        intent: 'juggle ripe plums',
        text: 'Juggle three plums to make her laugh.',
        nextSceneId: 'spell-end',
        word: 'JUGGLE',
      },
      {
        id: 'D',
        intent: 'rest in shade',
        text: 'Sit in the cozy shade and sort the edges.',
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
    ],
  },
  {
    id: 'everyday-spell-8d',
    prompt:
      "The box you fetch holds her spare pans, so her hands are free. She opens the parcel. Inside is a shiny banjo with a note that says 'Play me!' What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'play the banjo',
        text: 'Strum the banjo while she sells cakes.',
        nextSceneId: 'spell-end',
        word: 'BANJO',
      },
      {
        id: 'B',
        intent: 'wow the crowd',
        text: 'Dazzle the crowd with your best tune.',
        nextSceneId: 'spell-end',
        word: 'DAZZLE',
      },
      {
        id: 'C',
        intent: 'tell a joke',
        text: 'Tell a joke about a cake that ran away.',
        nextSceneId: 'spell-end',
        word: 'JOKE',
      },
      {
        id: 'D',
        intent: 'ask about sender',
        text: 'Quiz her about who sent the parcel.',
        nextSceneId: 'spell-end',
        word: 'QUIZ',
      },
    ],
  },
];
