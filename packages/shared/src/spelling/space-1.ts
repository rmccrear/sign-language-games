import type { StoryScene } from '../story';

export const space1: readonly StoryScene[] = [
  {
    id: 'space-spell-1',
    prompt:
      'A little robot rolls out of a smoking pod in your garden. It beeps that it must get home to its star, then points at the tall rocket base. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'pack a snack',
        text: "ADD a snack to the robot's bag for the long trip.",
        nextSceneId: 'space-spell-2a',
        word: 'ADD',
      },
      {
        id: 'B',
        intent: 'play catch',
        text: 'Roll a BALL to the robot so it can play catch.',
        nextSceneId: 'space-spell-2b',
        word: 'BALL',
      },
      {
        id: 'C',
        intent: 'wipe its head',
        text: 'COOL the robot down with a wet cloth.',
        nextSceneId: 'space-spell-2c',
        word: 'COOL',
      },
      {
        id: 'D',
        intent: 'spin the knob',
        text: "Turn the DIAL on the robot's back to cheer it up.",
        nextSceneId: 'space-spell-2d',
        word: 'DIAL',
      },
    ],
  },
  {
    id: 'space-spell-2a',
    prompt:
      "You tuck a snack into the robot's little pack, and it beeps with joy. Then a wide mud puddle blocks the path to the rocket base. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'mark the path',
        text: 'Plant a FLAG in the mud to mark the safe way across.',
        nextSceneId: 'space-spell-3',
        word: 'FLAG',
      },
      {
        id: 'B',
        intent: 'build a bridge',
        text: 'Lay a big LOG across the mud for the robot to roll on.',
        nextSceneId: 'space-spell-3',
        word: 'LOG',
      },
      {
        id: 'C',
        intent: 'trail the pup',
        text: 'Follow a friendly DOG that knows a dry way round.',
        nextSceneId: 'space-spell-3',
        word: 'DOG',
      },
      {
        id: 'D',
        intent: 'carry the robot',
        text: 'Put the robot in your BAG and carry it across.',
        nextSceneId: 'space-spell-3',
        word: 'BAG',
      },
    ],
  },
  {
    id: 'space-spell-2b',
    prompt:
      'You roll the BALL and the robot kicks it back with a happy beep. Then the ball bounces off down the lane, rolling fast toward the rocket base. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'jump the fence',
        text: 'Take a BIG jump over the fence to catch the ball.',
        nextSceneId: 'space-spell-3',
        word: 'BIG',
      },
      {
        id: 'B',
        intent: 'slip under fence',
        text: 'DIG a gap under the fence and slip through.',
        nextSceneId: 'space-spell-3',
        word: 'DIG',
      },
      {
        id: 'C',
        intent: 'catch with coat',
        text: 'FOLD your coat into a net and catch the ball.',
        nextSceneId: 'space-spell-3',
        word: 'FOLD',
      },
      {
        id: 'D',
        intent: 'ask for help',
        text: 'Ask the LADY in the garden to stop the ball.',
        nextSceneId: 'space-spell-3',
        word: 'LADY',
      },
    ],
  },
  {
    id: 'space-spell-2c',
    prompt:
      'You COOL the robot with a wet cloth and it lets out a big puff of steam. The steam curls up and hides the whole path in thick white fog. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'blow it away',
        text: 'Blow the FOG away so you can see the path.',
        nextSceneId: 'space-spell-3',
        word: 'FOG',
      },
      {
        id: 'B',
        intent: 'follow the sparks',
        text: "Follow the GOLD sparks the robot's wheels make toward the base.",
        nextSceneId: 'space-spell-3',
        word: 'GOLD',
      },
      {
        id: 'C',
        intent: 'pick a flower',
        text: 'Pick a LILY from the pond and tuck it in your cap.',
        nextSceneId: 'space-spell-3',
        word: 'LILY',
      },
      {
        id: 'D',
        intent: 'put on a coat',
        text: 'Pull on your BAGGY coat and step into the fog.',
        nextSceneId: 'space-spell-3',
        word: 'BAGGY',
      },
    ],
  },
  {
    id: 'space-spell-2d',
    prompt:
      "You turn the DIAL on the robot's back and it beeps a happy tune. Then it points at the tall rocket base and rolls off down the path. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'top up its tank',
        text: "FILL the robot's water tank before you set off.",
        nextSceneId: 'space-spell-3',
        word: 'FILL',
      },
      {
        id: 'B',
        intent: 'make a funny face',
        text: 'Pull a GOOFY face to make the robot giggle.',
        nextSceneId: 'space-spell-3',
        word: 'GOOFY',
      },
      {
        id: 'C',
        intent: 'hop the puddle',
        text: 'Hop over the ICY puddle on the path.',
        nextSceneId: 'space-spell-3',
        word: 'ICY',
      },
      {
        id: 'D',
        intent: 'ask the way',
        text: 'Ask the BOY with the kite which way to go.',
        nextSceneId: 'space-spell-3',
        word: 'BOY',
      },
    ],
  },
];
