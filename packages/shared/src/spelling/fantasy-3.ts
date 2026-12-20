import type { StoryScene } from '../story';

export const fantasy3: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-5',
    prompt:
      'The ember glows in the hands of a boy king who shivers on his throne. The last fire in his castle has died, he says, and without the ember his people will freeze. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'help light a fire',
        text: 'Offer to help him light a new fire.',
        nextSceneId: 'fantasy-spell-6a',
        word: 'OFFER',
      },
      {
        id: 'B',
        intent: 'hear him out',
        text: 'Listen to his whole story.',
        nextSceneId: 'fantasy-spell-6b',
        word: 'LISTEN',
      },
      {
        id: 'C',
        intent: 'share your cloak',
        text: 'Give him your own warm cloak.',
        nextSceneId: 'fantasy-spell-6c',
        word: 'GIVE',
      },
      {
        id: 'D',
        intent: 'tell of her dying',
        text: 'Warn him that the dragon is dying.',
        nextSceneId: 'fantasy-spell-6d',
        word: 'WARN',
      },
    ],
  },
  {
    id: 'fantasy-spell-6a',
    prompt:
      'You offer to help, and he leads you to the great hearth. The chimney is packed with ice from top to bottom. How do you clear it?',
    choices: [
      {
        id: 'A',
        intent: 'go up and chip',
        text: 'Climb up and clear the ice.',
        nextSceneId: 'fantasy-spell-7',
        word: 'CLIMB',
      },
      {
        id: 'B',
        intent: 'make a flame',
        text: 'Strike a spark from flint.',
        nextSceneId: 'fantasy-spell-7',
        word: 'SPARK',
      },
      {
        id: 'C',
        intent: 'read the old book',
        text: 'Search the old book of fires.',
        nextSceneId: 'fantasy-spell-7',
        word: 'BOOK',
      },
      {
        id: 'D',
        intent: 'break the ice',
        text: 'Break the ice with a pick.',
        nextSceneId: 'fantasy-spell-7',
        word: 'PICK',
      },
    ],
  },
  {
    id: 'fantasy-spell-6b',
    prompt:
      'You listen to his whole story. His mother and the dragon were friends once, he says; they lit this castle together every winter. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'make her tune',
        text: 'Play the music his mother loved.',
        nextSceneId: 'fantasy-spell-7',
        word: 'MUSIC',
      },
      {
        id: 'B',
        intent: 'look at the keepsake',
        text: 'Ask to see the locket he is holding.',
        nextSceneId: 'fantasy-spell-7',
        word: 'LOCKET',
      },
      {
        id: 'C',
        intent: 'open her room',
        text: 'Take the key to her locked room.',
        nextSceneId: 'fantasy-spell-7',
        word: 'KEY',
      },
      {
        id: 'D',
        intent: 'promise to save both',
        text: 'Pledge to save both the dragon and the castle.',
        nextSceneId: 'fantasy-spell-7',
        word: 'PLEDGE',
      },
    ],
  },
  {
    id: 'fantasy-spell-6c',
    prompt:
      'You give him your own warm cloak. Nobody has been kind to him for a long time, and he asks if he may come with you. What next?',
    choices: [
      {
        id: 'A',
        intent: 'share the load',
        text: 'Ask him to help you carry the ember.',
        nextSceneId: 'fantasy-spell-7',
        word: 'HELP',
      },
      {
        id: 'B',
        intent: 'offer your hand',
        text: 'Smile and hold out your hand.',
        nextSceneId: 'fantasy-spell-7',
        word: 'SMILE',
      },
      {
        id: 'C',
        intent: 'go with him',
        text: 'Walk beside him across the frozen hall.',
        nextSceneId: 'fantasy-spell-7',
        word: 'WALK',
      },
      {
        id: 'D',
        intent: 'wrap it up warm',
        text: 'Pack the ember in soft wool.',
        nextSceneId: 'fantasy-spell-7',
        word: 'PACK',
      },
    ],
  },
  {
    id: 'fantasy-spell-6d',
    prompt:
      'You warn him that the dragon is dying. The boy turns white; he never knew. He runs for the stairs with the ember. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'hold it safe',
        text: 'Tell him to keep it close to his chest.',
        nextSceneId: 'fantasy-spell-7',
        word: 'KEEP',
      },
      {
        id: 'B',
        intent: 'make a light',
        text: 'Light the way with a lamp.',
        nextSceneId: 'fantasy-spell-7',
        word: 'LAMP',
      },
      {
        id: 'C',
        intent: 'send it down',
        text: 'Lower the ember to the courtyard on a rope.',
        nextSceneId: 'fantasy-spell-7',
        word: 'ROPE',
      },
      {
        id: 'D',
        intent: 'send the guards first',
        text: 'Order the snow guards to march ahead and clear the way.',
        nextSceneId: 'fantasy-spell-7',
        word: 'MARCH',
      },
    ],
  },
];
