import type { StoryScene } from '../story';

export const fantasy3: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-5',
    prompt:
      "The queen claps her hands. She says only a fire flower on Cloud Mountain can bring back a dragon's fire, and she lends you her flying rug. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'hop on the rug',
        text: 'Hop on the rug and ride it out the window.',
        nextSceneId: 'fantasy-spell-6a',
        word: 'RIDE',
      },
      {
        id: 'B',
        intent: 'greet the queen',
        text: 'Float up high and wave to the queen below.',
        nextSceneId: 'fantasy-spell-6b',
        word: 'WAVE',
      },
      {
        id: 'C',
        intent: 'steer to mountain',
        text: 'Turn the rug north, toward the tall grey mountain.',
        nextSceneId: 'fantasy-spell-6c',
        word: 'NORTH',
      },
      {
        id: 'D',
        intent: 'clap with joy',
        text: 'Clap your hands and cheer as the rug lifts.',
        nextSceneId: 'fantasy-spell-6d',
        word: 'CHEER',
      },
    ],
  },
  {
    id: 'fantasy-spell-6a',
    prompt:
      'You ride the rug out of the window and into the sky. A flock of geese flies past, honking loudly. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'hold on tight',
        text: 'Hold on tight and keep your seat on the rug.',
        nextSceneId: 'fantasy-spell-7',
        word: 'KEEP',
      },
      {
        id: 'B',
        intent: 'follow the geese',
        text: 'Follow the geese along a path of soft clouds.',
        nextSceneId: 'fantasy-spell-7',
        word: 'PATH',
      },
      {
        id: 'C',
        intent: 'check the way',
        text: "Unroll the queen's map to check the way.",
        nextSceneId: 'fantasy-spell-7',
        word: 'MAP',
      },
      {
        id: 'D',
        intent: 'greet the geese',
        text: 'Give the geese a big smile as they fly past.',
        nextSceneId: 'fantasy-spell-7',
        word: 'SMILE',
      },
    ],
  },
  {
    id: 'fantasy-spell-6b',
    prompt:
      'You wave to the queen as the rug lifts off. She cups her hands and shouts up some good advice. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'call back up',
        text: 'Call back and speak to the queen again.',
        nextSceneId: 'fantasy-spell-7',
        word: 'SPEAK',
      },
      {
        id: 'B',
        intent: 'show your ear',
        text: 'Lean over the edge and point at your ear.',
        nextSceneId: 'fantasy-spell-7',
        word: 'POINT',
      },
      {
        id: 'C',
        intent: 'dangle down low',
        text: 'Grab the tassel and climb down to hear her.',
        nextSceneId: 'fantasy-spell-7',
        word: 'CLIMB',
      },
      {
        id: 'D',
        intent: 'ask for a hand',
        text: 'Shout to the queen and ask for help.',
        nextSceneId: 'fantasy-spell-7',
        word: 'HELP',
      },
    ],
  },
  {
    id: 'fantasy-spell-6c',
    prompt:
      'You turn the rug north, toward the tall grey mountain. Soon the wind turns cold and the rug starts to shiver. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'rub your hands',
        text: 'Rub your hands and warm your cold nose.',
        nextSceneId: 'fantasy-spell-7',
        word: 'WARM',
      },
      {
        id: 'B',
        intent: 'pound the rug',
        text: 'Stand up and stomp your feet on the rug.',
        nextSceneId: 'fantasy-spell-7',
        word: 'STOMP',
      },
      {
        id: 'C',
        intent: 'tug your hood down',
        text: 'Reach up and pull your hood over your ears.',
        nextSceneId: 'fantasy-spell-7',
        word: 'PULL',
      },
      {
        id: 'D',
        intent: 'sing a soft tune',
        text: 'Sing and hum a happy song to the rug.',
        nextSceneId: 'fantasy-spell-7',
        word: 'HUM',
      },
    ],
  },
  {
    id: 'fantasy-spell-6d',
    prompt:
      'You clap and cheer as the rug swoops high. It spins in a loop, and your hat flies off. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'grab the hat',
        text: 'Reach out and pick your hat from the air.',
        nextSceneId: 'fantasy-spell-7',
        word: 'PICK',
      },
      {
        id: 'B',
        intent: 'dive after it',
        text: 'Make the rug swoop down after your hat.',
        nextSceneId: 'fantasy-spell-7',
        word: 'SWOOP',
      },
      {
        id: 'C',
        intent: 'search below',
        text: 'Lean over the side and look for your hat.',
        nextSceneId: 'fantasy-spell-7',
        word: 'LOOK',
      },
      {
        id: 'D',
        intent: 'duck down low',
        text: 'Duck down and tuck your chin in close.',
        nextSceneId: 'fantasy-spell-7',
        word: 'TUCK',
      },
    ],
  },
];
