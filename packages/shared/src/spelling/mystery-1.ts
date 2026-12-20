import type { StoryScene } from '../story';

export const mystery1: readonly StoryScene[] = [
  {
    id: 'mystery-spell-1',
    prompt: 'The golden cup has vanished from your school the day before sports day. In its place is a black feather and a note: Look where the big clock ticks. What do you do?',
    choices: [
      { id: 'A', intent: 'pack the feather', text: 'Pack the black feather in your BAG and set off.', nextSceneId: 'mystery-spell-2a', word: 'BAG' },
      { id: 'B', intent: 'chase the feather', text: 'Let the feather FLY and chase after it.', nextSceneId: 'mystery-spell-2b', word: 'FLY' },
      { id: 'C', intent: 'follow the draft', text: 'Follow the COLD breeze from the open window.', nextSceneId: 'mystery-spell-2c', word: 'COLD' },
      { id: 'D', intent: 'search the garden', text: 'DIG in the school garden for a clue.', nextSceneId: 'mystery-spell-2d', word: 'DIG' },
    ],
  },
  {
    id: 'mystery-spell-2a',
    prompt: 'You pack the black feather in your BAG and step out into the town. The note says to look where the big clock ticks, but the streets are full of odd little shops. What do you do?',
    choices: [
      { id: 'A', intent: 'follow a pet', text: 'Follow a DOG with a shiny collar down the lane.', nextSceneId: 'mystery-spell-3', word: 'DOG' },
      { id: 'B', intent: 'ask a shopper', text: 'Ask a LADY in a flower shop about the clock.', nextSceneId: 'mystery-spell-3', word: 'LADY' },
      { id: 'C', intent: 'read a sign', text: 'Read the FLAG above a little shop for a clue.', nextSceneId: 'mystery-spell-3', word: 'FLAG' },
      { id: 'D', intent: 'spot a poster', text: 'Look at a CALF poster by the shop door and listen.', nextSceneId: 'mystery-spell-3', word: 'CALF' },
    ],
  },
  {
    id: 'mystery-spell-2b',
    prompt: 'You let the black feather FLY, and it drifts over the town like a tiny kite. It bounces past a bakery and a big blue door. What do you do?',
    choices: [
      { id: 'A', intent: 'ask a child', text: 'Ask a BOY with a red cap if he saw the feather.', nextSceneId: 'mystery-spell-3', word: 'BOY' },
      { id: 'B', intent: 'follow the smell', text: 'Follow the smell of warm LOAF to the bakery door.', nextSceneId: 'mystery-spell-3', word: 'LOAF' },
      { id: 'C', intent: 'wait for mist', text: 'Wait for the FOG to clear so you can see the clock.', nextSceneId: 'mystery-spell-3', word: 'FOG' },
      { id: 'D', intent: 'check a sign', text: 'Check the GOLD sign beside the big clock.', nextSceneId: 'mystery-spell-3', word: 'GOLD' },
    ],
  },
  {
    id: 'mystery-spell-2c',
    prompt: 'You follow the COLD breeze down a narrow lane. It curls around the corner and points toward the old clock tower. What do you do?',
    choices: [
      { id: 'A', intent: 'step to the door', text: 'Take a BIG step toward the tower door.', nextSceneId: 'mystery-spell-3', word: 'BIG' },
      { id: 'B', intent: 'turn a knob', text: 'Turn the DIAL on the little clock box by the gate.', nextSceneId: 'mystery-spell-3', word: 'DIAL' },
      { id: 'C', intent: 'watch a leaf', text: 'Watch a leaf FALL and land by the tower steps.', nextSceneId: 'mystery-spell-3', word: 'FALL' },
      { id: 'D', intent: 'touch the handle', text: 'Touch the ICY handle of the tower gate.', nextSceneId: 'mystery-spell-3', word: 'ICY' },
    ],
  },
  {
    id: 'mystery-spell-2d',
    prompt: 'You DIG in the school garden and your fingers hit something hard. It is a little metal tag shaped like a clock, with an arrow pointing down the road. What do you do?',
    choices: [
      { id: 'A', intent: 'brush off dirt', text: 'Brush the CLAY off the tag and read the arrow.', nextSceneId: 'mystery-spell-3', word: 'CLAY' },
      { id: 'B', intent: 'aim for the tower', text: 'Make it your GOAL to follow the arrow to the tower.', nextSceneId: 'mystery-spell-3', word: 'GOAL' },
      { id: 'C', intent: 'carry the tag', text: 'LOAD the tag in your pocket and walk down the road.', nextSceneId: 'mystery-spell-3', word: 'LOAD' },
      { id: 'D', intent: 'crease the tag', text: 'FOLD the tag in your hand and head for the tower.', nextSceneId: 'mystery-spell-3', word: 'FOLD' },
    ],
  },
];
