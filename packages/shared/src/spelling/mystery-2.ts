import type { StoryScene } from '../story';

export const mystery2: readonly StoryScene[] = [
  {
    id: 'mystery-spell-3',
    prompt: 'Every clue points down. In the tower cellar, a cold draft blows from behind a heavy shelf, and the air smells of stone. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'listen for hollow brick',
        text: 'Tap and test the bricks for a hollow sound.',
        nextSceneId: 'mystery-spell-4a',
        word: 'TEST',
      },
      {
        id: 'B',
        intent: 'use birthday as key',
        text: "Try the town's birthday as a code on the lock.",
        nextSceneId: 'mystery-spell-4b',
        word: 'CODE',
      },
      {
        id: 'C',
        intent: 'move the heavy shelf',
        text: 'Slide the shelf aside to see what it hides.',
        nextSceneId: 'mystery-spell-4c',
        word: 'SLIDE',
      },
      {
        id: 'D',
        intent: 'search the shelf edge',
        text: 'Feel along the edge for a hidden catch.',
        nextSceneId: 'mystery-spell-4d',
        word: 'FEEL',
      },
    ],
  },
  {
    id: 'mystery-spell-4a',
    prompt: 'You tap the bricks, and one sounds hollow. Behind it, steps lead down into the dark, and cool air rises to meet you. What next?',
    choices: [
      {
        id: 'A',
        intent: 'light up the darkness',
        text: 'Shine your torch into the hole.',
        nextSceneId: 'mystery-spell-5',
        word: 'HOLE',
      },
      {
        id: 'B',
        intent: 'broken strands show passage',
        text: 'Notice the broken web: somebody passed today.',
        nextSceneId: 'mystery-spell-5',
        word: 'WEB',
      },
      {
        id: 'C',
        intent: 'look for tracks',
        text: 'Check the dust for wheel marks.',
        nextSceneId: 'mystery-spell-5',
        word: 'DUST',
      },
      {
        id: 'D',
        intent: 'keep the way open',
        text: 'Wedge the door so it cannot shut.',
        nextSceneId: 'mystery-spell-5',
        word: 'SHUT',
      },
    ],
  },
  {
    id: 'mystery-spell-4b',
    prompt: "You try the town's birthday on the lock, and it clicks. Inside is a secret workshop, warm and empty, with a stove still glowing. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'gauge the stove warmth',
        text: 'Feel the heat of the stove to see how long they have been gone.',
        nextSceneId: 'mystery-spell-5',
        word: 'HEAT',
      },
      {
        id: 'B',
        intent: 'check the supper dishes',
        text: 'Two people ate here: look closely at each bowl on the table.',
        nextSceneId: 'mystery-spell-5',
        word: 'BOWL',
      },
      {
        id: 'C',
        intent: 'inspect the left coat',
        text: 'Check the coat left on the couch.',
        nextSceneId: 'mystery-spell-5',
        word: 'COUCH',
      },
      {
        id: 'D',
        intent: 'examine the lifting gear',
        text: 'Study the huge wooden wheel and its ropes.',
        nextSceneId: 'mystery-spell-5',
        word: 'WHEEL',
      },
    ],
  },
  {
    id: 'mystery-spell-4c',
    prompt: 'You slide the shelf aside, and it scrapes loudly. Far down the tunnel a lantern goes out, and somebody runs into the dark. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'run after the sound',
        text: 'Chase the footsteps down the tunnel.',
        nextSceneId: 'mystery-spell-5',
        word: 'CHASE',
      },
      {
        id: 'B',
        intent: 'stand still and listen',
        text: 'Wait in silence until they think you have gone.',
        nextSceneId: 'mystery-spell-5',
        word: 'WAIT',
      },
      {
        id: 'C',
        intent: 'call out to them',
        text: 'Shout that you only want to talk.',
        nextSceneId: 'mystery-spell-5',
        word: 'SHOUT',
      },
      {
        id: 'D',
        intent: 'watch from the shadows',
        text: 'Hide and see who comes back.',
        nextSceneId: 'mystery-spell-5',
        word: 'HIDE',
      },
    ],
  },
  {
    id: 'mystery-spell-4d',
    prompt: 'You feel along the edge and find a hidden catch. A narrow passage opens and splits in two, and somewhere there is tapping. Which way do you go?',
    choices: [
      {
        id: 'A',
        intent: 'go toward the sound',
        text: 'Follow the tapping down the passage.',
        nextSceneId: 'mystery-spell-5',
        word: 'FOLLOW',
      },
      {
        id: 'B',
        intent: 'walk toward the glow',
        text: 'Head toward the faint light.',
        nextSceneId: 'mystery-spell-5',
        word: 'LIGHT',
      },
      {
        id: 'C',
        intent: 'test the tunnel shape',
        text: 'Clap once and study the echo.',
        nextSceneId: 'mystery-spell-5',
        word: 'ECHO',
      },
      {
        id: 'D',
        intent: 'leave a way home',
        text: 'Unroll string to guide you back.',
        nextSceneId: 'mystery-spell-5',
        word: 'GUIDE',
      },
    ],
  },
];
