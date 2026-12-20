import type { StoryScene } from '../story';

export const space3: readonly StoryScene[] = [
  {
    id: 'space-spell-5',
    prompt: "The captain is a friendly green alien with six wiggly arms. She says the robot's star map was lost on a planet with rings, and offers you a tiny shuttle. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'say a cheerful goodbye',
        text: 'Wave to the green captain and hop into the shuttle.',
        nextSceneId: 'space-spell-6a',
        word: 'WAVE',
      },
      {
        id: 'B',
        intent: 'follow the glowing circle',
        text: 'Follow the ring of blinking lights to the shuttle door.',
        nextSceneId: 'space-spell-6b',
        word: 'RING',
      },
      {
        id: 'C',
        intent: 'leap into the seat',
        text: 'Dive through the little hatch and land on the seat.',
        nextSceneId: 'space-spell-6c',
        word: 'DIVE',
      },
      {
        id: 'D',
        intent: 'walk across the field',
        text: 'Walk north across the field to the tiny shuttle.',
        nextSceneId: 'space-spell-6d',
        word: 'NORTH',
      },
    ],
  },
  {
    id: 'space-spell-6a',
    prompt: 'You wave to the captain and climb into the shuttle. The seat is warm and the buttons hum a little tune. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'check the star chart',
        text: 'Tap the star map on the glowing screen.',
        nextSceneId: 'space-spell-7',
        word: 'MAP',
      },
      {
        id: 'B',
        intent: 'press the big button',
        text: 'Push the big purple button in the middle.',
        nextSceneId: 'space-spell-7',
        word: 'PUSH',
      },
      {
        id: 'C',
        intent: 'gaze out the window',
        text: 'Look out of the round window at the stars.',
        nextSceneId: 'space-spell-7',
        word: 'LOOK',
      },
      {
        id: 'D',
        intent: 'grin at the robot',
        text: 'Smile at the robot and pat its metal head.',
        nextSceneId: 'space-spell-7',
        word: 'SMILE',
      },
    ],
  },
  {
    id: 'space-spell-6b',
    prompt: 'You follow the ring of blinking lights to the shuttle door. Inside, a tiny green seat waits just for you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'get into the seat',
        text: 'Climb into the green seat and buckle up.',
        nextSceneId: 'space-spell-7',
        word: 'CLIMB',
      },
      {
        id: 'B',
        intent: 'sneak a quick look',
        text: 'Peek through the window at the ringed planet.',
        nextSceneId: 'space-spell-7',
        word: 'PEEK',
      },
      {
        id: 'C',
        intent: 'make a soft tune',
        text: 'Hum a happy tune while the engine starts.',
        nextSceneId: 'space-spell-7',
        word: 'HUM',
      },
      {
        id: 'D',
        intent: 'press the foot pedal',
        text: 'Step on the shiny pedal to wake the engine.',
        nextSceneId: 'space-spell-7',
        word: 'STEP',
      },
    ],
  },
  {
    id: 'space-spell-6c',
    prompt: 'You dive through the hatch and land on a squishy seat. A little screen blinks on in front of you. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'tap on the screen',
        text: 'Knock on the little screen to see what it does.',
        nextSceneId: 'space-spell-7',
        word: 'KNOCK',
      },
      {
        id: 'B',
        intent: 'work the small handle',
        text: 'Pump the small handle to start the engine.',
        nextSceneId: 'space-spell-7',
        word: 'PUMP',
      },
      {
        id: 'C',
        intent: 'aim at the sky',
        text: 'Steer toward the big moon on the screen.',
        nextSceneId: 'space-spell-7',
        word: 'MOON',
      },
      {
        id: 'D',
        intent: 'thump the squishy floor',
        text: 'Stamp your foot on the squishy floor.',
        nextSceneId: 'space-spell-7',
        word: 'STAMP',
      },
    ],
  },
  {
    id: 'space-spell-6d',
    prompt: 'You walk north across the field and reach the tiny shuttle. Its door swings open with a friendly squeak. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'stride up the ramp',
        text: 'March up the little ramp like a brave explorer.',
        nextSceneId: 'space-spell-7',
        word: 'MARCH',
      },
      {
        id: 'B',
        intent: 'make the robot giggle',
        text: 'Tickle the robot under its round chin.',
        nextSceneId: 'space-spell-7',
        word: 'TICKLE',
      },
      {
        id: 'C',
        intent: 'lift the box lid',
        text: 'Open the shiny box on the seat.',
        nextSceneId: 'space-spell-7',
        word: 'OPEN',
      },
      {
        id: 'D',
        intent: 'take the shiny key',
        text: 'Pick up the little key beside the door.',
        nextSceneId: 'space-spell-7',
        word: 'PICK',
      },
    ],
  },
];
