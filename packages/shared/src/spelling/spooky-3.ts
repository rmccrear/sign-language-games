import type { StoryScene } from '../story';

export const spooky3: readonly StoryScene[] = [
  {
    id: 'spooky-spell-5',
    prompt: 'In the kitchen you meet the cook, a jolly skeleton with a tiny bell on her apron. She says the lost boo is in a jar deep in the foggy woods, and hands you a lantern. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'thank the cook',
        text: 'Wave a big thank you to the cook and lift the lantern.',
        nextSceneId: 'spooky-spell-6a',
        word: 'WAVE',
      },
      {
        id: 'B',
        intent: 'jingle the bell',
        text: "Ring the little bell on the cook's apron to say thanks.",
        nextSceneId: 'spooky-spell-6b',
        word: 'RING',
      },
      {
        id: 'C',
        intent: 'ask the way',
        text: 'Nod and ask the cook which way the foggy woods are.',
        nextSceneId: 'spooky-spell-6c',
        word: 'NOD',
      },
      {
        id: 'D',
        intent: 'follow the trail',
        text: 'Follow the twisty vine trail out into the fog.',
        nextSceneId: 'spooky-spell-6d',
        word: 'VINE',
      },
    ],
  },
  {
    id: 'spooky-spell-6a',
    prompt:
      'You wave goodbye to the cook and step out with the lantern. The fog curls round your feet like soft, cool socks. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'take the trail',
        text: 'Follow the muddy path that winds between the trees.',
        nextSceneId: 'spooky-spell-7',
        word: 'PATH',
      },
      {
        id: 'B',
        intent: 'go nice and slow',
        text: 'Walk slowly and listen for squeaky little sounds.',
        nextSceneId: 'spooky-spell-7',
        word: 'WALK',
      },
      {
        id: 'C',
        intent: 'search the fog',
        text: 'Look closely at the fog to see who is hiding.',
        nextSceneId: 'spooky-spell-7',
        word: 'LOOK',
      },
      {
        id: 'D',
        intent: 'make a tune',
        text: 'Hum a little tune to make the fog feel friendly.',
        nextSceneId: 'spooky-spell-7',
        word: 'HUM',
      },
    ],
  },
  {
    id: 'spooky-spell-6b',
    prompt:
      "The bell on the cook's apron jingles as you go. Something out in the fog jingles back at you. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'check the bushes',
        text: 'Peek behind a bush to see who is jingling.',
        nextSceneId: 'spooky-spell-7',
        word: 'PEEK',
      },
      {
        id: 'B',
        intent: 'hop down the trail',
        text: 'Skip along the trail toward the jingling sound.',
        nextSceneId: 'spooky-spell-7',
        word: 'SKIP',
      },
      {
        id: 'C',
        intent: 'tap on a log',
        text: 'Knock on a hollow log and wait for an answer.',
        nextSceneId: 'spooky-spell-7',
        word: 'KNOCK',
      },
      {
        id: 'D',
        intent: 'head for the gap',
        text: 'Follow the moon through a gap in the fog.',
        nextSceneId: 'spooky-spell-7',
        word: 'MOON',
      },
    ],
  },
  {
    id: 'spooky-spell-6c',
    prompt:
      'You nod at the cook and ask which way to go. She points her wooden spoon straight into the fog. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'take a rest',
        text: 'Camp beside a mossy stump and catch your breath.',
        nextSceneId: 'spooky-spell-7',
        word: 'CAMP',
      },
      {
        id: 'B',
        intent: 'make a beat',
        text: 'Drum a beat on a fallen log with both hands.',
        nextSceneId: 'spooky-spell-7',
        word: 'DRUM',
      },
      {
        id: 'C',
        intent: 'raise the light',
        text: 'Hold the lamp up high to see the trail.',
        nextSceneId: 'spooky-spell-7',
        word: 'LAMP',
      },
      {
        id: 'D',
        intent: 'stand still and call',
        text: 'Plant your feet and call out a friendly hello.',
        nextSceneId: 'spooky-spell-7',
        word: 'PLANT',
      },
    ],
  },
  {
    id: 'spooky-spell-6d',
    prompt:
      'The vine trail twists deeper into the fog. The vines wiggle and wave hello as you pass. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'make it giggle',
        text: 'Tickle a vine tip and see if it giggles.',
        nextSceneId: 'spooky-spell-7',
        word: 'TICKLE',
      },
      {
        id: 'B',
        intent: 'save a pebble',
        text: 'Tuck a smooth pebble into your pocket for luck.',
        nextSceneId: 'spooky-spell-7',
        word: 'POCKET',
      },
      {
        id: 'C',
        intent: 'be polite',
        text: 'Say a kind hello to the fog and the trees.',
        nextSceneId: 'spooky-spell-7',
        word: 'KIND',
      },
      {
        id: 'D',
        intent: 'jump in a puddle',
        text: 'Splash through a puddle and watch the ripples.',
        nextSceneId: 'spooky-spell-7',
        word: 'SPLASH',
      },
    ],
  },
];
