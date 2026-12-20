import type { StoryScene } from '../story';

export const everyday1: readonly StoryScene[] = [
  {
    id: 'everyday-spell-1',
    prompt:
      'Rain runs down the glass of the bus shelter. A dog sits alone on the bench, and his tag says CAPTAIN. The phone number has worn away, and he does not turn when you speak. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'offer a snack',
        text: 'Offer him some food from your bag.',
        nextSceneId: 'everyday-spell-2a',
        word: 'FOOD',
      },
      {
        id: 'B',
        intent: 'ask the waiting woman',
        text: 'Ask the lady waiting for the bus.',
        nextSceneId: 'everyday-spell-2b',
        word: 'LADY',
      },
      {
        id: 'C',
        intent: 'sit and wait quietly',
        text: 'Sit on your bag and let him come to you.',
        nextSceneId: 'everyday-spell-2c',
        word: 'BAG',
      },
      {
        id: 'D',
        intent: 'call home for help',
        text: 'Phone your dad from the shelter.',
        nextSceneId: 'everyday-spell-2d',
        word: 'DAD',
      },
    ],
  },
  {
    id: 'everyday-spell-2a',
    prompt:
      'He takes the food from your hand, polite as anything, then looks at your hands, not your face. Rain drips off the end of his nose. What next?',
    choices: [
      {
        id: 'A',
        intent: 'praise him gently',
        text: 'Tell him he is a good dog.',
        nextSceneId: 'everyday-spell-3',
        word: 'GOOD',
      },
      {
        id: 'B',
        intent: 'ask the cyclist nearby',
        text: 'Ask the boy on the bike if he knows him.',
        nextSceneId: 'everyday-spell-3',
        word: 'BOY',
      },
      {
        id: 'C',
        intent: 'buy bread to share',
        text: 'Buy a small loaf to share with him.',
        nextSceneId: 'everyday-spell-3',
        word: 'LOAF',
      },
      {
        id: 'D',
        intent: 'read the worn collar',
        text: 'Look for a name on his old collar.',
        nextSceneId: 'everyday-spell-3',
        word: 'OLD',
      },
    ],
  },
  {
    id: 'everyday-spell-2b',
    prompt:
      'The lady at the bus stop leans down and tells you she sees him every morning, with a tall man in a yellow coat. The rain keeps falling on the roof. What do you ask?',
    choices: [
      {
        id: 'A',
        intent: 'ask about the route',
        text: 'Ask which way they go on their daily walk.',
        nextSceneId: 'everyday-spell-3',
        word: 'DAILY',
      },
      {
        id: 'B',
        intent: 'walk toward the water',
        text: 'Walk down to the bay to look for them.',
        nextSceneId: 'everyday-spell-3',
        word: 'BAY',
      },
      {
        id: 'C',
        intent: 'ask at the corner shop',
        text: 'Ask at the local shop about the man.',
        nextSceneId: 'everyday-spell-3',
        word: 'LOCAL',
      },
      {
        id: 'D',
        intent: 'ask her to phone you',
        text: 'Ask her to call if she sees the man.',
        nextSceneId: 'everyday-spell-3',
        word: 'CALL',
      },
    ],
  },
  {
    id: 'everyday-spell-2c',
    prompt:
      'You sit on your bag and wait, and the rain drums on the shelter roof. After a while he comes over, sits down and watches your hands. What do you try?',
    choices: [
      {
        id: 'A',
        intent: 'offer your sleeve',
        text: 'Let the dog sniff your sleeve.',
        nextSceneId: 'everyday-spell-3',
        word: 'DOG',
      },
      {
        id: 'B',
        intent: 'make a dry bed',
        text: 'Fold your sweater into a dry bed for him.',
        nextSceneId: 'everyday-spell-3',
        word: 'FOLD',
      },
      {
        id: 'C',
        intent: 'warm his ears',
        text: 'Rub his cold ears dry with your hands.',
        nextSceneId: 'everyday-spell-3',
        word: 'COLD',
      },
      {
        id: 'D',
        intent: 'start a game',
        text: 'Roll him a ball and see what he does.',
        nextSceneId: 'everyday-spell-3',
        word: 'BALL',
      },
    ],
  },
  {
    id: 'everyday-spell-2d',
    prompt:
      'Your dad comes with an umbrella and a big towel. He kneels on the wet pavement and rubs Captain down, and the rain goes on and on. What next?',
    choices: [
      {
        id: 'A',
        intent: 'get him into the car',
        text: 'Load Captain into the back of the car.',
        nextSceneId: 'everyday-spell-3',
        word: 'LOAD',
      },
      {
        id: 'B',
        intent: 'try the worn number',
        text: 'Dial the few digits you can read from the tag.',
        nextSceneId: 'everyday-spell-3',
        word: 'DIAL',
      },
      {
        id: 'C',
        intent: 'post him online',
        text: 'Add his photo to the lost pets page.',
        nextSceneId: 'everyday-spell-3',
        word: 'ADD',
      },
      {
        id: 'D',
        intent: 'stop the passing vet',
        text: 'Flag down the vet as she drives by.',
        nextSceneId: 'everyday-spell-3',
        word: 'FLAG',
      },
    ],
  },
];
