import type { StoryScene } from './story';

export const spellingPart4: readonly StoryScene[] = [
  {
    id: 'spell-7',
    prompt: 'In the cave, a clever fox sits on a little chest with the key on top, and your dog waits beside you with the box. The fox smiles and says it likes kind, clever visitors. How will you please the fox?',
    choices: [
      { id: 'A', intent: 'greet the animal', text: 'Wave hello to the fox.', nextSceneId: 'spell-8a', word: 'FOX' },
      { id: 'B', intent: 'stay still and listen', text: 'Keep very quiet and listen to the fox.', nextSceneId: 'spell-8b', word: 'QUIET' },
      { id: 'C', intent: 'drum on lid', text: 'Drum a soft beat on the box.', nextSceneId: 'spell-8c', word: 'BOX' },
      { id: 'D', intent: 'make berry treat', text: 'Mix a sweet berry treat for the fox.', nextSceneId: 'spell-8d', word: 'MIX' },
    ],
  },
  {
    id: 'spell-8a',
    prompt: 'The fox liked your friendly wave and hands over the key. The box opens to show a tiny toy robot with a puzzle on its back. What do you do?',
    choices: [
      { id: 'A', intent: 'make robot laugh', text: 'Tell the little robot a silly joke.', nextSceneId: 'spell-end', word: 'JOKE' },
      { id: 'B', intent: 'fly robot around', text: 'Zoom the toy robot around the cave.', nextSceneId: 'spell-end', word: 'ZOOM' },
      { id: 'C', intent: 'solve the back riddle', text: 'Help the robot finish its puzzle.', nextSceneId: 'spell-end', word: 'PUZZLE' },
      { id: 'D', intent: 'make a bee sound', text: 'Buzz along with the happy robot.', nextSceneId: 'spell-end', word: 'BUZZ' },
    ],
  },
  {
    id: 'spell-8b',
    prompt: 'The fox liked how quiet you were and gives you the key. Inside is a little music box with a tiny zebra that spins to a jolly tune, and a fuzzy feather pops out. What do you do?',
    choices: [
      { id: 'A', intent: 'hum a happy tune', text: 'Hum along to the jolly tune.', nextSceneId: 'spell-end', word: 'JOLLY' },
      { id: 'B', intent: 'take a cozy nap', text: 'Doze off to the soft music.', nextSceneId: 'spell-end', word: 'DOZE' },
      { id: 'C', intent: 'watch the toy spin', text: 'Watch the little zebra spin around.', nextSceneId: 'spell-end', word: 'ZEBRA' },
      { id: 'D', intent: 'react to the feather', text: 'Sneeze when the fuzzy feather tickles you.', nextSceneId: 'spell-end', word: 'SNEEZE' },
    ],
  },
  {
    id: 'spell-8c',
    prompt: 'The fox liked your drumming and gives you the key. Inside is a tiny toy band with a jazz tune, a banjo, and a zoo quiz. What do you do?',
    choices: [
      { id: 'A', intent: 'dance to music', text: 'Dance to the happy jazz tune.', nextSceneId: 'spell-end', word: 'JAZZ' },
      { id: 'B', intent: 'play the string toy', text: 'Strum the little banjo.', nextSceneId: 'spell-end', word: 'BANJO' },
      { id: 'C', intent: 'answer fun questions', text: 'Try the funny zoo quiz.', nextSceneId: 'spell-end', word: 'QUIZ' },
      { id: 'D', intent: 'march like animals', text: 'March like the zoo animals.', nextSceneId: 'spell-end', word: 'ZOO' },
    ],
  },
  {
    id: 'spell-8d',
    prompt: 'The fox loved your berry treat and gives you the key. Inside is a tiny picnic with jam, pizza, and frozen berry treats. What do you do?',
    choices: [
      { id: 'A', intent: 'spread sweet topping', text: 'Spread jam on a warm bun.', nextSceneId: 'spell-end', word: 'JAM' },
      { id: 'B', intent: 'share a warm slice', text: 'Share a slice of pizza with the dog.', nextSceneId: 'spell-end', word: 'PIZZA' },
      { id: 'C', intent: 'taste a cold snack', text: 'Eat a frozen berry treat.', nextSceneId: 'spell-end', word: 'FROZEN' },
      { id: 'D', intent: 'dance in silly ways', text: 'Do a zigzag dance with the dog.', nextSceneId: 'spell-end', word: 'ZIGZAG' },
    ],
  },
];