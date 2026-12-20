import type { StoryScene } from '../story';

export const mystery1: readonly StoryScene[] = [
  {
    id: 'mystery-spell-1',
    prompt:
      "It is the town's birthday, and the great bell is gone from the clock tower. It weighs more than a car, and the tower door is still locked. You are the detective: what do you do?",
    choices: [
      {
        id: 'A',
        intent: "check the caretaker's story",
        text: "Check the caretaker's alibi before anything else.",
        nextSceneId: 'mystery-spell-2a',
        word: 'ALIBI',
      },
      {
        id: 'B',
        intent: 'study the footprints',
        text: 'Study the clay footprints on the stairs.',
        nextSceneId: 'mystery-spell-2b',
        word: 'CLAY',
      },
      {
        id: 'C',
        intent: 'sniff the spilled trail',
        text: 'Sniff the oil spilled near the ropes.',
        nextSceneId: 'mystery-spell-2c',
        word: 'OIL',
      },
      {
        id: 'D',
        intent: 'question the witness',
        text: 'Question the lady who heard a noise.',
        nextSceneId: 'mystery-spell-2d',
        word: 'LADY',
      },
    ],
  },
  {
    id: 'mystery-spell-2a',
    prompt:
      'You ask the caretaker about his alibi. He says he was at the bakery until midnight, and his sleeves are covered in dust. What next?',
    choices: [
      {
        id: 'A',
        intent: 'check what he carries',
        text: 'Ask to see inside his bag.',
        nextSceneId: 'mystery-spell-3',
        word: 'BAG',
      },
      {
        id: 'B',
        intent: 'phone the bakery',
        text: 'Call the bakery to check his story.',
        nextSceneId: 'mystery-spell-3',
        word: 'CALL',
      },
      {
        id: 'C',
        intent: 'tell him plainly',
        text: 'Tell him kindly that he does not fool you.',
        nextSceneId: 'mystery-spell-3',
        word: 'FOOL',
      },
      {
        id: 'D',
        intent: 'follow the growling',
        text: 'See why his dog is growling at the cellar door.',
        nextSceneId: 'mystery-spell-3',
        word: 'DOG',
      },
    ],
  },
  {
    id: 'mystery-spell-2b',
    prompt:
      'You study the clay footprints on the stairs. They go up, and none of them come down. What will you try?',
    choices: [
      {
        id: 'A',
        intent: 'copy the shape',
        text: 'Fold paper over a print to copy its shape.',
        nextSceneId: 'mystery-spell-3',
        word: 'FOLD',
      },
      {
        id: 'B',
        intent: 'bag the thread',
        text: 'Bag the gold thread caught on a nail.',
        nextSceneId: 'mystery-spell-3',
        word: 'GOLD',
      },
      {
        id: 'C',
        intent: 'open the floor hatch',
        text: 'Lift the lid of a hatch in the floor.',
        nextSceneId: 'mystery-spell-3',
        word: 'LID',
      },
      {
        id: 'D',
        intent: 'measure the worn boot',
        text: 'Measure the odd, worn-down left boot.',
        nextSceneId: 'mystery-spell-3',
        word: 'ODD',
      },
    ],
  },
  {
    id: 'mystery-spell-2c',
    prompt:
      'You sniff the oil spilled near the ropes. The drips run to the middle of the floor and stop. Where do you look now?',
    choices: [
      {
        id: 'A',
        intent: 'study the rope',
        text: 'Examine the fresh coil of rope.',
        nextSceneId: 'mystery-spell-3',
        word: 'COIL',
      },
      {
        id: 'B',
        intent: 'work out the drop',
        text: 'Work out how far a bell would fall.',
        nextSceneId: 'mystery-spell-3',
        word: 'FALL',
      },
      {
        id: 'C',
        intent: 'reason it went down',
        text: 'Use logic: if it never went out, it went down.',
        nextSceneId: 'mystery-spell-3',
        word: 'LOGIC',
      },
      {
        id: 'D',
        intent: 'check the stopped clock',
        text: 'Check what time the clock dial stopped.',
        nextSceneId: 'mystery-spell-3',
        word: 'DIAL',
      },
    ],
  },
  {
    id: 'mystery-spell-2d',
    prompt:
      'You question the lady who heard a noise. She says she heard a hammer, deep under the street, at two in the morning. What next?',
    choices: [
      {
        id: 'A',
        intent: 'feel for a draught',
        text: 'Feel for cold air between the stones.',
        nextSceneId: 'mystery-spell-3',
        word: 'COLD',
      },
      {
        id: 'B',
        intent: 'search for wheel tracks',
        text: 'Search the fog for wheel tracks.',
        nextSceneId: 'mystery-spell-3',
        word: 'FOG',
      },
      {
        id: 'C',
        intent: 'make her your lookout',
        text: 'Make her your ally and lookout.',
        nextSceneId: 'mystery-spell-3',
        word: 'ALLY',
      },
      {
        id: 'D',
        intent: 'borrow her map',
        text: 'Borrow her old map of the town.',
        nextSceneId: 'mystery-spell-3',
        word: 'OLD',
      },
    ],
  },
];
