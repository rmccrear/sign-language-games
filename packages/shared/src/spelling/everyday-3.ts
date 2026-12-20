import type { StoryScene } from '../story';

export const everyday3: readonly StoryScene[] = [
  {
    id: 'everyday-spell-5',
    prompt: 'You try something. You point at the ground, and Captain sits. You hold up a flat hand, and he stays. He knows signs, not spoken words, so his owner is probably Deaf. How will you get him a message?',
    choices: [
      {
        id: 'A',
        intent: 'make a large sign',
        text: 'Draw a big poster he can see from the boat.',
        nextSceneId: 'everyday-spell-6a',
        word: 'DRAW',
      },
      {
        id: 'B',
        intent: 'use handshapes for Captain',
        text: "Learn to sign the dog's name.",
        nextSceneId: 'everyday-spell-6b',
        word: 'SIGN',
      },
      {
        id: 'C',
        intent: 'record moving pictures',
        text: 'Make a video message for his owner to watch.',
        nextSceneId: 'everyday-spell-6c',
        word: 'VIDEO',
      },
      {
        id: 'D',
        intent: 'leave a short message',
        text: 'Write a note for the ticket window.',
        nextSceneId: 'everyday-spell-6d',
        word: 'WRITE',
      },
    ],
  },
  {
    id: 'everyday-spell-6a',
    prompt: 'You start to draw your big poster, and the cafe lends you paper and every pen they have. The pens click and roll across the table. What goes on it first?',
    choices: [
      {
        id: 'A',
        intent: 'make the letters bold',
        text: "Paint Captain's name in huge letters.",
        nextSceneId: 'everyday-spell-7',
        word: 'PAINT',
      },
      {
        id: 'B',
        intent: 'stick it up outside',
        text: 'Tape it to the harbor wall.',
        nextSceneId: 'everyday-spell-7',
        word: 'TAPE',
      },
      {
        id: 'C',
        intent: 'hang sheets everywhere',
        text: 'Copy it for every lamp post.',
        nextSceneId: 'everyday-spell-7',
        word: 'COPY',
      },
      {
        id: 'D',
        intent: 'show his crooked mouth',
        text: 'Add his crooked smile to the poster.',
        nextSceneId: 'everyday-spell-7',
        word: 'SMILE',
      },
    ],
  },
  {
    id: 'everyday-spell-6b',
    prompt: "You ask the librarian to teach you to sign Captain's name. She shows you the handshapes one by one: C, A, P, T, A, I, N, and your fingers feel slow. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'practise without stopping',
        text: 'Keep going until your fingers remember.',
        nextSceneId: 'everyday-spell-7',
        word: 'KEEP',
      },
      {
        id: 'B',
        intent: 'watch your own fingers',
        text: 'Check your hands in the mirror.',
        nextSceneId: 'everyday-spell-7',
        word: 'MIRROR',
      },
      {
        id: 'C',
        intent: 'learn another handshape',
        text: 'Ask for the sign for help.',
        nextSceneId: 'everyday-spell-7',
        word: 'HELP',
      },
      {
        id: 'D',
        intent: 'take the guide home',
        text: 'Borrow the book of signs.',
        nextSceneId: 'everyday-spell-7',
        word: 'BOOK',
      },
    ],
  },
  {
    id: 'everyday-spell-6c',
    prompt: 'You hold up your phone to make a video message. Captain sits up straight, as if he knows he is on camera, and his ears tip forward. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'steady the camera',
        text: 'Prop the phone on a wall.',
        nextSceneId: 'everyday-spell-7',
        word: 'PHONE',
      },
      {
        id: 'B',
        intent: 'use plain words',
        text: 'Keep the message simple and add words on screen.',
        nextSceneId: 'everyday-spell-7',
        word: 'SIMPLE',
      },
      {
        id: 'C',
        intent: 'record beside the boat',
        text: 'Film him by the ferry sign.',
        nextSceneId: 'everyday-spell-7',
        word: 'FILM',
      },
      {
        id: 'D',
        intent: 'share the clip online',
        text: 'Send the link to the ferry crew.',
        nextSceneId: 'everyday-spell-7',
        word: 'LINK',
      },
    ],
  },
  {
    id: 'everyday-spell-6d',
    prompt: 'You write your note at the ticket window, and you want it short and clear. The paper feels small in your hand. What do you put on it?',
    choices: [
      {
        id: 'A',
        intent: 'name the meeting spot',
        text: 'Say the exact place where you will be.',
        nextSceneId: 'everyday-spell-7',
        word: 'PLACE',
      },
      {
        id: 'B',
        intent: 'sketch the route',
        text: 'Draw a small map on the note.',
        nextSceneId: 'everyday-spell-7',
        word: 'MAP',
      },
      {
        id: 'C',
        intent: 'finish with warm words',
        text: 'End it with something kind.',
        nextSceneId: 'everyday-spell-7',
        word: 'KIND',
      },
      {
        id: 'D',
        intent: 'use scrap paper',
        text: 'Write it on the back of a ticket.',
        nextSceneId: 'everyday-spell-7',
        word: 'TICKET',
      },
    ],
  },
];
