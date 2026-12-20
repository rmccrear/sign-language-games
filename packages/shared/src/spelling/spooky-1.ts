import type { StoryScene } from '../story';

export const spooky1: readonly StoryScene[] = [
  {
    id: 'spooky-spell-1',
    prompt: 'A small shy ghost taps on your window at night. It has lost its boo and can only squeak. It asks you to come to the old house on the hill. What do you do?',
    choices: [
      { id: 'A', intent: 'pack a blanket', text: 'Add a blanket to your bag and go along.', nextSceneId: 'spooky-spell-2a', word: 'ADD' },
      { id: 'B', intent: 'invite ghost in', text: 'Call the shy ghost inside for a moment.', nextSceneId: 'spooky-spell-2b', word: 'CALL' },
      { id: 'C', intent: 'make warm cocoa', text: 'Boil some cocoa for the little ghost.', nextSceneId: 'spooky-spell-2c', word: 'BOIL' },
      { id: 'D', intent: 'choose misty path', text: 'Take the foggy path up the hill.', nextSceneId: 'spooky-spell-2d', word: 'FOGGY' },
    ],
  },
  {
    id: 'spooky-spell-2a',
    prompt: 'You add a blanket to your bag and step outside. The shy ghost floats ahead, squeaking softly as the hill rises. What do you do?',
    choices: [
      { id: 'A', intent: 'follow a pup', text: 'Follow a friendly dog up the hill.', nextSceneId: 'spooky-spell-3', word: 'DOG' },
      { id: 'B', intent: 'wrap up the ghost', text: 'Open your bag and wrap the ghost in the blanket.', nextSceneId: 'spooky-spell-3', word: 'BAG' },
      { id: 'C', intent: 'choose chilly route', text: 'Take the cold path up the hill.', nextSceneId: 'spooky-spell-3', word: 'COLD' },
      { id: 'D', intent: 'sit and rest', text: 'Rest on the old log by the path.', nextSceneId: 'spooky-spell-3', word: 'LOG' },
    ],
  },
  {
    id: 'spooky-spell-2b',
    prompt: 'You call the shy ghost inside. It hides behind your chair with a tiny squeak, and wants a short rest before the walk up the hill. What do you do?',
    choices: [
      { id: 'A', intent: 'share warm drink', text: 'Share a mug of cocoa with the ghost.', nextSceneId: 'spooky-spell-3', word: 'COCOA' },
      { id: 'B', intent: 'offer a snack', text: 'Offer the ghost a bowl of food.', nextSceneId: 'spooky-spell-3', word: 'FOOD' },
      { id: 'C', intent: 'fix squeaky hinge', text: 'Oil the squeaky door so the ghost can rest.', nextSceneId: 'spooky-spell-3', word: 'OIL' },
      { id: 'D', intent: 'make a nest', text: 'Dig a cozy spot in the soft blanket.', nextSceneId: 'spooky-spell-3', word: 'DIG' },
    ],
  },
  {
    id: 'spooky-spell-2c',
    prompt: 'You boil cocoa for the ghost, then step out with two warm cups. The little ghost floats beside you as the hill rises. What do you do?',
    choices: [
      { id: 'A', intent: 'top up cup', text: 'Fill the cup with warm cocoa for the ghost.', nextSceneId: 'spooky-spell-3', word: 'FILL' },
      { id: 'B', intent: 'hand over toy', text: 'Give the shy ghost a small doll.', nextSceneId: 'spooky-spell-3', word: 'DOLL' },
      { id: 'C', intent: 'choose frozen route', text: 'Take the icy path up the hill.', nextSceneId: 'spooky-spell-3', word: 'ICY' },
      { id: 'D', intent: 'spot a coin', text: 'Pick up a gold coin from the path.', nextSceneId: 'spooky-spell-3', word: 'GOLD' },
    ],
  },
  {
    id: 'spooky-spell-2d',
    prompt: 'You take the foggy path with the ghost. The fog curls around your feet and the hill feels very big. What do you do?',
    choices: [
      { id: 'A', intent: 'walk into mist', text: 'Step into the fog with the ghost.', nextSceneId: 'spooky-spell-3', word: 'FOG' },
      { id: 'B', intent: 'offer a flower', text: 'Give the ghost a lily from the path.', nextSceneId: 'spooky-spell-3', word: 'LILY' },
      { id: 'C', intent: 'show bravery', text: 'Be bold and lead the way up the hill.', nextSceneId: 'spooky-spell-3', word: 'BOLD' },
      { id: 'D', intent: 'reach the hilltop', text: 'Make the hilltop your goal and keep climbing.', nextSceneId: 'spooky-spell-3', word: 'GOAL' },
    ],
  },
];
