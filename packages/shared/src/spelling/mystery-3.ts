import type { StoryScene } from '../story';

export const mystery3: readonly StoryScene[] = [
  {
    id: 'mystery-spell-5',
    prompt:
      'The bell hangs in the lamplight, and the old clock mender stands beside it with a hammer. A crack, she says: if the mayor found out, the bell would be sold for scrap. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'how the bell moved',
        text: 'Ask how she moved it, to solve the last puzzle.',
        nextSceneId: 'mystery-spell-6a',
        word: 'SOLVE',
      },
      {
        id: 'B',
        intent: 'search the bronze',
        text: 'Look inside the bell for anything left behind.',
        nextSceneId: 'mystery-spell-6b',
        word: 'INSIDE',
      },
      {
        id: 'C',
        intent: 'back before noon',
        text: 'Tell her it must return by noon.',
        nextSceneId: 'mystery-spell-6c',
        word: 'RETURN',
      },
      {
        id: 'D',
        intent: 'lend a hand',
        text: 'Offer to help her mend the crack.',
        nextSceneId: 'mystery-spell-6d',
        word: 'OFFER',
      },
    ],
  },
  {
    id: 'mystery-spell-6a',
    prompt:
      'You ask how she moved it, and she smiles. A trapdoor opens under the bell, and she shows you the winch she built herself. What next?',
    choices: [
      {
        id: 'A',
        intent: 'how the rope holds',
        text: 'Study the pulley that takes the weight.',
        nextSceneId: 'mystery-spell-7',
        word: 'PULLEY',
      },
      {
        id: 'B',
        intent: 'raise it by hand',
        text: 'Turn the crank and feel it lift.',
        nextSceneId: 'mystery-spell-7',
        word: 'CRANK',
      },
      {
        id: 'C',
        intent: 'study the wooden copy',
        text: 'Look at her little wooden model.',
        nextSceneId: 'mystery-spell-7',
        word: 'MODEL',
      },
      {
        id: 'D',
        intent: 'run it backwards',
        text: 'Ask her to do the trick in reverse.',
        nextSceneId: 'mystery-spell-7',
        word: 'TRICK',
      },
    ],
  },
  {
    id: 'mystery-spell-6b',
    prompt:
      'You look inside the bell and find words carved there, small as grains of rice. Nobody has looked at them for a hundred years. What now?',
    choices: [
      {
        id: 'A',
        intent: 'speak the lines',
        text: 'Read the poem aloud so the words ring out.',
        nextSceneId: 'mystery-spell-7',
        word: 'POEM',
      },
      {
        id: 'B',
        intent: 'who signed it',
        text: 'Look for a name among the carved words.',
        nextSceneId: 'mystery-spell-7',
        word: 'NAME',
      },
      {
        id: 'C',
        intent: 'draw the carved sign',
        text: "Copy the maker's mark into your notebook.",
        nextSceneId: 'mystery-spell-7',
        word: 'MARK',
      },
      {
        id: 'D',
        intent: 'get lower down',
        text: 'Kneel underneath to see the rest.',
        nextSceneId: 'mystery-spell-7',
        word: 'KNEEL',
      },
    ],
  },
  {
    id: 'mystery-spell-6c',
    prompt:
      'You tell her it must return by noon, and she nods. The party starts in two hours, and the crack is still there. How do you start?',
    choices: [
      {
        id: 'A',
        intent: 'watch the time left',
        text: 'Check the clock and count the minutes.',
        nextSceneId: 'mystery-spell-7',
        word: 'CLOCK',
      },
      {
        id: 'B',
        intent: 'sketch out the steps',
        text: 'Draw up a plan on the workshop floor.',
        nextSceneId: 'mystery-spell-7',
        word: 'PLAN',
      },
      {
        id: 'C',
        intent: 'find helping hands',
        text: 'Gather a team you can trust.',
        nextSceneId: 'mystery-spell-7',
        word: 'TEAM',
      },
      {
        id: 'D',
        intent: 'learn her arrival time',
        text: 'Find out when the mayor arrives.',
        nextSceneId: 'mystery-spell-7',
        word: 'MAYOR',
      },
    ],
  },
  {
    id: 'mystery-spell-6d',
    prompt:
      'You offer to help her mend the crack, and she hands you thick gloves. The metal must be glowing hot, so you do exactly as she says. What next?',
    choices: [
      {
        id: 'A',
        intent: 'see the metal run',
        text: 'Watch the bronze melt in the pot.',
        nextSceneId: 'mystery-spell-7',
        word: 'MELT',
      },
      {
        id: 'B',
        intent: 'push air through',
        text: 'Pump the bellows until the coals glow.',
        nextSceneId: 'mystery-spell-7',
        word: 'PUMP',
      },
      {
        id: 'C',
        intent: 'feed the coals',
        text: 'Stoke the fire to keep it hot.',
        nextSceneId: 'mystery-spell-7',
        word: 'STOKE',
      },
      {
        id: 'D',
        intent: 'hand over the tool',
        text: 'Pass her the small hammer.',
        nextSceneId: 'mystery-spell-7',
        word: 'HAMMER',
      },
    ],
  },
];
