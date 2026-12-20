import type { StoryScene } from '../story';

export const mystery3: readonly StoryScene[] = [
  {
    id: 'mystery-spell-5',
    prompt: 'The clock mender wipes his hands and points down the hill. He saw a big black bird fly off with something shiny, toward the night train at the station. What do you do?',
    choices: [
      { id: 'A', intent: 'bike to station', text: 'Ride your bike down the hill to the station.', nextSceneId: 'mystery-spell-6a', word: 'RIDE' },
      { id: 'B', intent: 'greet the guard', text: 'Wave to the station guard and ask about the night train.', nextSceneId: 'mystery-spell-6b', word: 'WAVE' },
      { id: 'C', intent: 'rush down path', text: 'Hurry along the path and listen for the train whistle.', nextSceneId: 'mystery-spell-6c', word: 'HURRY' },
      { id: 'D', intent: 'search for clues', text: 'Find the station clock and look for black feathers.', nextSceneId: 'mystery-spell-6d', word: 'FIND' },
    ],
  },
  {
    id: 'mystery-spell-6a',
    prompt: 'Your bike rolls to a stop by the station fence, and the night train puffs warm steam. A black feather floats down onto the platform. What do you do?',
    choices: [
      { id: 'A', intent: 'leave bike behind', text: 'Park your bike and follow the feather.', nextSceneId: 'mystery-spell-7', word: 'PARK' },
      { id: 'B', intent: 'board the train', text: 'Climb onto the night train and search for a shiny trail.', nextSceneId: 'mystery-spell-7', word: 'CLIMB' },
      { id: 'C', intent: 'search under bench', text: 'Look under the platform bench for clues.', nextSceneId: 'mystery-spell-7', word: 'LOOK' },
      { id: 'D', intent: 'mark ticket quickly', text: 'Stamp your ticket at the machine and hop aboard.', nextSceneId: 'mystery-spell-7', word: 'STAMP' },
    ],
  },
  {
    id: 'mystery-spell-6b',
    prompt: 'You wave to the guard, and he grins and points down the platform. The night train is humming, and a black feather is stuck in the door. What do you do?',
    choices: [
      { id: 'A', intent: 'take the feather', text: 'Pull the feather from the door and step inside.', nextSceneId: 'mystery-spell-7', word: 'PULL' },
      { id: 'B', intent: 'tap on window', text: "Knock on the guard's window and ask about the bird.", nextSceneId: 'mystery-spell-7', word: 'KNOCK' },
      { id: 'C', intent: 'board with a grin', text: 'Step onto the train and smile at the guard.', nextSceneId: 'mystery-spell-7', word: 'SMILE' },
      { id: 'D', intent: 'walk to back', text: 'March down the platform to the last carriage.', nextSceneId: 'mystery-spell-7', word: 'MARCH' },
    ],
  },
  {
    id: 'mystery-spell-6c',
    prompt: 'You hurry along the path and reach the station just as the night train glides in. A big black feather drifts past the open door. What do you do?',
    choices: [
      { id: 'A', intent: 'stow the feather', text: 'Pocket the feather and climb aboard.', nextSceneId: 'mystery-spell-7', word: 'POCKET' },
      { id: 'B', intent: 'move very quietly', text: 'Creep along the platform and look in the windows.', nextSceneId: 'mystery-spell-7', word: 'CREEP' },
      { id: 'C', intent: 'head straight back', text: 'Walk straight to the last carriage.', nextSceneId: 'mystery-spell-7', word: 'WALK' },
      { id: 'D', intent: 'assist the guard', text: 'Help the guard with a heavy bag, then hop on.', nextSceneId: 'mystery-spell-7', word: 'HELP' },
    ],
  },
  {
    id: 'mystery-spell-6d',
    prompt: 'You find the station clock and spot a black feather tucked under its rim. The night train toots and starts to roll. What do you do?',
    choices: [
      { id: 'A', intent: 'open gate fast', text: 'Push through the gate and call to the driver.', nextSceneId: 'mystery-spell-7', word: 'PUSH' },
      { id: 'B', intent: 'hop onto train', text: 'Leap onto the train steps and grab the rail.', nextSceneId: 'mystery-spell-7', word: 'LEAP' },
      { id: 'C', intent: 'hold the feather', text: 'Keep the feather and hop aboard.', nextSceneId: 'mystery-spell-7', word: 'KEEP' },
      { id: 'D', intent: 'wish and dash', text: 'Make a wish and dash for the last carriage.', nextSceneId: 'mystery-spell-7', word: 'MAKE' },
    ],
  },
];
