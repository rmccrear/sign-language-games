import type { StoryScene } from '../story';

export const fantasy4: readonly StoryScene[] = [
  {
    id: 'fantasy-spell-7',
    prompt: 'The dragon has dragged herself to the castle courtyard, and her eyes are closing. The ember is down to a single red spark. The boy king looks at you. What do you do?',
    choices: [
      { id: 'A', intent: 'breathe on the spark', text: 'Coax the spark with slow, gentle breath.', nextSceneId: 'fantasy-spell-8a', word: 'COAX' },
      { id: 'B', intent: 'share it evenly', text: 'Split it into two equal halves, one for her and one for the castle.', nextSceneId: 'fantasy-spell-8b', word: 'EQUAL' },
      { id: 'C', intent: 'hurry to place it', text: 'Be quick and lay it on her tongue.', nextSceneId: 'fantasy-spell-8c', word: 'QUICK' },
      { id: 'D', intent: 'add hearth ash', text: 'Mix it with the last ash from the castle hearth.', nextSceneId: 'fantasy-spell-8d', word: 'MIX' },
    ],
  },
  {
    id: 'fantasy-spell-8a',
    prompt: 'You breathe on the spark, slow and gentle. The spark catches. Gold light runs through her scales, and the snow begins to melt. What next?',
    choices: [
      { id: 'A', intent: 'light the hearth', text: 'Light the castle hearth with one great blaze.', nextSceneId: 'spell-end', word: 'BLAZE' },
      { id: 'B', intent: 'invite him along', text: 'Ask the boy king to join you in the valley.', nextSceneId: 'spell-end', word: 'JOIN' },
      { id: 'C', intent: 'look down below', text: 'Gaze down as the valley turns green again.', nextSceneId: 'spell-end', word: 'GAZE' },
      { id: 'D', intent: 'ride up fast', text: 'Hold tight as she starts to zoom into the clear sky.', nextSceneId: 'spell-end', word: 'ZOOM' },
    ],
  },
  {
    id: 'fantasy-spell-8b',
    prompt: 'You split the spark into two equal halves, one for her and one for the castle. Two fires wake at once: one in the dragon, one in the castle. What now?',
    choices: [
      { id: 'A', intent: 'take his gift', text: 'Accept the red jewel the boy king gives you.', nextSceneId: 'spell-end', word: 'JEWEL' },
      { id: 'B', intent: 'sit at the feast', text: 'Enjoy the first warm feast in years.', nextSceneId: 'spell-end', word: 'ENJOY' },
      { id: 'C', intent: 'sound the bell', text: 'Ring the bronze bell to tell both lands.', nextSceneId: 'spell-end', word: 'BRONZE' },
      { id: 'D', intent: 'watch the mist go', text: 'Watch the winter haze lift from the hills.', nextSceneId: 'spell-end', word: 'HAZE' },
    ],
  },
  {
    id: 'fantasy-spell-8c',
    prompt: 'You are quick, and lay the spark on her tongue. She swallows it. For a moment, nothing. Then she lifts her head and roars. What do you do now?',
    choices: [
      { id: 'A', intent: 'climb up and ride', text: 'Jump onto her back and ride home.', nextSceneId: 'spell-end', word: 'JUMP' },
      { id: 'B', intent: 'melt the river ice', text: 'Fly with her to thaw the frozen river.', nextSceneId: 'spell-end', word: 'FROZEN' },
      { id: 'C', intent: 'tell his tale', text: 'Amaze the valley with the story of the boy king.', nextSceneId: 'spell-end', word: 'AMAZE' },
      { id: 'D', intent: 'rest by her warmth', text: 'Sleep against her cozy side at last.', nextSceneId: 'spell-end', word: 'COZY' },
    ],
  },
  {
    id: 'fantasy-spell-8d',
    prompt: 'You mix the spark with the last ash from the castle hearth. The new flame burns blue and gold, like nothing anyone has seen. What will you do?',
    choices: [
      { id: 'A', intent: 'light up the dark', text: 'Let it dazzle the whole night sky.', nextSceneId: 'spell-end', word: 'DAZZLE' },
      { id: 'B', intent: 'name the flame', text: 'Name the new flame the topaz flame.', nextSceneId: 'spell-end', word: 'TOPAZ' },
      { id: 'C', intent: 'cheer with the castle', text: 'Shout for joy with the whole castle.', nextSceneId: 'spell-end', word: 'JOY' },
      { id: 'D', intent: 'summon the writer', text: 'Send for the wizard who writes down wonders.', nextSceneId: 'spell-end', word: 'WIZARD' },
    ],
  },
];
