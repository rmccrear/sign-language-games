import type { StoryScene } from '../story';

export const mystery4: readonly StoryScene[] = [
  {
    id: 'mystery-spell-7',
    prompt:
      'Five minutes to noon. The bell hangs in the tower, whole again, and the mayor storms in. She stops by the rope and asks who took it. What do you say?',
    choices: [
      {
        id: 'A',
        intent: 'point to the mender',
        text: 'Say the mender is the one expert who could save it.',
        nextSceneId: 'mystery-spell-8a',
        word: 'EXPERT',
      },
      {
        id: 'B',
        intent: 'say nothing at all',
        text: 'Stay quiet and let the bell speak for itself.',
        nextSceneId: 'mystery-spell-8b',
        word: 'QUIET',
      },
      {
        id: 'C',
        intent: 'reveal the carved words',
        text: 'Show the mayor the text carved inside.',
        nextSceneId: 'mystery-spell-8c',
        word: 'TEXT',
      },
      {
        id: 'D',
        intent: 'explain the repair plainly',
        text: 'Tell the truth: it needed a fix, and it got one.',
        nextSceneId: 'mystery-spell-8d',
        word: 'FIX',
      },
    ],
  },
  {
    id: 'mystery-spell-8a',
    prompt:
      'You tell the mayor the mender is the one expert who could save it. She looks at the mended crack for a long time, then hands the mender a key to the tower, for life. What next?',
    choices: [
      {
        id: 'A',
        intent: 'learn her trade',
        text: 'Join the mender as her apprentice.',
        nextSceneId: 'spell-end',
        word: 'JOIN',
      },
      {
        id: 'B',
        intent: 'rub the metal bright',
        text: 'Polish the bronze until it shines, then step back to see it.',
        nextSceneId: 'spell-end',
        word: 'BRONZE',
      },
      {
        id: 'C',
        intent: 'pull the rope',
        text: 'Seize the rope and ring in noon.',
        nextSceneId: 'spell-end',
        word: 'SEIZE',
      },
      {
        id: 'D',
        intent: 'tell the crowd how',
        text: 'Amaze the crowd by explaining the trick.',
        nextSceneId: 'spell-end',
        word: 'AMAZE',
      },
    ],
  },
  {
    id: 'mystery-spell-8b',
    prompt:
      'You stay quiet, and the bell speaks for itself. It strikes twelve, clearer than anyone remembers, and the mayor forgets to be angry. What now?',
    choices: [
      {
        id: 'A',
        intent: 'look up together',
        text: 'Gaze up at the tower with the whole town.',
        nextSceneId: 'spell-end',
        word: 'GAZE',
      },
      {
        id: 'B',
        intent: 'take in the party',
        text: 'Enjoy the party, case closed.',
        nextSceneId: 'spell-end',
        word: 'ENJOY',
      },
      {
        id: 'C',
        intent: 'write the final note',
        text: 'Jot the last line in your notebook.',
        nextSceneId: 'spell-end',
        word: 'JOT',
      },
      {
        id: 'D',
        intent: 'check the post again',
        text: 'Open the next puzzle waiting in your letterbox.',
        nextSceneId: 'spell-end',
        word: 'PUZZLE',
      },
    ],
  },
  {
    id: 'mystery-spell-8c',
    prompt:
      'You show the mayor the text carved inside the bell. She reads it twice. The bell was made by her own great-grandmother. What would you do?',
    choices: [
      {
        id: 'A',
        intent: 'name the square',
        text: 'Help her name the plaza after the bell maker.',
        nextSceneId: 'spell-end',
        word: 'PLAZA',
      },
      {
        id: 'B',
        intent: 'ask about her kin',
        text: 'Quiz her about her family.',
        nextSceneId: 'spell-end',
        word: 'QUIZ',
      },
      {
        id: 'C',
        intent: 'set the hammer out',
        text: 'Put the old hammer on show, the one object that explains it all.',
        nextSceneId: 'spell-end',
        word: 'OBJECT',
      },
      {
        id: 'D',
        intent: 'start the singing',
        text: 'Lead the crowd in a jolly birthday song.',
        nextSceneId: 'spell-end',
        word: 'JOLLY',
      },
    ],
  },
  {
    id: 'mystery-spell-8d',
    prompt:
      'You tell the truth: it needed a fix, and it got one. The mayor sighs, then laughs. She had guessed every rival town, and never a repair. How do you end the day?',
    choices: [
      {
        id: 'A',
        intent: 'mark each chime',
        text: 'Count the dozen strokes of noon beside her.',
        nextSceneId: 'spell-end',
        word: 'DOZEN',
      },
      {
        id: 'B',
        intent: 'hear the talk spread',
        text: 'Listen to the news buzz around the square.',
        nextSceneId: 'spell-end',
        word: 'BUZZ',
      },
      {
        id: 'C',
        intent: 'wear your badge',
        text: "Pin the detective's badge to your jacket.",
        nextSceneId: 'spell-end',
        word: 'JACKET',
      },
      {
        id: 'D',
        intent: 'sit with a cup',
        text: "Drink tea in the mender's cozy workshop.",
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
    ],
  },
];
