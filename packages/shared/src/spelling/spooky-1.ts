import type { StoryScene } from '../story';

export const spooky1: readonly StoryScene[] = [
  {
    id: 'spooky-spell-1',
    prompt:
      'Every night at nine, a light crosses the windows of the empty house on the hill. Tonight it stops, and blinks at you three times. The fog is cold on your face. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'climb the hill',
        text: 'Walk up through the fog toward the house on the hill.',
        nextSceneId: 'spooky-spell-2a',
        word: 'FOG',
      },
      {
        id: 'B',
        intent: 'bring a companion',
        text: 'Take your brave old dog with you.',
        nextSceneId: 'spooky-spell-2b',
        word: 'DOG',
      },
      {
        id: 'C',
        intent: 'shout to the house',
        text: 'Call up to the window and listen.',
        nextSceneId: 'spooky-spell-2c',
        word: 'CALL',
      },
      {
        id: 'D',
        intent: 'answer with light',
        text: 'Fill your lantern with oil and signal back.',
        nextSceneId: 'spooky-spell-2d',
        word: 'OIL',
      },
    ],
  },
  {
    id: 'spooky-spell-2a',
    prompt:
      'You climb the hill through the fog. A girl is walking beside you, grey as the fog, and she looks surprised that you can see her. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'hold her hand',
        text: 'Take her cold hand in yours and hold it.',
        nextSceneId: 'spooky-spell-3',
        word: 'COLD',
      },
      {
        id: 'B',
        intent: 'ask about haunting',
        text: 'Ask if she is supposed to say boo.',
        nextSceneId: 'spooky-spell-3',
        word: 'BOO',
      },
      {
        id: 'C',
        intent: 'offer a welcome',
        text: 'Tell her you are glad to meet her.',
        nextSceneId: 'spooky-spell-3',
        word: 'GLAD',
      },
      {
        id: 'D',
        intent: 'gather a flower',
        text: 'Pick her a white lily from the grass.',
        nextSceneId: 'spooky-spell-3',
        word: 'LILY',
      },
    ],
  },
  {
    id: 'spooky-spell-2b',
    prompt:
      'Your brave old dog pads beside you up the hill. He wags at somebody who is not there, then trots off the path. Which way do you go?',
    choices: [
      {
        id: 'A',
        intent: 'wait by the wall',
        text: 'Let the dog dig by the garden wall.',
        nextSceneId: 'spooky-spell-3',
        word: 'DIG',
      },
      {
        id: 'B',
        intent: 'return the toy',
        text: 'Throw back the ball that rolls out of the dark.',
        nextSceneId: 'spooky-spell-3',
        word: 'BALL',
      },
      {
        id: 'C',
        intent: 'track the other marks',
        text: 'Follow the odd second set of paw prints.',
        nextSceneId: 'spooky-spell-3',
        word: 'ODD',
      },
      {
        id: 'D',
        intent: 'ford the water',
        text: 'Cross the stream on a log.',
        nextSceneId: 'spooky-spell-3',
        word: 'LOG',
      },
    ],
  },
  {
    id: 'spooky-spell-2c',
    prompt:
      'You call up to the window, and something whispers back: your own name. The fog holds still around the house. What next?',
    choices: [
      {
        id: 'A',
        intent: 'ask what it is called',
        text: 'Be bold and ask for its name.',
        nextSceneId: 'spooky-spell-3',
        word: 'BOLD',
      },
      {
        id: 'B',
        intent: 'feed the flame',
        text: 'Warm your lantern with a glowing coal and go closer.',
        nextSceneId: 'spooky-spell-3',
        word: 'COAL',
      },
      {
        id: 'C',
        intent: 'send up folded paper',
        text: 'Fly a paper bird up to the window.',
        nextSceneId: 'spooky-spell-3',
        word: 'FLY',
      },
      {
        id: 'D',
        intent: 'mention the old tale',
        text: 'Ask if it is the girl from the local story.',
        nextSceneId: 'spooky-spell-3',
        word: 'LOCAL',
      },
    ],
  },
  {
    id: 'spooky-spell-2d',
    prompt:
      'You fill your lantern with oil and signal back. The light answers with long and short flashes. It spells: help. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'show you come in peace',
        text: 'Wave a white flag to say you are coming.',
        nextSceneId: 'spooky-spell-3',
        word: 'FLAG',
      },
      {
        id: 'B',
        intent: 'tell someone at home',
        text: 'Leave a note for Dad, then go.',
        nextSceneId: 'spooky-spell-3',
        word: 'DAD',
      },
      {
        id: 'C',
        intent: 'work out the message',
        text: 'Add up the flashes to find the next word.',
        nextSceneId: 'spooky-spell-3',
        word: 'ADD',
      },
      {
        id: 'D',
        intent: 'gather supplies',
        text: 'Pack a bag with rope and candles.',
        nextSceneId: 'spooky-spell-3',
        word: 'BAG',
      },
    ],
  },
];
