import type { StoryScene } from '../story';

export const space4: readonly StoryScene[] = [
  {
    id: 'space-spell-7',
    prompt: 'You land on the ringed planet and find a crystal cave. A huge purple alien is sitting on the star map, and will give it to you if you please it. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'sit still and hush',
        text: 'Sit down and be quiet so the alien smiles.',
        nextSceneId: 'space-spell-8a',
        word: 'QUIET',
      },
      {
        id: 'B',
        intent: 'open a little case',
        text: 'Open the small box the alien keeps by its side.',
        nextSceneId: 'space-spell-8b',
        word: 'BOX',
      },
      {
        id: 'C',
        intent: 'draw a little car',
        text: 'Draw a little taxi in the cave dust for the alien.',
        nextSceneId: 'space-spell-8c',
        word: 'TAXI',
      },
      {
        id: 'D',
        intent: 'sing a happy song',
        text: 'Mix a silly song with claps and hums for the alien.',
        nextSceneId: 'space-spell-8d',
        word: 'MIX',
      },
    ],
  },
  {
    id: 'space-spell-8a',
    prompt: 'You sat down and were quiet, so the purple alien grins wide and hands you the star map. Now the robot can go home! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'cheer and leap',
        text: 'Jump up and cheer with the robot.',
        nextSceneId: 'spell-end',
        word: 'JUMP',
      },
      {
        id: 'B',
        intent: 'tuck the map away',
        text: 'Zip the star map into your coat pocket.',
        nextSceneId: 'spell-end',
        word: 'ZIP',
      },
      {
        id: 'C',
        intent: 'hug the purple alien',
        text: 'Enjoy a big, warm hug from the purple alien.',
        nextSceneId: 'spell-end',
        word: 'ENJOY',
      },
      {
        id: 'D',
        intent: 'play a thank-you tune',
        text: "Strum a thank-you song on the alien's banjo.",
        nextSceneId: 'spell-end',
        word: 'BANJO',
      },
    ],
  },
  {
    id: 'space-spell-8b',
    prompt: 'You open the box, and the purple alien claps its huge hands. It gives you the star map, and now the robot can go home! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'tell a funny tale',
        text: 'Tell the robot a joke and make it beep.',
        nextSceneId: 'spell-end',
        word: 'JOKE',
      },
      {
        id: 'B',
        intent: 'fly straight home',
        text: "Zoom the little shuttle up toward the robot's star.",
        nextSceneId: 'spell-end',
        word: 'ZOOM',
      },
      {
        id: 'C',
        intent: 'hand out slices',
        text: 'Share your shuttle pizza with the alien first.',
        nextSceneId: 'spell-end',
        word: 'PIZZA',
      },
      {
        id: 'D',
        intent: 'honk the horn',
        text: 'Buzz the shuttle horn to say a big goodbye.',
        nextSceneId: 'spell-end',
        word: 'BUZZ',
      },
    ],
  },
  {
    id: 'space-spell-8c',
    prompt: 'You drew a taxi in the cave dust, and the alien giggles. It nudges the star map toward you, and now the robot can go home! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'run back to shuttle',
        text: 'Jog back to the shuttle with the map in your arms.',
        nextSceneId: 'spell-end',
        word: 'JOG',
      },
      {
        id: 'B',
        intent: 'count down and launch',
        text: 'Count down to zero and blast off for home.',
        nextSceneId: 'spell-end',
        word: 'ZERO',
      },
      {
        id: 'C',
        intent: 'try on a hat',
        text: "Try on the alien's wizard hat and make it laugh.",
        nextSceneId: 'spell-end',
        word: 'WIZARD',
      },
      {
        id: 'D',
        intent: 'do a thank-you dance',
        text: 'Dazzle the alien with your best thank-you dance.',
        nextSceneId: 'spell-end',
        word: 'DAZZLE',
      },
    ],
  },
  {
    id: 'space-spell-8d',
    prompt: 'You mixed a silly song, and the alien dances right off the map. It hands you the map with a bow, and now the robot can go home! What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'share a wobbly snack',
        text: 'Share a wobbly space jelly with the alien.',
        nextSceneId: 'spell-end',
        word: 'JELLY',
      },
      {
        id: 'B',
        intent: 'weave home through stars',
        text: 'Zigzag home through the stars with the map.',
        nextSceneId: 'spell-end',
        word: 'ZIGZAG',
      },
      {
        id: 'C',
        intent: 'settle the robot',
        text: 'Tuck the robot into a cozy seat for the ride.',
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
      {
        id: 'D',
        intent: 'give a thank-you gift',
        text: 'Give the alien a prize for keeping the map safe.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
    ],
  },
];
