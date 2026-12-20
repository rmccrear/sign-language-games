import type { StoryScene } from '../story';

export const mystery1: readonly StoryScene[] = [
  {
    id: 'mystery-spell-1',
    prompt: 'The golden cup has vanished from your school the day before sports day. In its place is a black feather and a note: Look where the big clock ticks. What do you do?',
    choices: [
      { id: 'A', intent: 'pack the feather', text: 'Pack the black feather in your bag and set off.', nextSceneId: 'mystery-spell-2a', word: 'BAG' },
      { id: 'B', intent: 'chase the feather', text: 'Let the feather fly and chase after it.', nextSceneId: 'mystery-spell-2b', word: 'FLY' },
      { id: 'C', intent: 'follow the draft', text: 'Follow the cold breeze from the open window.', nextSceneId: 'mystery-spell-2c', word: 'COLD' },
      { id: 'D', intent: 'search the garden', text: 'Dig in the school garden for a clue.', nextSceneId: 'mystery-spell-2d', word: 'DIG' },
    ],
  },
  {
    id: 'mystery-spell-2a',
    prompt: 'You pack the black feather in your bag and step out into the town. The note says to look where the big clock ticks, but the streets are full of odd little shops. What do you do?',
    choices: [
      { id: 'A', intent: 'follow a pet', text: 'Follow a dog with a shiny collar down the lane.', nextSceneId: 'mystery-spell-3', word: 'DOG' },
      { id: 'B', intent: 'ask a shopper', text: 'Ask a lady in a flower shop about the clock.', nextSceneId: 'mystery-spell-3', word: 'LADY' },
      { id: 'C', intent: 'read a sign', text: 'Read the flag above a little shop for a clue.', nextSceneId: 'mystery-spell-3', word: 'FLAG' },
      { id: 'D', intent: 'shout a question', text: 'Call out to ask if anyone hears ticking.', nextSceneId: 'mystery-spell-3', word: 'CALL' },
    ],
  },
  {
    id: 'mystery-spell-2b',
    prompt: 'You let the black feather fly, and it drifts over the town like a tiny kite. It bounces past a bakery and a big blue door. What do you do?',
    choices: [
      { id: 'A', intent: 'ask a child', text: 'Ask a boy with a red cap if he saw the feather.', nextSceneId: 'mystery-spell-3', word: 'BOY' },
      { id: 'B', intent: 'follow the smell', text: 'Follow the smell of a warm loaf to the bakery door.', nextSceneId: 'mystery-spell-3', word: 'LOAF' },
      { id: 'C', intent: 'wait for mist', text: 'Wait for the fog to clear so you can see the clock.', nextSceneId: 'mystery-spell-3', word: 'FOG' },
      { id: 'D', intent: 'follow a sign', text: 'Follow the gold sign that points to the big clock.', nextSceneId: 'mystery-spell-3', word: 'GOLD' },
    ],
  },
  {
    id: 'mystery-spell-2c',
    prompt: 'You follow the cold breeze down a narrow lane. It curls around the corner and points toward the old clock tower. What do you do?',
    choices: [
      { id: 'A', intent: 'step to the door', text: 'Take a big step toward the tower door.', nextSceneId: 'mystery-spell-3', word: 'BIG' },
      { id: 'B', intent: 'turn a knob', text: 'Turn the dial on the little clock box by the gate.', nextSceneId: 'mystery-spell-3', word: 'DIAL' },
      { id: 'C', intent: 'watch a leaf', text: 'Watch a leaf fall and land by the tower steps.', nextSceneId: 'mystery-spell-3', word: 'FALL' },
      { id: 'D', intent: 'touch the handle', text: 'Touch the icy handle of the tower gate.', nextSceneId: 'mystery-spell-3', word: 'ICY' },
    ],
  },
  {
    id: 'mystery-spell-2d',
    prompt: 'You dig in the school garden and your fingers hit something hard. It is a little metal tag shaped like a clock, with an arrow pointing down the road. What do you do?',
    choices: [
      { id: 'A', intent: 'brush off dirt', text: 'Brush the clay off the tag and read the arrow.', nextSceneId: 'mystery-spell-3', word: 'CLAY' },
      { id: 'B', intent: 'aim for the tower', text: 'Make it your goal to follow the arrow to the tower.', nextSceneId: 'mystery-spell-3', word: 'GOAL' },
      { id: 'C', intent: 'carry the tag', text: 'Load the tag into your bag and walk down the road.', nextSceneId: 'mystery-spell-3', word: 'LOAD' },
      { id: 'D', intent: 'be brave', text: 'Be bold and march straight down the road.', nextSceneId: 'mystery-spell-3', word: 'BOLD' },
    ],
  },
];
