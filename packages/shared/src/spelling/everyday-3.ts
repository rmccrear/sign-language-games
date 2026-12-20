import type { StoryScene } from '../story';

export const everyday3: readonly StoryScene[] = [
  {
    id: 'everyday-spell-5'.replace('spell-5', 'spell-5'),
    prompt: 'The kind ticket seller smiles and says your neighbor took the train to the beach for the summer fair. The next train leaves in a few minutes. What do you do?',
    choices: [
      { id: 'A', intent: 'smile and say thanks', text: 'Grin at the seller and say a big thank you.', nextSceneId: 'everyday-spell-6a', word: 'GRIN' },
      { id: 'B', intent: 'race for the train', text: 'Run down the platform to the waiting train.', nextSceneId: 'everyday-spell-6b', word: 'RUN' },
      { id: 'C', intent: 'write a quick note', text: 'Leave a quick note for your neighbor at the window.', nextSceneId: 'everyday-spell-6c', word: 'LEAVE' },
      { id: 'D', intent: 'greet from far away', text: 'Wave to the seller and hop onto the train.', nextSceneId: 'everyday-spell-6d', word: 'WAVE' },
    ],
  },
  {
    id: 'everyday-spell-6a',
    prompt: 'You grin at the seller, and she grins back. She slides a folded map of the beach across the counter. What do you do?',
    choices: [
      { id: 'A', intent: 'show fair on map', text: 'Point to the beach fair on the big map.', nextSceneId: 'everyday-spell-7', word: 'POINT' },
      { id: 'B', intent: 'scramble up the steps', text: 'Climb the train steps and grab a seat.', nextSceneId: 'everyday-spell-7', word: 'CLIMB' },
      { id: 'C', intent: 'hop along the platform', text: 'Skip down the platform to the front of the train.', nextSceneId: 'everyday-spell-7', word: 'SKIP' },
      { id: 'D', intent: 'hold the parcel tight', text: 'Keep a good grip on the big parcel.', nextSceneId: 'everyday-spell-7', word: 'KEEP' },
    ],
  },
  {
    id: 'everyday-spell-6b',
    prompt: 'You run for the train and jump on just as the doors slide shut. The carriage is packed with people and big baskets. What do you do?',
    choices: [
      { id: 'A', intent: 'count boats from window', text: 'Look out of the window and count the boats.', nextSceneId: 'everyday-spell-7', word: 'LOOK' },
      { id: 'B', intent: 'parcel onto your lap', text: 'Pull the parcel onto your lap and hold it tight.', nextSceneId: 'everyday-spell-7', word: 'PULL' },
      { id: 'C', intent: 'beam at a lady', text: 'Smile at the lady in the big straw hat.', nextSceneId: 'everyday-spell-7', word: 'SMILE' },
      { id: 'D', intent: 'perch high to see', text: 'Kneel on the seat to see over the crowd.', nextSceneId: 'everyday-spell-7', word: 'KNEEL' },
    ],
  },
  {
    id: 'everyday-spell-6c',
    prompt: 'You leave your note on the ticket window, and the seller tucks it under the glass. She hands you a ticket for the beach train. What do you do?',
    choices: [
      { id: 'A', intent: 'stow the ticket away', text: 'Tuck the ticket into your pocket and climb on.', nextSceneId: 'everyday-spell-7', word: 'POCKET' },
      { id: 'B', intent: 'ding the little bell', text: 'Tap the little bell on the counter to say thanks.', nextSceneId: 'everyday-spell-7', word: 'TAP' },
      { id: 'C', intent: 'stride to the front', text: 'March to the front of the train with your ticket.', nextSceneId: 'everyday-spell-7', word: 'MARCH' },
      { id: 'D', intent: 'rap on the door', text: 'Knock on the train door before you step in.', nextSceneId: 'everyday-spell-7', word: 'KNOCK' },
    ],
  },
  {
    id: 'everyday-spell-6d',
    prompt: 'You wave at the ticket seller, and she waves back with both hands. Then the train rolls along beside the sea and stops at the beach. What do you do?',
    choices: [
      { id: 'A', intent: 'paddle in the sea', text: 'Splash in the cool sea as soon as you get off.', nextSceneId: 'everyday-spell-7', word: 'SPLASH' },
      { id: 'B', intent: 'gather shells on sand', text: 'Pick up shells on the sand and fill your bag.', nextSceneId: 'everyday-spell-7', word: 'PICK' },
      { id: 'C', intent: 'eat a crunchy apple', text: 'Munch a crunchy apple from your lunch bag.', nextSceneId: 'everyday-spell-7', word: 'MUNCH' },
      { id: 'D', intent: 'toss shoes off feet', text: 'Kick off your shoes and run across the sand.', nextSceneId: 'everyday-spell-7', word: 'KICK' },
    ],
  },
];
