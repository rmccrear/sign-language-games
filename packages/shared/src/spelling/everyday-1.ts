import type { StoryScene } from '../story';

export const everyday1: readonly StoryScene[] = [
  {
    id: 'everyday-spell-1',
    prompt:
      'A big paper bag sits on your step. It is for the old lady next door who bakes bread. A tag says OPEN TODAY, but her house is dark and still. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'call her name',
        text: 'Stand on the step and call her name out loud.',
        nextSceneId: 'everyday-spell-2a',
        word: 'CALL',
      },
      {
        id: 'B',
        intent: 'ask boy for help',
        text: 'Ask the boy on the bike to help you look for her.',
        nextSceneId: 'everyday-spell-2b',
        word: 'BOY',
      },
      {
        id: 'C',
        intent: 'dig in the yard',
        text: 'Dig where the old dog is scratching in the yard.',
        nextSceneId: 'everyday-spell-2c',
        word: 'DIG',
      },
      {
        id: 'D',
        intent: 'wave at mail van',
        text: 'Wave a flag at the mail van to get help.',
        nextSceneId: 'everyday-spell-2d',
        word: 'FLAG',
      },
    ],
  },
  {
    id: 'everyday-spell-2a',
    prompt:
      'You call her name and knock, but her house stays quiet. Then you see a thin line of flour running down her path toward the corner. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'add a note',
        text: 'Add a note to her door so she knows you came by.',
        nextSceneId: 'everyday-spell-3',
        word: 'ADD',
      },
      {
        id: 'B',
        intent: 'peek at food',
        text: 'Peek through the glass at the trays of food.',
        nextSceneId: 'everyday-spell-3',
        word: 'FOOD',
      },
      {
        id: 'C',
        intent: 'ask at shop',
        text: 'Ask at the local shop on the corner.',
        nextSceneId: 'everyday-spell-3',
        word: 'LOCAL',
      },
      {
        id: 'D',
        intent: 'check the igloo',
        text: 'Look inside the little igloo hut in her yard.',
        nextSceneId: 'everyday-spell-3',
        word: 'IGLOO',
      },
    ],
  },
  {
    id: 'everyday-spell-2b',
    prompt:
      'The boy on the bike helps you carry the bag down the block, but every door is shut. Then you spot floury footprints heading for the train station. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'walk to station',
        text: 'Make the train station your goal and walk fast.',
        nextSceneId: 'everyday-spell-3',
        word: 'GOAL',
      },
      {
        id: 'B',
        intent: 'wave a cab',
        text: 'Wave down a cab and ask the driver to help.',
        nextSceneId: 'everyday-spell-3',
        word: 'CAB',
      },
      {
        id: 'C',
        intent: 'pull wagon',
        text: 'Load the bag in your wagon and pull it along.',
        nextSceneId: 'everyday-spell-3',
        word: 'LOAD',
      },
      {
        id: 'D',
        intent: 'phone for help',
        text: 'Dial your dad and ask him to come and help.',
        nextSceneId: 'everyday-spell-3',
        word: 'DIAL',
      },
    ],
  },
  {
    id: 'everyday-spell-2c',
    prompt:
      'You dig in the yard where the dog is scratching and find a small tin with a note inside. The note says GONE TO THE FAIR, and the dog trots off toward the train station. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'fill water bowl',
        text: "Fill the dog's bowl with fresh water first.",
        nextSceneId: 'everyday-spell-3',
        word: 'FILL',
      },
      {
        id: 'B',
        intent: 'throw the ball',
        text: 'Throw the ball for the dog, then set off.',
        nextSceneId: 'everyday-spell-3',
        word: 'BALL',
      },
      {
        id: 'C',
        intent: 'pick a flower',
        text: 'Pick a lily from her pot to give her later.',
        nextSceneId: 'everyday-spell-3',
        word: 'LILY',
      },
      {
        id: 'D',
        intent: 'ask dad to drive',
        text: 'Ask your dad to drive you to the station.',
        nextSceneId: 'everyday-spell-3',
        word: 'DAD',
      },
    ],
  },
  {
    id: 'everyday-spell-2d',
    prompt:
      'The mail van stops with a squeak. The driver says she took a big cake to the train station this morning. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ask for a ride',
        text: 'Say you are glad of a ride and hop in the van.',
        nextSceneId: 'everyday-spell-3',
        word: 'GLAD',
      },
      {
        id: 'B',
        intent: 'peek at loaf',
        text: 'Peek in the bag at the warm loaf, then walk to the station.',
        nextSceneId: 'everyday-spell-3',
        word: 'LOAF',
      },
      {
        id: 'C',
        intent: 'keep bag cool',
        text: 'Ask the driver to keep the bag cool in his van.',
        nextSceneId: 'everyday-spell-3',
        word: 'COOL',
      },
      {
        id: 'D',
        intent: 'run with bag',
        text: 'Grab the bag and run all the way to the station.',
        nextSceneId: 'everyday-spell-3',
        word: 'BAG',
      },
    ],
  },
];
