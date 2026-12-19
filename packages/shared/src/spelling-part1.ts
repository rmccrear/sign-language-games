import type { StoryScene } from './story';

export const spellingPart1: readonly StoryScene[] = [
  {
    id: 'spell-1',
    prompt:
      'A goofy dog drops a small locked box at your feet. The tag says: Take me to the old lighthouse. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'put box in bag',
        text: 'Add the little box to your bag and head for the sea.',
        nextSceneId: 'spell-2a',
        word: 'ADD',
      },
      {
        id: 'B',
        intent: 'look for owner',
        text: 'Say this is a bad idea and look for the owner first.',
        nextSceneId: 'spell-2b',
        word: 'BAD',
      },
      {
        id: 'C',
        intent: 'call a cab',
        text: 'Call a cab to take you to the old lighthouse.',
        nextSceneId: 'spell-2c',
        word: 'CAB',
      },
      {
        id: 'D',
        intent: 'ask Dad',
        text: 'Ask Dad what to do about the box and the dog.',
        nextSceneId: 'spell-2d',
        word: 'DAD',
      },
    ],
  },
  {
    id: 'spell-2a',
    prompt:
      'You add the little box to your bag and start down the road to the sea. The happy dog walks beside you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'follow the dog',
        text: 'Follow the dog as it trots ahead toward the water.',
        nextSceneId: 'spell-3',
        word: 'DOG',
      },
      {
        id: 'B',
        intent: 'follow the flag',
        text: 'Follow the red flag flying over the path to the bay.',
        nextSceneId: 'spell-3',
        word: 'FLAG',
      },
      {
        id: 'C',
        intent: 'oil the gate',
        text: 'Oil the rusty hinge on the dock gate so it opens.',
        nextSceneId: 'spell-3',
        word: 'OIL',
      },
      {
        id: 'D',
        intent: 'pick up gold',
        text: 'Pick up the gold coin you spot shining in the sand.',
        nextSceneId: 'spell-3',
        word: 'GOLD',
      },
    ],
  },
  {
    id: 'spell-2b',
    prompt:
      'You say this is a bad idea and go look for the owner first. The dog trots after you into town. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ask the lady',
        text: 'Ask the lady with the fruit cart if the box is hers.',
        nextSceneId: 'spell-3',
        word: 'LADY',
      },
      {
        id: 'B',
        intent: 'call out',
        text: 'Call out to people on the street about the lost box.',
        nextSceneId: 'spell-3',
        word: 'CALL',
      },
      {
        id: 'C',
        intent: 'show the girl',
        text: 'Show the box to a girl who just set down her doll.',
        nextSceneId: 'spell-3',
        word: 'DOLL',
      },
      {
        id: 'D',
        intent: 'ask the boy',
        text: 'Ask the boy on the bike if he knows who lost the box.',
        nextSceneId: 'spell-3',
        word: 'BOY',
      },
    ],
  },
  {
    id: 'spell-2c',
    prompt:
      'The cab bumps along the coast road with you, the dog, and the box. The lighthouse is close now. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'share your food',
        text: 'Share your food with the hungry cab driver.',
        nextSceneId: 'spell-3',
        word: 'FOOD',
      },
      {
        id: 'B',
        intent: 'get cool air',
        text: 'Ask the driver to roll a window down for cool air.',
        nextSceneId: 'spell-3',
        word: 'COOL',
      },
      {
        id: 'C',
        intent: 'check the box',
        text: 'Dig in your bag to make sure the box is safe.',
        nextSceneId: 'spell-3',
        word: 'DIG',
      },
      {
        id: 'D',
        intent: 'say you are glad',
        text: 'Tell the driver you are glad the ride is so fun.',
        nextSceneId: 'spell-3',
        word: 'GLAD',
      },
    ],
  },
  {
    id: 'spell-2d',
    prompt:
      'Dad says he will walk with you to the old lighthouse. The sun is getting low and the dog leads the way. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'fold the map',
        text: 'Fold the little map Dad drew on a napkin.',
        nextSceneId: 'spell-3',
        word: 'FOLD',
      },
      {
        id: 'B',
        intent: 'tap the lid',
        text: 'Tap the lid of the box and guess what is inside.',
        nextSceneId: 'spell-3',
        word: 'LID',
      },
      {
        id: 'C',
        intent: 'set a goal',
        text: 'Tell Dad your goal is to reach the light by sunset.',
        nextSceneId: 'spell-3',
        word: 'GOAL',
      },
      {
        id: 'D',
        intent: 'share a drink',
        text: 'Share an icy lemonade with Dad on the long walk.',
        nextSceneId: 'spell-3',
        word: 'ICY',
      },
    ],
  },
];
