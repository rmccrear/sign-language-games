import type { StoryScene } from '../story';

export const everyday1: readonly StoryScene[] = [
  {
    id: 'everyday-spell-1',
    prompt: 'A big parcel sits on your step, but it is for the old lady next door who bakes. A tag says OPEN TODAY, and her house is dark and still. What do you do?',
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
    prompt: 'You call her name and knock, but her house stays quiet. Then you see a thin line of flour running down her path toward the train station. What do you do?',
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
        text: 'Look inside the play igloo in her yard.',
        nextSceneId: 'everyday-spell-3',
        word: 'IGLOO',
      },
    ],
  },
  {
    id: 'everyday-spell-2b',
    prompt: 'The boy on the bike helps you carry the parcel down the block, but every door is shut. Then you spot floury footprints heading for the train station. What do you do?',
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
        intent: 'ask a driver',
        text: 'Ask a cab driver by the road if she passed by.',
        nextSceneId: 'everyday-spell-3',
        word: 'CAB',
      },
      {
        id: 'C',
        intent: 'pull wagon',
        text: 'Load the parcel in your wagon and pull it along.',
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
    prompt: 'You dig in the yard where the dog is scratching and find a small tin with a note inside. The note says GONE TO THE STATION. What do you do?',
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
    prompt: 'The mail van stops with a squeak. The driver says she saw your neighbor carry a big cake to the train station this morning. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'say thanks',
        text: 'Say you are glad of the news and walk to the station.',
        nextSceneId: 'everyday-spell-3',
        word: 'GLAD',
      },
      {
        id: 'B',
        intent: 'share some bread',
        text: 'Give the driver a small loaf to say thank you.',
        nextSceneId: 'everyday-spell-3',
        word: 'LOAF',
      },
      {
        id: 'C',
        intent: 'take a short rest',
        text: 'Rest in the cool shade, then walk to the station.',
        nextSceneId: 'everyday-spell-3',
        word: 'COOL',
      },
      {
        id: 'D',
        intent: 'carry it and run',
        text: 'Pop the parcel in a big bag and run to the station.',
        nextSceneId: 'everyday-spell-3',
        word: 'BAG',
      },
    ],
  },
];
