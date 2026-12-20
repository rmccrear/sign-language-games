import type { StoryScene } from './story';

export const spellingPart2: readonly StoryScene[] = [
  {
    id: 'spell-3',
    prompt: 'Everything points to Gull Island, where the Lark went down. At dawn you and the lighthouse keeper reach it by boat. Sharp rocks ring the shore. How do you get in?',
    choices: [
      {
        id: 'A',
        intent: 'take the opening',
        text: 'Sail through the one gap in the rocks.',
        nextSceneId: 'spell-4a',
        word: 'SAIL',
      },
      {
        id: 'B',
        intent: 'let the water fall',
        text: 'Wait for the tide to drop and show a way in.',
        nextSceneId: 'spell-4b',
        word: 'TIDE',
      },
      {
        id: 'C',
        intent: 'try the calm shore',
        text: 'Go round to the quiet east beach.',
        nextSceneId: 'spell-4c',
        word: 'EAST',
      },
      {
        id: 'D',
        intent: 'stop and walk in',
        text: 'Anchor the boat and wade ashore.',
        nextSceneId: 'spell-4d',
        word: 'BOAT',
      },
    ],
  },
  {
    id: 'spell-4a',
    prompt: 'You sail through the gap in the rocks. The current grabs the boat and swings it toward the rocks. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'turn the helm fast',
        text: 'Spin the wheel hard and turn the bow from the rocks.',
        nextSceneId: 'spell-5',
        word: 'WHEEL',
      },
      {
        id: 'B',
        intent: 'keep the line steady',
        text: 'Hold the course and trust the gap.',
        nextSceneId: 'spell-5',
        word: 'HOLD',
      },
      {
        id: 'C',
        intent: 'call out the way',
        text: 'Shout directions to the keeper from the bow.',
        nextSceneId: 'spell-5',
        word: 'SHOUT',
      },
      {
        id: 'D',
        intent: 'drop the canvas',
        text: 'Tug the sail down to slow the boat.',
        nextSceneId: 'spell-5',
        word: 'TUG',
      },
    ],
  },
  {
    id: 'spell-4b',
    prompt: 'You wait for the tide to drop. The water sinks and uncovers a cave mouth, with a lantern hook by the entrance. What next?',
    choices: [
      {
        id: 'A',
        intent: 'step into the shallows',
        text: 'Wade in while the water is low.',
        nextSceneId: 'spell-5',
        word: 'WADE',
      },
      {
        id: 'B',
        intent: 'set a lamp up',
        text: 'Hang a light on the hook and look inside.',
        nextSceneId: 'spell-5',
        word: 'LIGHT',
      },
      {
        id: 'C',
        intent: 'test the dark',
        text: 'Call out and listen to the echo.',
        nextSceneId: 'spell-5',
        word: 'ECHO',
      },
      {
        id: 'D',
        intent: 'trace the markers',
        text: 'Follow the trail, shell by shell, across the cave floor.',
        nextSceneId: 'spell-5',
        word: 'SHELL',
      },
    ],
  },
  {
    id: 'spell-4c',
    prompt: 'You go round to the quiet east beach, where a goat path climbs to a small stone hut. The roof is gone, but the doorstep has been swept. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'search the shelter',
        text: 'Look around inside the hut.',
        nextSceneId: 'spell-5',
        word: 'HUT',
      },
      {
        id: 'B',
        intent: 'check the sill',
        text: 'Search the window ledge for a clue.',
        nextSceneId: 'spell-5',
        word: 'CLUE',
      },
      {
        id: 'C',
        intent: 'climb on higher',
        text: 'Follow the goat path further up.',
        nextSceneId: 'spell-5',
        word: 'FOLLOW',
      },
      {
        id: 'D',
        intent: 'clean the carving',
        text: 'Brush the dust off a carved stone.',
        nextSceneId: 'spell-5',
        word: 'DUST',
      },
    ],
  },
  {
    id: 'spell-4d',
    prompt: 'You anchor the boat and wade ashore to find fresh footprints in the sand. Somebody lives here. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'keep out of sight',
        text: 'Hide behind the dunes and look.',
        nextSceneId: 'spell-5',
        word: 'HIDE',
      },
      {
        id: 'B',
        intent: 'look at the smoke',
        text: 'Watch the smoke rising over the hill.',
        nextSceneId: 'spell-5',
        word: 'WATCH',
      },
      {
        id: 'C',
        intent: 'keep to the shade',
        text: 'Stay in the shadow of the cliff.',
        nextSceneId: 'spell-5',
        word: 'SHADOW',
      },
      {
        id: 'D',
        intent: 'go and say hello',
        text: 'Walk up openly and start a chat.',
        nextSceneId: 'spell-5',
        word: 'CHAT',
      },
    ],
  },
];
