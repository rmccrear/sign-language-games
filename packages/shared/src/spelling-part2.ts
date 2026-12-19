import type { StoryScene } from './story';

export const spellingPart2: readonly StoryScene[] = [
  {
    id: 'spell-3',
    prompt:
      'At sunset you and the dog reach the old lighthouse with the box. The big door is shut, and something moves inside. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'sit and watch',
        text: 'Sit down with the dog and watch the quiet door.',
        nextSceneId: 'spell-4a',
        word: 'SIT',
      },
      {
        id: 'B',
        intent: 'tell the dog',
        text: 'Tell the dog you will knock very soon.',
        nextSceneId: 'spell-4b',
        word: 'TELL',
      },
      {
        id: 'C',
        intent: 'lift the box',
        text: 'Lift the box and give it a gentle shake.',
        nextSceneId: 'spell-4c',
        word: 'LIFT',
      },
      {
        id: 'D',
        intent: 'ring the bell',
        text: 'Ring the old brass bell beside the door.',
        nextSceneId: 'spell-4d',
        word: 'BELL',
      },
    ],
  },
  {
    id: 'spell-4a',
    prompt:
      'You sit by the shut door with the dog. It creaks open, and a kind old face peeks out at you both. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'greet loudly',
        text: 'Shout hello so the keeper hears you over the sea.',
        nextSceneId: 'spell-5',
        word: 'SHOUT',
      },
      {
        id: 'B',
        intent: 'hug the dog',
        text: 'Hug the dog and walk in with a big grin.',
        nextSceneId: 'spell-5',
        word: 'HUG',
      },
      {
        id: 'C',
        intent: 'wait politely',
        text: 'Wait patiently until you are asked inside.',
        nextSceneId: 'spell-5',
        word: 'WAIT',
      },
      {
        id: 'D',
        intent: 'bow like a guest',
        text: 'Bow low like a fancy guest and say thank you.',
        nextSceneId: 'spell-5',
        word: 'BOW',
      },
    ],
  },
  {
    id: 'spell-4b',
    prompt:
      'You knock on the big door. It opens, and an old keeper with a shiny lantern smiles down at you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'greet the keeper',
        text: 'Say hello and tell the keeper why you came.',
        nextSceneId: 'spell-5',
        word: 'HELLO',
      },
      {
        id: 'B',
        intent: 'wish good evening',
        text: 'Wish the keeper a good evening with a wave.',
        nextSceneId: 'spell-5',
        word: 'WISH',
      },
      {
        id: 'C',
        intent: 'show the clue box',
        text: 'Hold up the box and call it a big clue.',
        nextSceneId: 'spell-5',
        word: 'CLUE',
      },
      {
        id: 'D',
        intent: 'guess supper',
        text: 'Guess out loud what the keeper had for supper.',
        nextSceneId: 'spell-5',
        word: 'GUESS',
      },
    ],
  },
  {
    id: 'spell-4c',
    prompt:
      'You lift the box and shake it gently. Something goes clink inside, and the door opens with a lantern glowing. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ask about ghost',
        text: 'Ask the keeper if the clink was made by a ghost.',
        nextSceneId: 'spell-5',
        word: 'GHOST',
      },
      {
        id: 'B',
        intent: 'watch the lantern',
        text: 'Watch the keeper lift the lantern up high.',
        nextSceneId: 'spell-5',
        word: 'WATCH',
      },
      {
        id: 'C',
        intent: 'grin widely',
        text: 'Show all your teeth in a giant friendly grin.',
        nextSceneId: 'spell-5',
        word: 'TEETH',
      },
      {
        id: 'D',
        intent: 'clean the box',
        text: 'Blow the dust off the box and hold it out.',
        nextSceneId: 'spell-5',
        word: 'DUST',
      },
    ],
  },
  {
    id: 'spell-4d',
    prompt:
      'You ring the old bell by the door. Ding-dong! The keeper laughs and welcomes you and the dog inside. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'wonder about owl',
        text: 'Ask if a pet owl lives up in the tall tower.',
        nextSceneId: 'spell-5',
        word: 'OWL',
      },
      {
        id: 'B',
        intent: 'sniff the supper',
        text: 'Sniff the air and ask if supper is stew.',
        nextSceneId: 'spell-5',
        word: 'STEW',
      },
      {
        id: 'C',
        intent: 'get cleaned up',
        text: 'Ask for warm water to wash your sandy hands.',
        nextSceneId: 'spell-5',
        word: 'WASH',
      },
      {
        id: 'D',
        intent: 'share a laugh',
        text: 'Laugh along with the jolly old keeper.',
        nextSceneId: 'spell-5',
        word: 'LAUGH',
      },
    ],
  },
];
