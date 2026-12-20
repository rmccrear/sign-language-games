import type { StoryScene } from '../story';

export const space2: readonly StoryScene[] = [
  {
    id: 'space-spell-3',
    prompt: 'You and the little robot reach the tall silver rocket. The hatch is shut tight, and something hums inside. What do you do?',
    choices: [
      { id: 'A', intent: 'pretend to row', text: 'Pretend to row a boat up to the hatch.', nextSceneId: 'space-spell-4a', word: 'BOAT' },
      { id: 'B', intent: 'tap on keypad', text: 'Tap the code on the little keypad.', nextSceneId: 'space-spell-4b', word: 'CODE' },
      { id: 'C', intent: 'offer a present', text: 'Offer the robot a gift of a shiny bolt.', nextSceneId: 'space-spell-4c', word: 'GIFT' },
      { id: 'D', intent: 'make funny face', text: 'Make a silly face at the hatch.', nextSceneId: 'space-spell-4d', word: 'SILLY' },
    ],
  },
  {
    id: 'space-spell-4a',
    prompt: 'You pretend to row a boat up to the hatch. The hatch clicks and swings open a little, and warm light shines out. What do you do?',
    choices: [
      { id: 'A', intent: 'greet the hatch', text: 'Say hello into the open hatch.', nextSceneId: 'space-spell-5', word: 'HELLO' },
      { id: 'B', intent: 'send a hope', text: 'Make a wish on the warm light.', nextSceneId: 'space-spell-5', word: 'WISH' },
      { id: 'C', intent: 'tap the light', text: 'Touch the warm light with one finger.', nextSceneId: 'space-spell-5', word: 'TOUCH' },
      { id: 'D', intent: 'search for hint', text: 'Look for a clue in the warm light.', nextSceneId: 'space-spell-5', word: 'CLUE' },
    ],
  },
  {
    id: 'space-spell-4b',
    prompt: 'You tap the code on the little keypad. The hatch hums and a tiny drawer pops out with a shiny button and tiny lights. What do you do?',
    choices: [
      { id: 'A', intent: 'press the button', text: 'Hold the shiny button down.', nextSceneId: 'space-spell-5', word: 'HOLD' },
      { id: 'B', intent: 'pull the drawer', text: 'Tug the little drawer open.', nextSceneId: 'space-spell-5', word: 'TUG' },
      { id: 'C', intent: 'look at lights', text: 'Watch the tiny lights blink.', nextSceneId: 'space-spell-5', word: 'WATCH' },
      { id: 'D', intent: 'call out loud', text: 'Shout a happy hello into the drawer.', nextSceneId: 'space-spell-5', word: 'SHOUT' },
    ],
  },
  {
    id: 'space-spell-4c',
    prompt: 'You offer the robot a gift of a shiny bolt. It beeps with joy and hugs the bolt, then points at a small side door on the rocket. What do you do?',
    choices: [
      { id: 'A', intent: 'give a squeeze', text: 'Hug the robot before you go in.', nextSceneId: 'space-spell-5', word: 'HUG' },
      { id: 'B', intent: 'go after robot', text: 'Follow the robot through the side door.', nextSceneId: 'space-spell-5', word: 'FOLLOW' },
      { id: 'C', intent: 'shake the handle', text: 'Wiggle the side door handle.', nextSceneId: 'space-spell-5', word: 'WIGGLE' },
      { id: 'D', intent: 'close your eyes', text: 'Shut your eyes and count to three.', nextSceneId: 'space-spell-5', word: 'SHUT' },
    ],
  },
  {
    id: 'space-spell-4d',
    prompt: 'You make a silly face at the hatch. A little camera blinks back, and the door slides open to show a green hand waving. What do you do?',
    choices: [
      { id: 'A', intent: 'pause and watch', text: 'Wait for the green hand to wave again.', nextSceneId: 'space-spell-5', word: 'WAIT' },
      { id: 'B', intent: 'bend and greet', text: 'Bow to the green hand.', nextSceneId: 'space-spell-5', word: 'BOW' },
      { id: 'C', intent: 'talk with hand', text: 'Chat with the green hand.', nextSceneId: 'space-spell-5', word: 'CHAT' },
      { id: 'D', intent: 'run inside fast', text: 'Dash in through the open door.', nextSceneId: 'space-spell-5', word: 'DASH' },
    ],
  },
];
