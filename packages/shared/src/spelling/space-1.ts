import type { StoryScene } from '../story';

export const space1: readonly StoryScene[] = [
  {
    id: 'space-spell-1',
    prompt: 'You are alone on the night watch. The beacon that guides every ship home goes dark. Twelve ships are still out there. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'read the final entry',
        text: "Open the beacon's log and read its last message.",
        nextSceneId: 'space-spell-2a',
        word: 'LOG',
      },
      {
        id: 'B',
        intent: 'reach the fleet',
        text: 'Call the missing ships and see who answers.',
        nextSceneId: 'space-spell-2b',
        word: 'CALL',
      },
      {
        id: 'C',
        intent: 'reach the scout ship',
        text: 'Run to the launch bay and find a ship.',
        nextSceneId: 'space-spell-2c',
        word: 'BAY',
      },
      {
        id: 'D',
        intent: 'search the airwaves',
        text: 'Turn the dial and listen for any signal.',
        nextSceneId: 'space-spell-2d',
        word: 'DIAL',
      },
    ],
  },
  {
    id: 'space-spell-2a',
    prompt: 'You open the log. The last line says: something is here. Below it sits a row of strange symbols, each one sharp on the screen. What next?',
    choices: [
      {
        id: 'A',
        intent: 'work out the pattern',
        text: 'Use logic to break the code.',
        nextSceneId: 'space-spell-3',
        word: 'LOGIC',
      },
      {
        id: 'B',
        intent: 'note the unusual marks',
        text: 'Copy down the odd symbols.',
        nextSceneId: 'space-spell-3',
        word: 'ODD',
      },
      {
        id: 'C',
        intent: 'sum the figures',
        text: 'Add up the numbers between the symbols.',
        nextSceneId: 'space-spell-3',
        word: 'ADD',
      },
      {
        id: 'D',
        intent: 'tell the captain later',
        text: 'Flag the message for the captain.',
        nextSceneId: 'space-spell-3',
        word: 'FLAG',
      },
    ],
  },
  {
    id: 'space-spell-2b',
    prompt: 'You call the missing ships, and one faint voice answers through the hiss. They are drifting toward a field of ice. What do you say?',
    choices: [
      {
        id: 'A',
        intent: 'say help is coming',
        text: 'Promise that aid is on its way.',
        nextSceneId: 'space-spell-3',
        word: 'AID',
      },
      {
        id: 'B',
        intent: 'learn what they see',
        text: 'Ask what the icy shapes look like.',
        nextSceneId: 'space-spell-3',
        word: 'ICY',
      },
      {
        id: 'C',
        intent: 'stay calm and ask where',
        text: 'Keep cool and ask for their position.',
        nextSceneId: 'space-spell-3',
        word: 'COOL',
      },
      {
        id: 'D',
        intent: 'point them to a star',
        text: 'Tell them to steer by the gold planet.',
        nextSceneId: 'space-spell-3',
        word: 'GOLD',
      },
    ],
  },
  {
    id: 'space-spell-2c',
    prompt: 'You run to the launch bay. The little scout ship Moth is still half repaired, one wing propped open with a clamp. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'ease the joint',
        text: 'Oil her stiff wing so it swings freely.',
        nextSceneId: 'space-spell-3',
        word: 'OIL',
      },
      {
        id: 'B',
        intent: 'replace the power part',
        text: 'Fit a new power coil inside the Moth.',
        nextSceneId: 'space-spell-3',
        word: 'COIL',
      },
      {
        id: 'C',
        intent: 'stow the air supply',
        text: 'Load the spare air tanks aboard the Moth.',
        nextSceneId: 'space-spell-3',
        word: 'LOAD',
      },
      {
        id: 'D',
        intent: 'leave right away',
        text: 'Fly her just as she is, half repaired.',
        nextSceneId: 'space-spell-3',
        word: 'FLY',
      },
    ],
  },
  {
    id: 'space-spell-2d',
    prompt: 'You turn the dial and listen. Under the static there is a slow, deep knocking, over and over, like a fist on a far door. What next?',
    choices: [
      {
        id: 'A',
        intent: 'make the signal clearer',
        text: 'Wrap the aerial in foil to sharpen the sound.',
        nextSceneId: 'space-spell-3',
        word: 'FOIL',
      },
      {
        id: 'B',
        intent: 'have the sound studied',
        text: 'Take the recording to the lab.',
        nextSceneId: 'space-spell-3',
        word: 'LAB',
      },
      {
        id: 'C',
        intent: 'search the archives',
        text: 'Dig through old recordings for a match.',
        nextSceneId: 'space-spell-3',
        word: 'DIG',
      },
      {
        id: 'D',
        intent: 'follow the sound outward',
        text: 'Trace it to the cold side of a small moon.',
        nextSceneId: 'space-spell-3',
        word: 'COLD',
      },
    ],
  },
];
