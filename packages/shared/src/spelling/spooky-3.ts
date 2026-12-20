import type { StoryScene } from '../story';

export const spooky3: readonly StoryScene[] = [
  {
    id: 'spooky-spell-5',
    prompt:
      'Elsie remembers now. It was her birthday, and a storm came. Her little brother Tom ran out to find the cat. Did he get home? That is what she is waiting to know. Where do you start?',
    choices: [
      {
        id: 'A',
        intent: 'search the old papers',
        text: 'Look for a letter among the old papers.',
        nextSceneId: 'spooky-spell-6a',
        word: 'LETTER',
      },
      {
        id: 'B',
        intent: 'trace a sound',
        text: 'Follow a small voice up the stairs.',
        nextSceneId: 'spooky-spell-6b',
        word: 'VOICE',
      },
      {
        id: 'C',
        intent: 'read her own pages',
        text: 'Open her diary to the first page.',
        nextSceneId: 'spooky-spell-6c',
        word: 'DIARY',
      },
      {
        id: 'D',
        intent: 'seek out the librarian',
        text: 'Ask at the town library, where a lamp still burns.',
        nextSceneId: 'spooky-spell-6d',
        word: 'TOWN',
      },
    ],
  },
  {
    id: 'spooky-spell-6a',
    prompt:
      'You look for a letter, and find a whole bundle, all addressed to Elsie. The handwriting grows neater every year. Which one do you look at?',
    choices: [
      {
        id: 'A',
        intent: 'note the postmark date',
        text: 'Check the date on the newest stamp.',
        nextSceneId: 'spooky-spell-7',
        word: 'STAMP',
      },
      {
        id: 'B',
        intent: 'read the final note',
        text: 'Open the very last one and read it.',
        nextSceneId: 'spooky-spell-7',
        word: 'OPEN',
      },
      {
        id: 'C',
        intent: 'begin at the beginning',
        text: 'Keep them in order and read from the start.',
        nextSceneId: 'spooky-spell-7',
        word: 'KEEP',
      },
      {
        id: 'D',
        intent: 'search for a picture',
        text: 'Find the page with a drawing on it.',
        nextSceneId: 'spooky-spell-7',
        word: 'PAGE',
      },
    ],
  },
  {
    id: 'spooky-spell-6b',
    prompt:
      'You follow the small voice up the stairs, and laughter runs up ahead of you: an old game of hide and seek, still going. Do you join in?',
    choices: [
      {
        id: 'A',
        intent: 'announce yourself aloud',
        text: 'Call out that you are coming to seek.',
        nextSceneId: 'spooky-spell-7',
        word: 'SEEK',
      },
      {
        id: 'B',
        intent: 'move very quietly',
        text: 'Creep up the stairs on tiptoe.',
        nextSceneId: 'spooky-spell-7',
        word: 'CREEP',
      },
      {
        id: 'C',
        intent: 'tap on the wood',
        text: 'Knock on the wooden panel.',
        nextSceneId: 'spooky-spell-7',
        word: 'KNOCK',
      },
      {
        id: 'D',
        intent: 'take a secret look',
        text: 'Peek behind the curtain in the hall.',
        nextSceneId: 'spooky-spell-7',
        word: 'PEEK',
      },
    ],
  },
  {
    id: 'spooky-spell-6c',
    prompt:
      'You open her diary. The last page looks blank, and the paper feels cool. What do you try?',
    choices: [
      {
        id: 'A',
        intent: 'use the moonlight',
        text: 'Hold the page up to the moon.',
        nextSceneId: 'spooky-spell-7',
        word: 'MOON',
      },
      {
        id: 'B',
        intent: 'bring it near heat',
        text: 'Warm it gently over the lamp.',
        nextSceneId: 'spooky-spell-7',
        word: 'LAMP',
      },
      {
        id: 'C',
        intent: 'shade the paper',
        text: 'Rub a pencil softly across the page.',
        nextSceneId: 'spooky-spell-7',
        word: 'PENCIL',
      },
      {
        id: 'D',
        intent: 'find the pressed marks',
        text: 'Look for dents where the ink has faded.',
        nextSceneId: 'spooky-spell-7',
        word: 'INK',
      },
    ],
  },
  {
    id: 'spooky-spell-6d',
    prompt:
      'You ask at the town library, where a lamp still burns. The librarian brings out a photograph of an old man, smiling on this very hill. What do you want to know?',
    choices: [
      {
        id: 'A',
        intent: 'learn what he was called',
        text: 'Ask the librarian for his name.',
        nextSceneId: 'spooky-spell-7',
        word: 'NAME',
      },
      {
        id: 'B',
        intent: 'carry it to Elsie',
        text: 'Ask if you may borrow the photo.',
        nextSceneId: 'spooky-spell-7',
        word: 'PHOTO',
      },
      {
        id: 'C',
        intent: 'find out where he lived',
        text: 'Ask where his home was, long ago.',
        nextSceneId: 'spooky-spell-7',
        word: 'HOME',
      },
      {
        id: 'D',
        intent: 'look for a likeness',
        text: "Compare his smile with Elsie's.",
        nextSceneId: 'spooky-spell-7',
        word: 'SMILE',
      },
    ],
  },
];
