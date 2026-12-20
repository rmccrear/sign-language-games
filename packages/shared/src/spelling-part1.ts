import type { StoryScene } from './story';

export const spellingPart1: readonly StoryScene[] = [
  {
    id: 'spell-1',
    prompt:
      'After a wild storm, a locked sea chest washes up in your bay. Your own family name is carved into the wet wood. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ask the keeper',
        text: 'Take it to the old lighthouse keeper, who knows every wreck.',
        nextSceneId: 'spell-2a',
        word: 'OLD',
      },
      {
        id: 'B',
        intent: 'open the chest',
        text: 'Prise up the lid with a driftwood stick.',
        nextSceneId: 'spell-2b',
        word: 'LID',
      },
      {
        id: 'C',
        intent: 'search the shore',
        text: 'Dig in the sand where it lay, in case there is more.',
        nextSceneId: 'spell-2c',
        word: 'DIG',
      },
      {
        id: 'D',
        intent: 'look for the wreck',
        text: 'Search the bay for the ship it came from.',
        nextSceneId: 'spell-2d',
        word: 'BAY',
      },
    ],
  },
  {
    id: 'spell-2a',
    prompt:
      'You carry the chest up to the lighthouse, and the keeper goes pale. The chest is from the Lark, your grandmother\u2019s ship, lost forty years ago. What do you ask?',
    choices: [
      {
        id: 'A',
        intent: 'wonder about treasure',
        text: 'Ask if the Lark was carrying gold.',
        nextSceneId: 'spell-3',
        word: 'GOLD',
      },
      {
        id: 'B',
        intent: 'hear it all',
        text: 'Make cocoa and ask for the whole story.',
        nextSceneId: 'spell-3',
        word: 'COCOA',
      },
      {
        id: 'C',
        intent: 'check the records',
        text: "Read the Lark's entry in the lighthouse log.",
        nextSceneId: 'spell-3',
        word: 'LOG',
      },
      {
        id: 'D',
        intent: 'ask a hard question',
        text: 'Be bold and ask why nobody ever told you.',
        nextSceneId: 'spell-3',
        word: 'BOLD',
      },
    ],
  },
  {
    id: 'spell-2b',
    prompt:
      'The lid cracks open under your driftwood stick. The chest looks empty, but a torn map hides under a false bottom. What now?',
    choices: [
      {
        id: 'A',
        intent: 'line up the coast',
        text: 'Fold the map along its old creases to line up the coast.',
        nextSceneId: 'spell-3',
        word: 'FOLD',
      },
      {
        id: 'B',
        intent: 'study the mark',
        text: 'Trace the odd symbol in the corner.',
        nextSceneId: 'spell-3',
        word: 'ODD',
      },
      {
        id: 'C',
        intent: 'reveal the marks',
        text: 'Rub it with coal to bring up hidden marks.',
        nextSceneId: 'spell-3',
        word: 'COAL',
      },
      {
        id: 'D',
        intent: 'do the sums',
        text: 'Add up the numbers along its edge.',
        nextSceneId: 'spell-3',
        word: 'ADD',
      },
    ],
  },
  {
    id: 'spell-2c',
    prompt:
      "You dig in the sand where the chest lay, and your fingers strike brass. It is a ship's telescope, packed in clay to keep it safe. What next?",
    choices: [
      {
        id: 'A',
        intent: 'find whose it was',
        text: 'Wash off the clay and look for a name.',
        nextSceneId: 'spell-3',
        word: 'CLAY',
      },
      {
        id: 'B',
        intent: 'keep it safe',
        text: 'Wrap it up safely in your bag.',
        nextSceneId: 'spell-3',
        word: 'BAG',
      },
      {
        id: 'C',
        intent: 'test the mechanism',
        text: 'Turn the small dial on its side.',
        nextSceneId: 'spell-3',
        word: 'DIAL',
      },
      {
        id: 'D',
        intent: 'look out to sea',
        text: 'Point it through the fog at the horizon.',
        nextSceneId: 'spell-3',
        word: 'FOG',
      },
    ],
  },
  {
    id: 'spell-2d',
    prompt:
      'You search the bay, and at low water a broken mast pokes out of the waves. A name board on it reads Lark. What will you try?',
    choices: [
      {
        id: 'A',
        intent: 'free the cloth',
        text: 'Untangle the faded flag from the mast.',
        nextSceneId: 'spell-3',
        word: 'FLAG',
      },
      {
        id: 'B',
        intent: 'haul it ashore',
        text: 'Fetch a coil of rope to pull the name board in.',
        nextSceneId: 'spell-3',
        word: 'COIL',
      },
      {
        id: 'C',
        intent: 'go in closer',
        text: 'Wade into the icy shallows for a closer look.',
        nextSceneId: 'spell-3',
        word: 'ICY',
      },
      {
        id: 'D',
        intent: 'question the boy',
        text: 'Ask the lad mending nets what he knows.',
        nextSceneId: 'spell-3',
        word: 'LAD',
      },
    ],
  },
];
