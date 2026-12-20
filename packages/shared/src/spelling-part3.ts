import type { StoryScene } from './story';

export const spellingPart3: readonly StoryScene[] = [
  {
    id: 'spell-5',
    prompt: "In the heart of the island you find an old sailor, Nell, your grandmother's first mate, before a stone door she has guarded for forty years. Only family may open it. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'work the puzzle',
        text: 'Solve the three stone rings on the door.',
        nextSceneId: 'spell-6a',
        word: 'SOLVE',
      },
      {
        id: 'B',
        intent: 'present family keepsake',
        text: 'Show her the ring your grandmother left you.',
        nextSceneId: 'spell-6b',
        word: 'RING',
      },
      {
        id: 'C',
        intent: 'tell what you know',
        text: 'Answer her question about your grandmother.',
        nextSceneId: 'spell-6c',
        word: 'ANSWER',
      },
      {
        id: 'D',
        intent: 'hear the old story',
        text: 'Listen to what happened that night.',
        nextSceneId: 'spell-6d',
        word: 'LISTEN',
      },
    ],
  },
  {
    id: 'spell-6a',
    prompt: 'You turn the three cold stone rings on the door. They show a moon, a ship and a key, then turn with a deep click. What next?',
    choices: [
      {
        id: 'A',
        intent: 'start with night symbol',
        text: 'Line up the moon on the ring first.',
        nextSceneId: 'spell-7',
        word: 'MOON',
      },
      {
        id: 'B',
        intent: 'move it upward',
        text: 'Turn the key ring to the top.',
        nextSceneId: 'spell-7',
        word: 'KEY',
      },
      {
        id: 'C',
        intent: 'place the vessel',
        text: 'Set the ship on the wave line.',
        nextSceneId: 'spell-7',
        word: 'SHIP',
      },
      {
        id: 'D',
        intent: 'move them together',
        text: 'Push all three rings at once.',
        nextSceneId: 'spell-7',
        word: 'PUSH',
      },
    ],
  },
  {
    id: 'spell-6b',
    prompt: 'You show Nell the ring your grandmother left you, and it fits a slot in the rock. The door grinds half open and sticks. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'dig at the base',
        text: 'Kneel and clear the sand from under the door.',
        nextSceneId: 'spell-7',
        word: 'KNEEL',
      },
      {
        id: 'B',
        intent: 'go over the edge',
        text: 'Climb through the gap at the top.',
        nextSceneId: 'spell-7',
        word: 'CLIMB',
      },
      {
        id: 'C',
        intent: 'send in light',
        text: 'Pass a lamp through and look inside.',
        nextSceneId: 'spell-7',
        word: 'LAMP',
      },
      {
        id: 'D',
        intent: 'heave as a team',
        text: 'Pull together with Nell on the door.',
        nextSceneId: 'spell-7',
        word: 'PULL',
      },
    ],
  },
  {
    id: 'spell-6c',
    prompt: 'You answer her question about your grandmother. Nell asks what your grandmother loved best in the world. What do you say?',
    choices: [
      {
        id: 'A',
        intent: 'name her singing',
        text: 'Say music, because she sang at every meal.',
        nextSceneId: 'spell-7',
        word: 'MUSIC',
      },
      {
        id: 'B',
        intent: 'name her return',
        text: 'Say home, because she always came back.',
        nextSceneId: 'spell-7',
        word: 'HOME',
      },
      {
        id: 'C',
        intent: 'name rough weather',
        text: 'Say a good storm, because she never feared one.',
        nextSceneId: 'spell-7',
        word: 'STORM',
      },
      {
        id: 'D',
        intent: 'name all the sailors',
        text: 'Say her people, every one of her crew.',
        nextSceneId: 'spell-7',
        word: 'PEOPLE',
      },
    ],
  },
  {
    id: 'spell-6d',
    prompt: 'You listen to what happened that night. Nell says your grandmother let the ship sink to save every sailor aboard. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'show your gratitude',
        text: 'Thank Nell for telling you.',
        nextSceneId: 'spell-7',
        word: 'THANK',
      },
      {
        id: 'B',
        intent: 'say her name aloud',
        text: "Speak your grandmother's name to the door.",
        nextSceneId: 'spell-7',
        word: 'SPEAK',
      },
      {
        id: 'C',
        intent: 'vow to remember',
        text: 'Promise to keep the story alive.',
        nextSceneId: 'spell-7',
        word: 'KEEP',
      },
      {
        id: 'D',
        intent: 'place it nearby',
        text: "Lay your map beside Nell's.",
        nextSceneId: 'spell-7',
        word: 'MAP',
      },
    ],
  },
];
