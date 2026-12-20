import type { StoryScene } from './story';

export const spellingPart4: readonly StoryScene[] = [
  {
    id: 'spell-7',
    prompt: "The door opens at last. There is no gold, only what the crew left behind: letters, instruments, the ship's bell. The sea creeps into the cave, cold at your ankles. What do you save first?",
    choices: [
      {
        id: 'A',
        intent: 'letters first',
        text: 'Carry out the box of letters, two hands underneath.',
        nextSceneId: 'spell-8a',
        word: 'BOX',
      },
      {
        id: 'B',
        intent: 'rescue her belongings',
        text: 'Be quick and help Nell gather her things.',
        nextSceneId: 'spell-8b',
        word: 'QUICK',
      },
      {
        id: 'C',
        intent: 'rope the bell',
        text: 'Use the extra rope to haul out the bell.',
        nextSceneId: 'spell-8c',
        word: 'EXTRA',
      },
      {
        id: 'D',
        intent: 'steady relay',
        text: 'Pass the treasures out six at a time.',
        nextSceneId: 'spell-8d',
        word: 'SIX',
      },
    ],
  },
  {
    id: 'spell-8a',
    prompt: 'You lift the box of letters out into the light, and every one is dry. Each is addressed to a family in your village, never delivered. Where do you begin?',
    choices: [
      {
        id: 'A',
        intent: 'knock together',
        text: 'Join Nell and knock on the first door together.',
        nextSceneId: 'spell-end',
        word: 'JOIN',
      },
      {
        id: 'B',
        intent: 'read aloud',
        text: 'Amaze the village by reading one letter aloud.',
        nextSceneId: 'spell-end',
        word: 'AMAZE',
      },
      {
        id: 'C',
        intent: 'keep own letter',
        text: 'Keep the one addressed to you as your prize.',
        nextSceneId: 'spell-end',
        word: 'PRIZE',
      },
      {
        id: 'D',
        intent: 'many deliveries',
        text: 'Deliver a dozen before the sun goes down.',
        nextSceneId: 'spell-end',
        word: 'DOZEN',
      },
    ],
  },
  {
    id: 'spell-8b',
    prompt: 'You help Nell gather her things, and she steps into your boat with one small bag. She has not left this island in forty years. How do you bring her home?',
    choices: [
      {
        id: 'A',
        intent: 'dock dance',
        text: 'Dance a jig with her on the dock.',
        nextSceneId: 'spell-end',
        word: 'JIG',
      },
      {
        id: 'B',
        intent: 'offer the room',
        text: 'Give her the cozy room with the sea view.',
        nextSceneId: 'spell-end',
        word: 'COZY',
      },
      {
        id: 'C',
        intent: 'sail home',
        text: 'Let the breeze carry you both home.',
        nextSceneId: 'spell-end',
        word: 'BREEZE',
      },
      {
        id: 'D',
        intent: 'watch island fade',
        text: 'Watch the island fade into the haze.',
        nextSceneId: 'spell-end',
        word: 'HAZE',
      },
    ],
  },
  {
    id: 'spell-8c',
    prompt: 'You haul on the extra rope, and the bell of the Lark swings free, green with age and still whole. What becomes of it now?',
    choices: [
      {
        id: 'A',
        intent: 'hang the bell',
        text: 'Hang it on the jetty for every sailor to hear.',
        nextSceneId: 'spell-end',
        word: 'JETTY',
      },
      {
        id: 'B',
        intent: 'polish the name',
        text: 'Polish the bronze until her name shines.',
        nextSceneId: 'spell-end',
        word: 'BRONZE',
      },
      {
        id: 'C',
        intent: 'ring for crew',
        text: 'Seize the rope and ring it for the crew.',
        nextSceneId: 'spell-end',
        word: 'SEIZE',
      },
      {
        id: 'D',
        intent: 'hear the note',
        text: 'Enjoy its first long note in forty years.',
        nextSceneId: 'spell-end',
        word: 'ENJOY',
      },
    ],
  },
  {
    id: 'spell-8d',
    prompt: 'Six at a time, you pass the treasures out, and every last thing is saved. All of it waits in a line on the sand, warm in the evening sun. How does the story end?',
    choices: [
      {
        id: 'A',
        intent: 'return everything',
        text: 'Give each object back to its family.',
        nextSceneId: 'spell-end',
        word: 'OBJECT',
      },
      {
        id: 'B',
        intent: 'keep her keepsake',
        text: 'Keep only the little jewel she always wore.',
        nextSceneId: 'spell-end',
        word: 'JEWEL',
      },
      {
        id: 'C',
        intent: 'light the tower',
        text: 'Light the lighthouse in a blaze of light for the Lark.',
        nextSceneId: 'spell-end',
        word: 'BLAZE',
      },
      {
        id: 'D',
        intent: 'warm and tell',
        text: "Warm your frozen fingers at Nell's stove and begin the story.",
        nextSceneId: 'spell-end',
        word: 'FROZEN',
      },
    ],
  },
];
