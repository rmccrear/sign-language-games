import type { StoryScene } from '../story';

export const everyday2: readonly StoryScene[] = [
  {
    id: 'everyday-spell-3',
    prompt:
      'The rain stops. Captain knows where he wants to go, and pulls you down to the ferry harbor. The last ferry comes in at seven. Where do you start looking?',
    choices: [
      {
        id: 'A',
        intent: 'search the shed',
        text: 'Look inside the boat shed for a place out of the wind.',
        nextSceneId: 'everyday-spell-4a',
        word: 'BOAT',
      },
      {
        id: 'B',
        intent: 'question the staff',
        text: 'Step into the harbor cafe and ask around.',
        nextSceneId: 'everyday-spell-4b',
        word: 'CAFE',
      },
      {
        id: 'C',
        intent: 'read the names',
        text: 'Check the list of ferry passengers at the ticket window.',
        nextSceneId: 'everyday-spell-4c',
        word: 'LIST',
      },
      {
        id: 'D',
        intent: 'stand by the entrance',
        text: 'Wait beside the ferry gate and watch the water.',
        nextSceneId: 'everyday-spell-4d',
        word: 'GATE',
      },
    ],
  },
  {
    id: 'everyday-spell-4a',
    prompt:
      'You duck into the boat shed. A yellow coat hangs on a hook, still wet, dripping onto the boards. Who does it belong to?',
    choices: [
      {
        id: 'A',
        intent: 'offer the scent',
        text: 'Hold the sleeve down for Captain to sniff.',
        nextSceneId: 'everyday-spell-5',
        word: 'HOLD',
      },
      {
        id: 'B',
        intent: 'brighten the room',
        text: 'Switch on the light above the workbench.',
        nextSceneId: 'everyday-spell-5',
        word: 'LIGHT',
      },
      {
        id: 'C',
        intent: 'stay still and watch',
        text: 'Wait quietly to see who comes for it.',
        nextSceneId: 'everyday-spell-5',
        word: 'WAIT',
      },
      {
        id: 'D',
        intent: 'call out a greeting',
        text: 'Shout hello up the stairs.',
        nextSceneId: 'everyday-spell-5',
        word: 'SHOUT',
      },
    ],
  },
  {
    id: 'everyday-spell-4b',
    prompt:
      'In the harbor cafe you ask about the dog. The waiter knows Captain at once. His owner always takes the window table, he says, and orders by pointing. What do you do next?',
    choices: [
      {
        id: 'A',
        intent: 'order a warm drink',
        text: 'Buy a hot chocolate and ask the waiter more.',
        nextSceneId: 'everyday-spell-5',
        word: 'HOT',
      },
      {
        id: 'B',
        intent: 'sit by the glass',
        text: 'Ask for a table for two, next to the window.',
        nextSceneId: 'everyday-spell-5',
        word: 'TWO',
      },
      {
        id: 'C',
        intent: 'present the tag',
        text: "Show him Captain's tag so he can read it.",
        nextSceneId: 'everyday-spell-5',
        word: 'SHOW',
      },
      {
        id: 'D',
        intent: 'pick a seat',
        text: 'Guess which chair is his and look underneath.',
        nextSceneId: 'everyday-spell-5',
        word: 'GUESS',
      },
    ],
  },
  {
    id: 'everyday-spell-4c',
    prompt:
      'You run your finger down the list of ferry passengers. One line says: Dan Costa, and dog. He went over to the island this morning, and Captain must have missed the boat. What now?',
    choices: [
      {
        id: 'A',
        intent: 'ask where he lives',
        text: 'Ask if anyone here knows his house.',
        nextSceneId: 'everyday-spell-5',
        word: 'HOUSE',
      },
      {
        id: 'B',
        intent: 'find a witness',
        text: 'Ask who saw them board this morning.',
        nextSceneId: 'everyday-spell-5',
        word: 'WHO',
      },
      {
        id: 'C',
        intent: 'search for more detail',
        text: 'Look for another clue further down the list.',
        nextSceneId: 'everyday-spell-5',
        word: 'CLUE',
      },
      {
        id: 'D',
        intent: 'check the return time',
        text: 'Check when his ferry is due back.',
        nextSceneId: 'everyday-spell-5',
        word: 'DUE',
      },
    ],
  },
  {
    id: 'everyday-spell-4d',
    prompt:
      "You wait beside the ferry gate while the water slaps the stones. The gatekeeper points out to sea, and Captain's eyes follow her hand exactly. What will you try?",
    choices: [
      {
        id: 'A',
        intent: 'scan the waves',
        text: 'Look out for the blue ferry coming in.',
        nextSceneId: 'everyday-spell-5',
        word: 'BLUE',
      },
      {
        id: 'B',
        intent: 'hold him close',
        text: 'Give Captain a hug while you both wait.',
        nextSceneId: 'everyday-spell-5',
        word: 'HUG',
      },
      {
        id: 'C',
        intent: 'study his gaze',
        text: 'Watch what else his eyes follow.',
        nextSceneId: 'everyday-spell-5',
        word: 'WATCH',
      },
      {
        id: 'D',
        intent: 'follow the dog',
        text: 'Let Captain guide you along the pier.',
        nextSceneId: 'everyday-spell-5',
        word: 'GUIDE',
      },
    ],
  },
];
