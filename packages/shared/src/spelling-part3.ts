import type { StoryScene } from './story';

export const spellingPart3: readonly StoryScene[] = [
  {
    id: 'spell-5',
    prompt:
      'The lighthouse door swings open. A kind old keeper smiles and says the key to the box is hidden on an island across the bay. She points to a little boat. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'use the oars',
        text: 'Row the little boat out across the bay.',
        nextSceneId: 'spell-6a',
        word: 'ROW',
      },
      {
        id: 'B',
        intent: 'jump in the water',
        text: 'Dive off the dock and splash into the bay.',
        nextSceneId: 'spell-6b',
        word: 'DIVE',
      },
      {
        id: 'C',
        intent: 'greet the keeper',
        text: 'Wave to the keeper and hop in the boat.',
        nextSceneId: 'spell-6c',
        word: 'WAVE',
      },
      {
        id: 'D',
        intent: 'take it along',
        text: 'Grab the net by the door and bring it along.',
        nextSceneId: 'spell-6d',
        word: 'NET',
      },
    ],
  },
  {
    id: 'spell-6a',
    prompt:
      'You row the little boat out into the bay. The oars splash and the dog barks at the waves. Then a shiny head pops up beside you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'look over side',
        text: 'Peek over the side of the boat.',
        nextSceneId: 'spell-7',
        word: 'PEEK',
      },
      {
        id: 'B',
        intent: 'study the directions',
        text: 'Unfold the map the keeper gave you.',
        nextSceneId: 'spell-7',
        word: 'MAP',
      },
      {
        id: 'C',
        intent: 'greet the seal',
        text: 'Be kind and say hello to the seal.',
        nextSceneId: 'spell-7',
        word: 'KIND',
      },
      {
        id: 'D',
        intent: 'splash alongside',
        text: 'Swim beside the boat for a while.',
        nextSceneId: 'spell-7',
        word: 'SWIM',
      },
    ],
  },
  {
    id: 'spell-6b',
    prompt:
      'You dive off the dock and splash into the bay. The cool water fizzes around your ears. The little boat floats a few strokes away. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'get in the boat',
        text: 'Climb up into the little boat.',
        nextSceneId: 'spell-7',
        word: 'CLIMB',
      },
      {
        id: 'B',
        intent: 'rest and dry off',
        text: 'Sit on the deck and catch your breath.',
        nextSceneId: 'spell-7',
        word: 'DECK',
      },
      {
        id: 'C',
        intent: 'flutter your feet',
        text: 'Kick your feet and glide to the boat.',
        nextSceneId: 'spell-7',
        word: 'KICK',
      },
      {
        id: 'D',
        intent: 'use the rope',
        text: 'Pull yourself up by the rope.',
        nextSceneId: 'spell-7',
        word: 'PULL',
      },
    ],
  },
  {
    id: 'spell-6c',
    prompt:
      'You wave to the keeper and she waves back as your boat drifts out. She calls out a warning about a big rock near the island. The sky is turning dark. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'watch for rock',
        text: 'Keep a sharp lookout for the big rock.',
        nextSceneId: 'spell-7',
        word: 'KEEP',
      },
      {
        id: 'B',
        intent: 'tap out a tune',
        text: 'Make music by tapping on the boat.',
        nextSceneId: 'spell-7',
        word: 'MUSIC',
      },
      {
        id: 'C',
        intent: 'switch on a light',
        text: 'Light the little lamp on the boat.',
        nextSceneId: 'spell-7',
        word: 'LAMP',
      },
      {
        id: 'D',
        intent: 'push the water',
        text: 'Paddle the boat toward the island.',
        nextSceneId: 'spell-7',
        word: 'PADDLE',
      },
    ],
  },
  {
    id: 'spell-6d',
    prompt:
      'You bring the net along and drag it behind the boat. Suddenly it tugs hard and something shiny wriggles inside. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'free the creature',
        text: 'Help the shiny thing out of the net.',
        nextSceneId: 'spell-7',
        word: 'HELP',
      },
      {
        id: 'B',
        intent: 'give it a jiggle',
        text: 'Shake the net gently over the boat.',
        nextSceneId: 'spell-7',
        word: 'SHAKE',
      },
      {
        id: 'C',
        intent: 'lay it out flat',
        text: 'Open the net wide on the boat floor.',
        nextSceneId: 'spell-7',
        word: 'OPEN',
      },
      {
        id: 'D',
        intent: 'stare at the catch',
        text: 'Look closely at the shiny thing.',
        nextSceneId: 'spell-7',
        word: 'LOOK',
      },
    ],
  },
];
