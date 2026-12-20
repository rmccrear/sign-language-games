import type { StoryScene } from '../story';

export const spooky2: readonly StoryScene[] = [
  {
    id: 'spooky-spell-3',
    prompt: 'You and the ghost reach the old house. It leans a little, as if it is listening. The door is shut tight, and something inside goes bump. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ring for entry',
        text: 'Ring the little bell beside the door.',
        nextSceneId: 'spooky-spell-4a',
        word: 'BELL',
      },
      {
        id: 'B',
        intent: 'help the ghost climb',
        text: 'Give the little ghost a lift up to the window.',
        nextSceneId: 'spooky-spell-4b',
        word: 'LIFT',
      },
      {
        id: 'C',
        intent: 'go round back',
        text: 'Creep round to the side of the house.',
        nextSceneId: 'spooky-spell-4c',
        word: 'SIDE',
      },
      {
        id: 'D',
        intent: 'knock three times',
        text: 'Stand and face the door, then knock three times.',
        nextSceneId: 'spooky-spell-4d',
        word: 'FACE',
      },
    ],
  },
  {
    id: 'spooky-spell-4a',
    prompt:
      'You ring the little bell and the door pops open on its own. Inside, a row of boots stands in a neat line, and one pair is hopping. What do you do?'.replace(
        'What do you do?',
        'What do you do?'
      ),
    choices: [
      {
        id: 'A',
        intent: 'squeeze the boots',
        text: 'Give the hopping boots a gentle hug.',
        nextSceneId: 'spooky-spell-5',
        word: 'HUG',
      },
      {
        id: 'B',
        intent: 'pause on the mat',
        text: 'Stand on the mat and wait for the bump.',
        nextSceneId: 'spooky-spell-5',
        word: 'WAIT',
      },
      {
        id: 'C',
        intent: 'call up the stairs',
        text: 'Give a friendly shout up the stairs.',
        nextSceneId: 'spooky-spell-5',
        word: 'SHOUT',
      },
      {
        id: 'D',
        intent: 'feel the stair rail',
        text: 'Put out a hand and touch the shiny rail.',
        nextSceneId: 'spooky-spell-5',
        word: 'TOUCH',
      },
    ],
  },
  {
    id: 'spooky-spell-4b',
    prompt:
      'You give the ghost a lift to the window and it slips inside with a squeak. The window bangs shut, and you are left out in the garden. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'duck behind a bush',
        text: 'Go and hide behind the bush to peek inside.',
        nextSceneId: 'spooky-spell-5',
        word: 'HIDE',
      },
      {
        id: 'B',
        intent: 'spy through the glass',
        text: 'Stand still and watch the ghost float down the hall.',
        nextSceneId: 'spooky-spell-5',
        word: 'WATCH',
      },
      {
        id: 'C',
        intent: 'track the footprints',
        text: 'Go round the corner and follow the footprints to the back door.',
        nextSceneId: 'spooky-spell-5',
        word: 'FOLLOW',
      },
      {
        id: 'D',
        intent: 'think where it went',
        text: 'Take a guess where the little ghost went.',
        nextSceneId: 'spooky-spell-5',
        word: 'GUESS',
      },
    ],
  },
  {
    id: 'spooky-spell-4c',
    prompt:
      'You creep round to the side of the house and find a crooked gate and a washing line. A big white sheet is flapping there all by itself. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'run after the sheet',
        text: 'Run and chase the flapping sheet across the grass.',
        nextSceneId: 'spooky-spell-5',
        word: 'CHASE',
      },
      {
        id: 'B',
        intent: 'keep the gate open',
        text: 'Grab the crooked gate and hold it wide open.',
        nextSceneId: 'spooky-spell-5',
        word: 'HOLD',
      },
      {
        id: 'C',
        intent: 'scold the sheet',
        text: 'Wag your finger at the dancing sheet.',
        nextSceneId: 'spooky-spell-5',
        word: 'WAG',
      },
      {
        id: 'D',
        intent: 'giggle at the laundry',
        text: 'Have a good laugh at the funny washing line.',
        nextSceneId: 'spooky-spell-5',
        word: 'LAUGH',
      },
    ],
  },
  {
    id: 'spooky-spell-4d',
    prompt:
      'You knock three times on the door. It swings open, and a warm light spills out across your shoes. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'tiptoe inside and peek',
        text: 'Tiptoe into the house and look around.',
        nextSceneId: 'spooky-spell-5',
        word: 'HOUSE',
      },
      {
        id: 'B',
        intent: 'sit on the sofa',
        text: 'Sit down on the big soft couch.',
        nextSceneId: 'spooky-spell-5',
        word: 'COUCH',
      },
      {
        id: 'C',
        intent: 'close the front door',
        text: 'Reach back and shut the door softly behind you.',
        nextSceneId: 'spooky-spell-5',
        word: 'SHUT',
      },
      {
        id: 'D',
        intent: 'head for the glow',
        text: 'Step toward the blue light in the hall.',
        nextSceneId: 'spooky-spell-5',
        word: 'BLUE',
      },
    ],
  },
];
