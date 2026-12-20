import type { StoryScene } from '../story';

export const spooky4: readonly StoryScene[] = [
  {
    id: 'spooky-spell-7',
    prompt:
      'In the hollow tree a wise old owl guards the jar with the boo inside. It will hand the jar over if you please it. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'offer a gift',
        text: 'Give the owl a small shiny box from your pocket.',
        nextSceneId: 'spooky-spell-8a',
        word: 'BOX',
      },
      {
        id: 'B',
        intent: 'sing and dance',
        text: 'Sing a silly song and mix in a little dance for the owl.',
        nextSceneId: 'spooky-spell-8b',
        word: 'MIX',
      },
      {
        id: 'C',
        intent: 'count out loud',
        text: 'Count out loud to six for the owl.',
        nextSceneId: 'spooky-spell-8c',
        word: 'SIX',
      },
      {
        id: 'D',
        intent: 'climb up fast',
        text: 'Climb the tree quick and wave at the owl.',
        nextSceneId: 'spooky-spell-8d',
        word: 'QUICK',
      },
    ],
  },
  {
    id: 'spooky-spell-8a',
    prompt:
      'You hand the owl the shiny box, and it hoots with joy. The owl pushes the jar to you, and the ghost lifts the lid and lets out a big boo! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'hop for joy',
        text: 'Make the ghost giggle and jump for joy.',
        nextSceneId: 'spell-end',
        word: 'JUMP',
      },
      {
        id: 'B',
        intent: 'dash around tree',
        text: 'Take the lantern and zoom around the tree.',
        nextSceneId: 'spell-end',
        word: 'ZOOM',
      },
      {
        id: 'C',
        intent: 'give a reward',
        text: 'Hand the ghost a prize for its loudest boo.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
      {
        id: 'D',
        intent: 'hum like a bee',
        text: 'Make a buzz like a bee and flap your arms.',
        nextSceneId: 'spell-end',
        word: 'BUZZ',
      },
    ],
  },
  {
    id: 'spooky-spell-8b',
    prompt:
      'Your silly song makes the owl sway and tap its claws. The owl hands you the jar, and the ghost pops the lid and lets out a big boo! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'share a snack',
        text: 'Share a wobbly jelly with the happy ghost.',
        nextSceneId: 'spell-end',
        word: 'JELLY',
      },
      {
        id: 'B',
        intent: 'weave through roots',
        text: 'Take the ghost and zigzag through the tree roots.',
        nextSceneId: 'spell-end',
        word: 'ZIGZAG',
      },
      {
        id: 'C',
        intent: 'spin around fast',
        text: 'Spin in a circle until you feel dizzy.',
        nextSceneId: 'spell-end',
        word: 'DIZZY',
      },
      {
        id: 'D',
        intent: 'make a loud achoo',
        text: 'Let out a great big sneeze to make the ghost laugh.',
        nextSceneId: 'spell-end',
        word: 'SNEEZE',
      },
    ],
  },
  {
    id: 'spooky-spell-8c',
    prompt:
      'When you reach six, the owl claps its wings and hoots with delight. The owl pushes the jar to you, and the ghost lifts the lid and out comes a big loud boo! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'pour a warm drink',
        text: 'Pour the ghost a cup of warm juice.',
        nextSceneId: 'spell-end',
        word: 'JUICE',
      },
      {
        id: 'B',
        intent: 'tell an animal tale',
        text: 'Tell the ghost a funny story about the zoo.',
        nextSceneId: 'spell-end',
        word: 'ZOO',
      },
      {
        id: 'C',
        intent: 'share a hot slice',
        text: 'Share a slice of pizza with the owl.',
        nextSceneId: 'spell-end',
        word: 'PIZZA',
      },
      {
        id: 'D',
        intent: 'do a silly dance',
        text: 'Do a crazy dance on the tree stump.',
        nextSceneId: 'spell-end',
        word: 'CRAZY',
      },
    ],
  },
  {
    id: 'spooky-spell-8d',
    prompt:
      'You climb up quick and wave, and the owl flaps its wings in a happy dance. The owl hands you the jar, and the ghost lifts the lid and lets out a huge happy boo! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'share your coat',
        text: 'Put your jacket on the ghost to keep it warm.',
        nextSceneId: 'spell-end',
        word: 'JACKET',
      },
      {
        id: 'B',
        intent: 'count down to nothing',
        text: 'Count down to zero and shout boo together.',
        nextSceneId: 'spell-end',
        word: 'ZERO',
      },
      {
        id: 'C',
        intent: 'draw a winding path',
        text: 'Draw a maze on the tree stump for the ghost.',
        nextSceneId: 'spell-end',
        word: 'MAZE',
      },
      {
        id: 'D',
        intent: 'wave a magic wand',
        text: 'Wave your lantern like a silly wizard.',
        nextSceneId: 'spell-end',
        word: 'WIZARD',
      },
    ],
  },
];
