import type { StoryScene } from '../story';

export const spooky2: readonly StoryScene[] = [
  {
    id: 'spooky-spell-3',
    prompt:
      'A ghost girl named Elsie waits on the doorstep. She has forgotten something important, she says, and cannot leave until she finds it. Behind her, the door swings open by itself. What do you do first?',
    choices: [
      {
        id: 'A',
        intent: 'go up first',
        text: 'Start in the attic, under the sloping roof.',
        nextSceneId: 'spooky-spell-4a',
        word: 'ATTIC',
      },
      {
        id: 'B',
        intent: 'look under stairs',
        text: 'Open the closet under the stairs.',
        nextSceneId: 'spooky-spell-4b',
        word: 'CLOSET',
      },
      {
        id: 'C',
        intent: 'visit dining room',
        text: 'Go to the long table in the dining room.',
        nextSceneId: 'spooky-spell-4c',
        word: 'TABLE',
      },
      {
        id: 'D',
        intent: 'search the bedroom',
        text: "Look under Elsie's old bed.",
        nextSceneId: 'spooky-spell-4d',
        word: 'BED',
      },
    ],
  },
  {
    id: 'spooky-spell-4a',
    prompt:
      'You climb the stairs to the attic. Paper moths stir in the rafters, and something tall stands under a cloth. What next?',
    choices: [
      {
        id: 'A',
        intent: 'clean the trunk',
        text: 'Wipe the dust from a trunk.',
        nextSceneId: 'spooky-spell-5',
        word: 'DUST',
      },
      {
        id: 'B',
        intent: 'peek at toys',
        text: 'Open the toy chest and look inside.',
        nextSceneId: 'spooky-spell-5',
        word: 'CHEST',
      },
      {
        id: 'C',
        intent: 'reveal the shape',
        text: 'Lift the sheet from the tall shape.',
        nextSceneId: 'spooky-spell-5',
        word: 'SHEET',
      },
      {
        id: 'D',
        intent: 'shine upward',
        text: 'Hold your light up to the beams.',
        nextSceneId: 'spooky-spell-5',
        word: 'LIGHT',
      },
    ],
  },
  {
    id: 'spooky-spell-4b',
    prompt:
      'You open the closet under the stairs, and it goes back much further than it should. The coats are whispering. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'try the tall one',
        text: 'Try on the tallest hat on the hook.',
        nextSceneId: 'spooky-spell-5',
        word: 'HAT',
      },
      {
        id: 'B',
        intent: 'knock at the back',
        text: 'Knock on the back wall of the closet.',
        nextSceneId: 'spooky-spell-5',
        word: 'WALL',
      },
      {
        id: 'C',
        intent: 'pull the sleeve',
        text: 'Tug the sleeve of the smallest coat.',
        nextSceneId: 'spooky-spell-5',
        word: 'TUG',
      },
      {
        id: 'D',
        intent: 'pick it up',
        text: 'Pick up the single small shoe.',
        nextSceneId: 'spooky-spell-5',
        word: 'SHOE',
      },
    ],
  },
  {
    id: 'spooky-spell-4c',
    prompt:
      'You come to the long table in the dining room. It is laid for a birthday, but the candles have never been lit. Where do you look first?',
    choices: [
      {
        id: 'A',
        intent: 'hope for her',
        text: 'Make a birthday wish for Elsie.',
        nextSceneId: 'spooky-spell-5',
        word: 'WISH',
      },
      {
        id: 'B',
        intent: 'check the names',
        text: 'Read the guest cards at each place.',
        nextSceneId: 'spooky-spell-5',
        word: 'GUEST',
      },
      {
        id: 'C',
        intent: 'peek inside',
        text: 'Look in the silver bowl on the table.',
        nextSceneId: 'spooky-spell-5',
        word: 'BOWL',
      },
      {
        id: 'D',
        intent: 'make some music',
        text: 'Play the little flute beside a plate.',
        nextSceneId: 'spooky-spell-5',
        word: 'FLUTE',
      },
    ],
  },
  {
    id: 'spooky-spell-4d',
    prompt:
      "You look under Elsie's old bed, and two yellow eyes look back at you. It is a ghost cat, and it starts to purr. What do you do next?",
    choices: [
      {
        id: 'A',
        intent: 'stay very still',
        text: 'Hush, and let it come to you.',
        nextSceneId: 'spooky-spell-5',
        word: 'HUSH',
      },
      {
        id: 'B',
        intent: 'go with the cat',
        text: 'Follow it straight through the curtain.',
        nextSceneId: 'spooky-spell-5',
        word: 'FOLLOW',
      },
      {
        id: 'C',
        intent: 'offer your hand',
        text: 'Let it touch its nose to your hand.',
        nextSceneId: 'spooky-spell-5',
        word: 'TOUCH',
      },
      {
        id: 'D',
        intent: 'read the label',
        text: 'Find the dish with its name on it.',
        nextSceneId: 'spooky-spell-5',
        word: 'DISH',
      },
    ],
  },
];
