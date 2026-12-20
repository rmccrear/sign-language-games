import type { StoryScene } from '../story';

export const space4: readonly StoryScene[] = [
  {
    id: 'space-spell-7',
    prompt:
      'There is the calf, small as a ship, tangled in a dead satellite. Each time you come near it shakes with fear, and its cries come through the hull. What do you do?',
    choices: [
      {
        id: 'A',
        intent: "play mother's melody",
        text: "Play the exact notes of its mother's song.",
        nextSceneId: 'space-spell-8a',
        word: 'EXACT',
      },
      {
        id: 'B',
        intent: 'snip the wires fast',
        text: 'Be quick and snip the wires.',
        nextSceneId: 'space-spell-8b',
        word: 'QUICK',
      },
      {
        id: 'C',
        intent: 'soften the cabin lights',
        text: 'Dim your lights to help it relax.',
        nextSceneId: 'space-spell-8c',
        word: 'RELAX',
      },
      {
        id: 'D',
        intent: 'mend the broken arm',
        text: "Fix the satellite's arm so it swings open.",
        nextSceneId: 'space-spell-8d',
        word: 'FIX',
      },
    ],
  },
  {
    id: 'space-spell-8a',
    prompt:
      'You play the exact notes of its mother\u2019s song. The calf goes still, then sings back. Far away its mother rises, and the beacon shines free. What next?',
    choices: [
      {
        id: 'A',
        intent: 'make the lamp bright',
        text: 'Turn the beacon up to a full blaze.',
        nextSceneId: 'spell-end',
        word: 'BLAZE',
      },
      {
        id: 'B',
        intent: 'sing along by radio',
        text: 'Join their song over the radio.',
        nextSceneId: 'spell-end',
        word: 'JOIN',
      },
      {
        id: 'C',
        intent: 'watch them swim off',
        text: 'Gaze as they swim away between the stars.',
        nextSceneId: 'spell-end',
        word: 'GAZE',
      },
      {
        id: 'D',
        intent: 'watch the fleet arrive',
        text: 'Let twelve sets of ship lights dazzle you as they come home.',
        nextSceneId: 'spell-end',
        word: 'DAZZLE',
      },
    ],
  },
  {
    id: 'space-spell-8b',
    prompt:
      'Quick as you can, you snip the wires, and the last one snaps. The calf shoots out, loops around you and nudges your ship. Where do you go now?',
    choices: [
      {
        id: 'A',
        intent: 'fly fast beside it',
        text: 'Race it to the beacon with your jet pack.',
        nextSceneId: 'spell-end',
        word: 'JET',
      },
      {
        id: 'B',
        intent: 'weave home behind it',
        text: 'Zigzag home behind it, all the way to the beacon.',
        nextSceneId: 'spell-end',
        word: 'ZIGZAG',
      },
      {
        id: 'C',
        intent: 'tell them what happened',
        text: 'Amaze twelve lost captains with the story.',
        nextSceneId: 'spell-end',
        word: 'AMAZE',
      },
      {
        id: 'D',
        intent: 'save the wire piece',
        text: 'Keep the snipped wire as your prize.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
    ],
  },
  {
    id: 'space-spell-8c',
    prompt:
      'You dim your lights, and the calf stops shaking. It leans against the Moth and falls asleep, free of the wires. Its slow breath fogs your glass. What now?',
    choices: [
      {
        id: 'A',
        intent: 'pull it home asleep',
        text: 'Let it doze while you tow it to its mother.',
        nextSceneId: 'spell-end',
        word: 'DOZE',
      },
      {
        id: 'B',
        intent: 'radio the good news',
        text: 'Buzz the station to say all is well.',
        nextSceneId: 'spell-end',
        word: 'BUZZ',
      },
      {
        id: 'C',
        intent: 'write down what happened',
        text: 'Jot it all down in the log.',
        nextSceneId: 'spell-end',
        word: 'JOT',
      },
      {
        id: 'D',
        intent: 'trace the shining path',
        text: "Follow the silver haze of its mother's trail.",
        nextSceneId: 'spell-end',
        word: 'HAZE',
      },
    ],
  },
  {
    id: 'space-spell-8d',
    prompt:
      "You fix the satellite's arm, and it swings open. The calf slips free. Behind it the old satellite blinks awake: a second beacon. What will you do?",
    choices: [
      {
        id: 'A',
        intent: 'mark it on maps',
        text: 'Name this place the whale zone on every chart.',
        nextSceneId: 'spell-end',
        word: 'ZONE',
      },
      {
        id: 'B',
        intent: 'see the new light',
        text: 'Watch it shine like a jewel in the dark.',
        nextSceneId: 'spell-end',
        word: 'JEWEL',
      },
      {
        id: 'C',
        intent: 'ask who made it',
        text: 'Quiz the computer about who built it.',
        nextSceneId: 'spell-end',
        word: 'QUIZ',
      },
      {
        id: 'D',
        intent: 'lead them safely home',
        text: 'Guide the ships out of the frozen field by its light.',
        nextSceneId: 'spell-end',
        word: 'FROZEN',
      },
    ],
  },
];
