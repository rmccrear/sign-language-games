import type { StoryScene } from '../story';

export const everyday2: readonly StoryScene[] = [
  {
    id: 'everyday-spell-3',
    prompt:
      'The train station is loud and busy, and your arms ache from holding the big parcel. The ticket window is shut, but someone is tapping on the glass from behind it. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ring for attention',
        text: 'Ring the little bell on the counter.',
        nextSceneId: 'everyday-spell-4a',
        word: 'BELL',
      },
      {
        id: 'B',
        intent: 'take another way',
        text: 'Step through the side gate onto the platform.',
        nextSceneId: 'everyday-spell-4b',
        word: 'GATE',
      },
      {
        id: 'C',
        intent: 'rest and wait',
        text: 'Sit down beside your parcel and wait a bit.',
        nextSceneId: 'everyday-spell-4c',
        word: 'SIT',
      },
      {
        id: 'D',
        intent: 'ask through glass',
        text: 'Yell a friendly question at the glass.',
        nextSceneId: 'everyday-spell-4d',
        word: 'YELL',
      },
    ],
  },
  {
    id: 'everyday-spell-4a',
    prompt:
      'You ring the little bell on the counter. The tapping stops, a head pops up behind the glass, and a hand waves. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'pause by window',
        text: 'Wait by the glass with the parcel held up high.',
        nextSceneId: 'everyday-spell-5',
        word: 'WAIT',
      },
      {
        id: 'B',
        intent: 'squeeze parcel tight',
        text: 'Hug the parcel tight and wave back at the hand.',
        nextSceneId: 'everyday-spell-5',
        word: 'HUG',
      },
      {
        id: 'C',
        intent: 'read the tapping',
        text: 'Guess what the tapping meant and knock back twice.',
        nextSceneId: 'everyday-spell-5',
        word: 'GUESS',
      },
      {
        id: 'D',
        intent: 'press on glass',
        text: 'Touch the glass right where the tapping came from.',
        nextSceneId: 'everyday-spell-5',
        word: 'TOUCH',
      },
    ],
  },
  {
    id: 'everyday-spell-4b',
    prompt:
      'You step through the side gate onto the platform and find a dim little room. Inside, a person in a blue cap is sorting tickets. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'study the tickets',
        text: 'Watch the person sort the tickets into neat piles.',
        nextSceneId: 'everyday-spell-5',
        word: 'WATCH',
      },
      {
        id: 'B',
        intent: 'raise the parcel',
        text: 'Hold the parcel up to the little window.',
        nextSceneId: 'everyday-spell-5',
        word: 'HOLD',
      },
      {
        id: 'C',
        intent: 'talk to person',
        text: 'Chat to the person in the blue cap.',
        nextSceneId: 'everyday-spell-5',
        word: 'CHAT',
      },
      {
        id: 'D',
        intent: 'light the lamp',
        text: 'Switch on the lamp above the pile of tickets.',
        nextSceneId: 'everyday-spell-5',
        word: 'SWITCH',
      },
    ],
  },
  {
    id: 'everyday-spell-4c',
    prompt: 'You sit down beside your parcel and wait. Then a small door by the ticket window creaks open, and someone in a blue cap peeks out. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'duck behind parcel',
        text: 'Hide behind your parcel and keep very still.',
        nextSceneId: 'everyday-spell-5',
        word: 'HIDE',
      },
      {
        id: 'B',
        intent: 'go after the cap',
        text: 'Follow the blue cap through the little door.',
        nextSceneId: 'everyday-spell-5',
        word: 'FOLLOW',
      },
      {
        id: 'C',
        intent: 'wave them over',
        text: 'Guide the blue cap over to your parcel and smile.',
        nextSceneId: 'everyday-spell-5',
        word: 'GUIDE',
      },
      {
        id: 'D',
        intent: 'offer the tag',
        text: 'Show the blue cap the tag on the parcel.',
        nextSceneId: 'everyday-spell-5',
        word: 'SHOW',
      },
    ],
  },
  {
    id: 'everyday-spell-4d',
    prompt:
      'You yell a friendly question at the glass. The tapping stops, and a face with round glasses peeks over the shutter. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'nod and smile',
        text: 'Nod your head and smile at the face.',
        nextSceneId: 'everyday-spell-5',
        word: 'HEAD',
      },
      {
        id: 'B',
        intent: 'set parcel down',
        text: 'Set the parcel on the shelf under the glass.',
        nextSceneId: 'everyday-spell-5',
        word: 'SHELF',
      },
      {
        id: 'C',
        intent: 'look under shutter',
        text: 'Bend low and peek under the shutter.',
        nextSceneId: 'everyday-spell-5',
        word: 'LOW',
      },
      {
        id: 'D',
        intent: 'point at the tag',
        text: 'Point at the white tag on your parcel.',
        nextSceneId: 'everyday-spell-5',
        word: 'WHITE',
      },
    ],
  },
];
