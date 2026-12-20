import type { StoryScene } from '../story';

export const fantasy1: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-1',
    prompt: 'A small dragon lands at your feet and sneezes, but no fire comes out! It says its fire is lost and asks you to walk with it to the castle for help. What do you do?',
    choices: [
      { id: 'A', intent: 'share your scarf', text: "Add your warm scarf to the dragon's neck.", nextSceneId: 'fantasy-spell-2a', word: 'ADD' },
      { id: 'B', intent: 'calm the dragon', text: 'Tell the dragon a lost fire is not bad at all.', nextSceneId: 'fantasy-spell-2b', word: 'BAD' },
      { id: 'C', intent: 'find a ride', text: 'Wave down a cab to ride to the castle.', nextSceneId: 'fantasy-spell-2c', word: 'CAB' },
      { id: 'D', intent: 'bring a parent', text: 'Run and ask your dad to come along.', nextSceneId: 'fantasy-spell-2d', word: 'DAD' },
    ],
  },
  {
    id: 'fantasy-spell-2a',
    prompt: "You add your scarf to the dragon's neck. It feels warmer and gives a tiny happy puff. What do you do next?",
    choices: [
      { id: 'A', intent: 'pack a snack', text: 'Put a snack in your bag for the dragon.', nextSceneId: 'fantasy-spell-3', word: 'BAG' },
      { id: 'B', intent: 'climb over', text: 'Climb over a log on the path.', nextSceneId: 'fantasy-spell-3', word: 'LOG' },
      { id: 'C', intent: 'enter the mist', text: 'Walk into the fog and call out.', nextSceneId: 'fantasy-spell-3', word: 'FOG' },
      { id: 'D', intent: 'share warm fuel', text: 'Give the dragon a warm coal to hold.', nextSceneId: 'fantasy-spell-3', word: 'COAL' },
    ],
  },
  {
    id: 'fantasy-spell-2b',
    prompt: 'You tell the dragon a lost fire is not bad at all. It puffs up and smiles. What do you do next?',
    choices: [
      { id: 'A', intent: 'start a game', text: 'Roll a ball to cheer the dragon.', nextSceneId: 'fantasy-spell-3', word: 'BALL' },
      { id: 'B', intent: 'trail a pet', text: 'Follow a friendly dog down the path.', nextSceneId: 'fantasy-spell-3', word: 'DOG' },
      { id: 'C', intent: 'watch a bird', text: 'Watch a bright bird fly past.', nextSceneId: 'fantasy-spell-3', word: 'FLY' },
      { id: 'D', intent: 'mold a figure', text: 'Make a little clay dragon by the path.', nextSceneId: 'fantasy-spell-3', word: 'CLAY' },
    ],
  },
  {
    id: 'fantasy-spell-2c',
    prompt: 'You wave down a cab and climb in with the dragon. The cab rolls toward the castle. What do you do next?',
    choices: [
      { id: 'A', intent: 'greet a child', text: 'Wave to a boy who sells apples.', nextSceneId: 'fantasy-spell-3', word: 'BOY' },
      { id: 'B', intent: 'read the map', text: 'Fold the map and show the driver the way.', nextSceneId: 'fantasy-spell-3', word: 'FOLD' },
      { id: 'C', intent: 'wind up rope', text: 'Coil the rope by the cab door.', nextSceneId: 'fantasy-spell-3', word: 'COIL' },
      { id: 'D', intent: 'ask a local', text: 'Ask a lady on the road for castle news.', nextSceneId: 'fantasy-spell-3', word: 'LADY' },
    ],
  },
  {
    id: 'fantasy-spell-2d',
    prompt: 'Your dad joins you and the dragon on the path. He knows a shortcut to the castle. What do you do next?',
    choices: [
      { id: 'A', intent: 'share a snack', text: 'Share a loaf of bread with everyone.', nextSceneId: 'fantasy-spell-3', word: 'LOAF' },
      { id: 'B', intent: 'make a ditch', text: 'Dig a little ditch to fix the path.', nextSceneId: 'fantasy-spell-3', word: 'DIG' },
      { id: 'C', intent: 'lead the way', text: 'Be bold and take the shortcut first.', nextSceneId: 'fantasy-spell-3', word: 'BOLD' },
      { id: 'D', intent: 'test the ice', text: 'Test the icy puddle with your toe.', nextSceneId: 'fantasy-spell-3', word: 'ICY' },
    ],
  },
];
