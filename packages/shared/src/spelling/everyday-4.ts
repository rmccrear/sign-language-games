import type { StoryScene } from '../story';

export const everyday4: readonly StoryScene[] = [
  {
    id: 'everyday-spell-7',
    prompt:
      "Seven o'clock. The ferry docks and the crowd pours off, coat by coat, bag by bag. At the back a tall man is searching every face. Captain starts to shake all over. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'go straight over',
        text: 'Be quick and take Captain to him.',
        nextSceneId: 'everyday-spell-8a',
        word: 'QUICK',
      },
      {
        id: 'B',
        intent: 'find a quieter spot',
        text: 'Go to the next gate, where the crowd is thin.',
        nextSceneId: 'everyday-spell-8b',
        word: 'NEXT',
      },
      {
        id: 'C',
        intent: 'make yourself seen',
        text: 'Stand on a box and wave both arms.',
        nextSceneId: 'everyday-spell-8c',
        word: 'BOX',
      },
      {
        id: 'D',
        intent: 'catch them at the end',
        text: 'Wait at the exit where everyone must pass.',
        nextSceneId: 'everyday-spell-8d',
        word: 'EXIT',
      },
    ],
  },
  {
    id: 'everyday-spell-8a',
    prompt: 'You hurry through the crowd, but Captain reaches him first. The man kneels and holds him, then signs thank you and spells his name for you: D, A, N. What next?',
    choices: [
      {
        id: 'A',
        intent: 'warm drink together',
        text: 'Join them for hot chocolate at the window table.',
        nextSceneId: 'spell-end',
        word: 'JOIN',
      },
      {
        id: 'B',
        intent: 'the walk back',
        text: 'Enjoy the long walk home, the three of you.',
        nextSceneId: 'spell-end',
        word: 'ENJOY',
      },
      {
        id: 'C',
        intent: 'fingers spell the name',
        text: 'Amaze him by spelling CAPTAIN on your fingers.',
        nextSceneId: 'spell-end',
        word: 'AMAZE',
      },
      {
        id: 'D',
        intent: 'a ball to keep',
        text: 'Let Captain choose you a prize: his second-best ball.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
    ],
  },
  {
    id: 'everyday-spell-8b',
    prompt:
      'You slip to the next gate, where the crowd is thin. There he is. Captain puts both paws on his coat. Dan spells his name for you: D, A, N. What now?',
    choices: [
      {
        id: 'A',
        intent: 'keep the number safe',
        text: 'Jot down his number, in case Captain wanders again.',
        nextSceneId: 'spell-end',
        word: 'JOT',
      },
      {
        id: 'B',
        intent: 'practise with your hands',
        text: 'Learn a dozen new signs before dark.',
        nextSceneId: 'spell-end',
        word: 'DOZEN',
      },
      {
        id: 'C',
        intent: 'sit close by the window',
        text: 'Share a cozy corner of the cafe.',
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
      {
        id: 'D',
        intent: 'step out into the evening',
        text: 'Zip up your coat and walk them home.',
        nextSceneId: 'spell-end',
        word: 'ZIP',
      },
    ],
  },
  {
    id: 'everyday-spell-8c',
    prompt: 'From your box you wave both arms high. The man sees your hands before anything else. He waves back with both of his, then spells his name: D, A, N. What do you choose?',
    choices: [
      {
        id: 'A',
        intent: 'a funny sign',
        text: 'Learn your first joke in sign.',
        nextSceneId: 'spell-end',
        word: 'JOKE',
      },
      {
        id: 'B',
        intent: 'hot slices by the water',
        text: 'Share a pizza on the harbor wall.',
        nextSceneId: 'spell-end',
        word: 'PIZZA',
      },
      {
        id: 'C',
        intent: 'cool air off the bay',
        text: 'Sit in the sea breeze while Captain sleeps on your feet.',
        nextSceneId: 'spell-end',
        word: 'BREEZE',
      },
      {
        id: 'D',
        intent: 'watch the town glow',
        text: 'Gaze at the lights coming on across the bay.',
        nextSceneId: 'spell-end',
        word: 'GAZE',
      },
    ],
  },
  {
    id: 'everyday-spell-8d',
    prompt: 'You wait at the exit where everyone must pass. He comes through last, and stops. Captain is sitting right there, waiting. The man laughs, and spells his name for you: D, A, N. What will you do?',
    choices: [
      {
        id: 'A',
        intent: 'run beside the water',
        text: 'Jog along the sea wall with them both.',
        nextSceneId: 'spell-end',
        word: 'JOG',
      },
      {
        id: 'B',
        intent: 'signs in the quiet',
        text: 'Let Captain snooze on your feet while you talk with your hands.',
        nextSceneId: 'spell-end',
        word: 'SNOOZE',
      },
      {
        id: 'C',
        intent: 'practise the alphabet',
        text: 'Ask Dan to quiz you on your letters.',
        nextSceneId: 'spell-end',
        word: 'QUIZ',
      },
      {
        id: 'D',
        intent: 'a plan for next week',
        text: 'Meet them every Saturday under the hazel tree.',
        nextSceneId: 'spell-end',
        word: 'HAZEL',
      },
    ],
  },
];
