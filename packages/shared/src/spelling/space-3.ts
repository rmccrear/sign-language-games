import type { StoryScene } from '../story';

export const space3: readonly StoryScene[] = [
  {
    id: 'space-spell-5',
    prompt: "Now you understand. She is a star whale, and the beacon blinks in time with her lost calf's song. She has curled around it to keep it warm. What do you do?",
    choices: [
      {
        id: 'A',
        intent: 'return the tune',
        text: 'Sing the song back to her, just as you heard it.',
        nextSceneId: 'space-spell-6a',
        word: 'SING',
      },
      {
        id: 'B',
        intent: 'make a promise',
        text: 'Promise to find her calf, wherever it is.',
        nextSceneId: 'space-spell-6b',
        word: 'FIND',
      },
      {
        id: 'C',
        intent: 'trace the signal',
        text: 'Follow the faint sound wave from deep space.',
        nextSceneId: 'space-spell-6c',
        word: 'WAVE',
      },
      {
        id: 'D',
        intent: 'call the other ships',
        text: 'Radio the lost ships and ask what they have heard.',
        nextSceneId: 'space-spell-6d',
        word: 'RADIO',
      },
    ],
  },
  {
    id: 'space-spell-6a',
    prompt: 'You sing the song back to her. She lifts her head and answers, so low that the Moth trembles under you. What next?',
    choices: [
      {
        id: 'A',
        intent: 'join the sound',
        text: 'Hum along with her, low and steady.',
        nextSceneId: 'space-spell-7',
        word: 'HUM',
      },
      {
        id: 'B',
        intent: 'change the tone',
        text: 'Raise the pitch until it sounds like a calf.',
        nextSceneId: 'space-spell-7',
        word: 'PITCH',
      },
      {
        id: 'C',
        intent: 'broadcast a song',
        text: 'Send her music out across the dark.',
        nextSceneId: 'space-spell-7',
        word: 'MUSIC',
      },
      {
        id: 'D',
        intent: 'talk through the metal',
        text: "Speak to her through the ship's hull.",
        nextSceneId: 'space-spell-7',
        word: 'SPEAK',
      },
    ],
  },
  {
    id: 'space-spell-6b',
    prompt: 'You promise to find her calf. Far beyond the beacon lies a ring of broken moons. A calf could be lost in there for years. How do you search?',
    choices: [
      {
        id: 'A',
        intent: 'chart the sounds',
        text: 'Mark every echo you hear on a map.',
        nextSceneId: 'space-spell-7',
        word: 'MAP',
      },
      {
        id: 'B',
        intent: 'scout with a machine',
        text: 'Send a probe ahead of the Moth.',
        nextSceneId: 'space-spell-7',
        word: 'PROBE',
      },
      {
        id: 'C',
        intent: 'go there fast',
        text: 'Fire the spare rocket and go.',
        nextSceneId: 'space-spell-7',
        word: 'ROCKET',
      },
      {
        id: 'D',
        intent: 'ride behind the ice',
        text: 'Follow the comet that passes through.',
        nextSceneId: 'space-spell-7',
        word: 'COMET',
      },
    ],
  },
  {
    id: 'space-spell-6c',
    prompt: 'You follow the faint sound wave from deep space. It leads to a cracked moon. From inside comes a small, frightened cry. What do you do?',
    choices: [
      {
        id: 'A',
        intent: 'tap on the stone',
        text: 'Knock gently on the rock.',
        nextSceneId: 'space-spell-7',
        word: 'KNOCK',
      },
      {
        id: 'B',
        intent: 'go inside the moon',
        text: 'Climb down into the crack.',
        nextSceneId: 'space-spell-7',
        word: 'CLIMB',
      },
      {
        id: 'C',
        intent: 'send down a light',
        text: 'Lower a lamp on a long line.',
        nextSceneId: 'space-spell-7',
        word: 'LAMP',
      },
      {
        id: 'D',
        intent: 'clear the way in',
        text: 'Pull the loose rocks away.',
        nextSceneId: 'space-spell-7',
        word: 'PULL',
      },
    ],
  },
  {
    id: 'space-spell-6d',
    prompt: 'You radio the lost ships and ask what they have heard. A lost captain answers: something small has been following us, and it sounds sad. What next?',
    choices: [
      {
        id: 'A',
        intent: 'follow the call',
        text: 'Track their signal and hold it steady.',
        nextSceneId: 'space-spell-7',
        word: 'TRACK',
      },
      {
        id: 'B',
        intent: 'ask for gentleness',
        text: 'Ask them to be kind to it.',
        nextSceneId: 'space-spell-7',
        word: 'KIND',
      },
      {
        id: 'C',
        intent: 'rush to the ship',
        text: 'Fly at full speed to meet them.',
        nextSceneId: 'space-spell-7',
        word: 'SPEED',
      },
      {
        id: 'D',
        intent: 'guide it to safety',
        text: 'Ask them to lead it toward home.',
        nextSceneId: 'space-spell-7',
        word: 'HOME',
      },
    ],
  },
];
