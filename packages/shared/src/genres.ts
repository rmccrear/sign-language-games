import type { StoryChoiceId, StoryScene } from './story';

export type GenreId = 'fantasy' | 'space' | 'mystery' | 'spooky' | 'everyday';

export interface StoryGenre {
  id: GenreId;
  title: string;
  emoji: string;
  blurb: string;
  /** The bundled scene this genre's story opens with (and loops back to). */
  introSceneId: string;
}

/** Every genre, in the order the picker shows them. */
export const GENRES: readonly StoryGenre[] = [
  {
    id: 'fantasy',
    title: 'Fantasy',
    emoji: '🐉',
    blurb: 'A dragon is napping in front of the castle gate.',
    introSceneId: 'fantasy-intro',
  },
  {
    id: 'space',
    title: 'Space',
    emoji: '🚀',
    blurb: 'Something is tapping on your spaceship.',
    introSceneId: 'space-intro',
  },
  {
    id: 'mystery',
    title: 'Mystery',
    emoji: '🔍',
    blurb: 'The golden owl has vanished from the museum.',
    introSceneId: 'mystery-intro',
  },
  {
    id: 'spooky',
    title: 'Spooky',
    emoji: '👻',
    blurb: 'The lights go out in the old house on the hill.',
    introSceneId: 'spooky-intro',
  },
  {
    id: 'everyday',
    title: 'Everyday',
    emoji: '☕',
    blurb: 'Order a snack and find your way at the station.',
    introSceneId: 'intro',
  },
];

export function isGenreId(value: unknown): value is GenreId {
  return GENRES.some((genre) => genre.id === value);
}

export function getGenre(id: GenreId): StoryGenre {
  const genre = GENRES.find((entry) => entry.id === id);
  if (!genre) throw new Error(`Unknown genre "${id}"`);
  return genre;
}

type Four<T> = [T, T, T, T];
type Action = { word: string; cue: string; intent: string; text: string };
/** An opening choice plus the scene it leads to. */
type Branch = Action & { to: string; prompt: string; then: Four<Action> };

const IDS: Four<StoryChoiceId> = ['A', 'B', 'C', 'D'];

/** An opening scene with four branches, each ending in choices that loop back to it. */
function buildStory(introId: string, prompt: string, branches: Four<Branch>): StoryScene[] {
  const toChoices = (actions: readonly Action[], next: (index: number) => string) =>
    actions.map(({ word, cue, intent, text }, index) => ({
      id: IDS[index] as StoryChoiceId,
      intent,
      text,
      nextSceneId: next(index),
      word,
      cue,
    }));
  return [
    { id: introId, prompt, choices: toChoices(branches, (i) => (branches[i] as Branch).to) },
    ...branches.map((branch) => ({
      id: branch.to,
      prompt: branch.prompt,
      choices: toChoices(branch.then, () => introId),
    })),
  ];
}

// Choices are listed in A, B, C, D order. Each has two words:
// - cue: a word from its text starting with its own letter ("B for Boo").
// - word: the one fingerspelled later on. It may only use SIGN_LETTERS, and the
//   four in a scene must start with different letters.
// story.test.ts checks both.

const fantasy = buildStory(
  'fantasy-intro',
  'A huge dragon is curled up in front of the castle gate. It opens one golden eye and looks straight at you. What do you do?',
  [
    {
      word: 'FEED',
      cue: 'Apple',
      intent: 'share food',
      text: 'Offer the dragon the juicy apple from your bag.',
      to: 'fantasy-feast',
      prompt: 'The dragon gobbles up the apple and wags its tail. It wants to be friends! What now?',
      then: [
        { word: 'FLY', cue: 'Above', intent: 'be bold', text: 'Climb on its back and fly high above the castle.' },
        { word: 'BYE', cue: 'Bye', intent: 'say goodbye', text: 'Say "Bye!" and stroll in through the open gate.' },
        { word: 'EAT', cue: 'Cake', intent: 'share a meal', text: 'Eat a big slice of cake together.' },
        { word: 'DOG', cue: 'Dog', intent: 'teach a trick', text: 'Teach it to roll over like a very big dog.' },
      ],
    },
    {
      word: 'SIDE',
      cue: 'Behind',
      intent: 'sneak',
      text: 'Tiptoe round the side and slip behind the castle wall.',
      to: 'fantasy-goblin',
      prompt: 'Behind the wall is a tiny door, guarded by a goblin with a lantern. "Password?" it whispers. What do you do?',
      then: [
        { word: 'LOST', cue: 'Ask', intent: 'ask for help', text: 'Explain that you are lost and ask for help.' },
        { word: 'BOLD', cue: 'Bold', intent: 'be bold', text: 'Be bold and march right in.' },
        { word: 'CASTLE', cue: 'Castle', intent: 'take a guess', text: 'Guess the password: "Is it castle?"' },
        { word: 'SILLY', cue: 'Dance', intent: 'be funny', text: 'Do a silly dance until the goblin giggles.' },
      ],
    },
    {
      word: 'GOLD',
      cue: 'Coin',
      intent: 'make a deal',
      text: 'Hold out a gold coin to pay your way in.',
      to: 'fantasy-treasure',
      prompt: 'The dragon drops your coin onto a giant pile of treasure. "Fair is fair," it rumbles. "Now pick a prize." What do you choose?',
      then: [
        { word: 'GIFT', cue: 'Ask', intent: 'be kind', text: 'Ask if you can give the dragon a gift instead.' },
        { word: 'BELL', cue: 'Bell', intent: 'call for help', text: 'Take the silver bell that calls friendly dragons.' },
        { word: 'COAT', cue: 'Coat', intent: 'hide', text: 'Take the coat that makes you invisible.' },
        { word: 'DICE', cue: 'Dice', intent: 'play a game', text: 'Take the lucky dice and start a game.' },
      ],
    },
    {
      word: 'TALE',
      cue: 'Dragon',
      intent: 'tell a story',
      text: 'Tell the dragon a long bedtime tale.',
      to: 'fantasy-asleep',
      prompt: 'The dragon falls fast asleep, snoring little puffs of smoke. The way is clear! What do you do?',
      then: [
        { word: 'GO', cue: 'Arch', intent: 'move on', text: 'Go through the stone arch before it wakes up.' },
        { word: 'BED', cue: 'Bed', intent: 'be kind', text: 'Make the dragon a cosy bed of blankets.' },
        { word: 'ICE', cue: 'Cool', intent: 'use an item', text: 'Cool its smoky nose with a little ice.' },
        { word: 'TAIL', cue: 'Down', intent: 'have fun', text: 'Slide down its long tail into the courtyard.' },
      ],
    },
  ],
);

const space = buildStory(
  'space-intro',
  'Your spaceship is drifting past a purple moon. Something goes tap, tap, tap on the outside of the hatch. What do you do?',
  [
    {
      word: 'GO',
      cue: 'Answer',
      intent: 'be brave',
      text: 'Put on your space suit, go to the hatch and answer it.',
      to: 'space-dog',
      prompt: 'A robot dog floats in, wagging its antenna. It looks very pleased to see you. What do you do?',
      then: [
        { word: 'SIT', cue: 'Ask', intent: 'give a command', text: 'Ask it to sit, and see what happens.' },
        { word: 'BALL', cue: 'Ball', intent: 'play', text: 'Throw a glowing space ball for it to chase.' },
        { word: 'TAG', cue: 'Check', intent: 'investigate', text: 'Check its name tag to find out where it lives.' },
        { word: 'FEED', cue: 'Dinner', intent: 'be kind', text: 'Feed it a dinner of crunchy battery biscuits.' },
      ],
    },
    {
      word: 'SEAL',
      cue: 'Button',
      intent: 'stay safe',
      text: 'Press the big button to seal the inner door.',
      to: 'space-alien',
      prompt: 'The door hisses shut. On the screen, a small green alien is shivering outside. What do you do?',
      then: [
        { word: 'LOST', cue: 'Ask', intent: 'ask a question', text: 'Ask over the speaker if it is lost.' },
        { word: 'SAFE', cue: 'Bring', intent: 'welcome it', text: 'Bring it inside and tell it that it is safe now.' },
        { word: 'COAT', cue: 'Coat', intent: 'share an item', text: 'Pass it a warm space coat.' },
        { word: 'DIAL', cue: 'Dial', intent: 'use the ship', text: 'Turn the heater dial all the way up.' },
      ],
    },
    {
      word: 'CALL',
      cue: 'Call',
      intent: 'seek advice',
      text: 'Call space base on the radio.',
      to: 'space-message',
      prompt: '"Space base here," the radio crackles. "That tapping is a code! It says: come to dinner on the moon." How do you reply?',
      then: [
        { word: 'FOOD', cue: 'Ask', intent: 'ask a question', text: 'Ask what kind of food is on a moon menu.' },
        { word: 'BASE', cue: 'Bring', intent: 'invite a friend', text: 'Offer to bring everyone from space base too.' },
        { word: 'LATE', cue: 'Call', intent: 'make a plan', text: 'Call the moon to say you will be a little late.' },
        { word: 'YES', cue: 'Dinner', intent: 'accept', text: 'Say yes to dinner and set a course for the moon.' },
      ],
    },
    {
      word: 'TOOL',
      cue: 'Discover',
      intent: 'use an item',
      text: 'Grab a tool and discover what is tapping.',
      to: 'space-bolt',
      prompt: 'It was only a loose bolt, but a tiny star map is scratched onto it! What do you do?',
      then: [
        { word: 'DATA', cue: 'Add', intent: 'investigate', text: 'Scan the map and add it to the ship\'s data.' },
        { word: 'FIT', cue: 'Bolt', intent: 'fix it', text: 'Fit the bolt back in place and fly on.' },
        { word: 'TELL', cue: 'Crew', intent: 'share the news', text: 'Tell your crew what you found.' },
        { word: 'GOLD', cue: 'Dash', intent: 'explore', text: 'Dash to the golden asteroid on the map.' },
      ],
    },
  ],
);

const mystery = buildStory(
  'mystery-intro',
  'The golden owl has vanished from the town museum! Muddy footprints lead away from its empty stand. Where do you start, detective?',
  [
    {
      word: 'ALIBI',
      cue: 'Alibi',
      intent: 'question a suspect',
      text: 'Find out if the night guard has an alibi.',
      to: 'mystery-guard',
      prompt: '"I was asleep!" says the guard, yawning. But there is a golden feather stuck to the guard\'s hat. What do you do?',
      then: [
        { word: 'FACTS', cue: 'Ask', intent: 'ask directly', text: 'Point at the feather and ask for the facts.' },
        { word: 'BED', cue: 'Bed', intent: 'check the story', text: 'See whether the guard\'s bed was slept in.' },
        { word: 'LIE', cue: 'Call', intent: 'make a claim', text: 'Call it what it is: a lie!' },
        { word: 'DOG', cue: 'Dog', intent: 'get help', text: 'Let the museum dog sniff the feather.' },
      ],
    },
    {
      word: 'FEET',
      cue: 'Boot',
      intent: 'follow a trail',
      text: 'Follow the boot prints left by somebody\'s muddy feet.',
      to: 'mystery-garden',
      prompt: 'The footprints end in the garden, where someone has been digging. What do you do?',
      then: [
        { word: 'TELL', cue: 'Alert', intent: 'report back', text: 'Alert the museum director and tell all.' },
        { word: 'BOOT', cue: 'Boot', intent: 'compare clues', text: 'Compare the prints with the boot by the shed.' },
        { word: 'CAT', cue: 'Cat', intent: 'follow a witness', text: 'Follow the muddy cat hiding under the hedge.' },
        { word: 'DIG', cue: 'Dig', intent: 'search', text: 'Dig where the soil is soft.' },
      ],
    },
    {
      word: 'LIST',
      cue: 'Check',
      intent: 'read the records',
      text: 'Check the list of last night\'s visitors.',
      to: 'mystery-expert',
      prompt: 'Every visitor signed out except one: an owl expert, who is sitting in the museum cafe right now. What do you do?',
      then: [
        { word: 'TEA', cue: 'Ask', intent: 'have a chat', text: 'Sit down for tea and ask some friendly questions.' },
        { word: 'BAG', cue: 'Bag', intent: 'request a search', text: 'Find a polite way to see inside the expert\'s bag.' },
        { word: 'COAT', cue: 'Coat', intent: 'look for clues', text: 'Search the lumpy coat hanging by the door.' },
        { word: 'FILE', cue: 'Desk', intent: 'do research', text: 'Go to your desk and read the expert\'s file first.' },
      ],
    },
    {
      word: 'SAFE',
      cue: 'Door',
      intent: 'search a hiding place',
      text: 'Pull open the heavy door of the museum safe.',
      to: 'mystery-note',
      prompt: 'The safe swings open. Inside is a note with just two words: "Look up." What do you do?',
      then: [
        { word: 'SOFA', cue: 'Above', intent: 'look around', text: 'Stand on the sofa and look above the big lamp.' },
        { word: 'BELL', cue: 'Bell', intent: 'climb', text: 'Go up to the old bell tower.' },
        { word: 'GLASS', cue: 'Clue', intent: 'use an item', text: 'Use a magnifying glass to find a hidden clue.' },
        { word: 'LIFT', cue: 'Door', intent: 'explore', text: 'Ride the lift up to the very last door.' },
      ],
    },
  ],
);

const spooky = buildStory(
  'spooky-intro',
  'The lights go out in the old house on the hill. A floorboard creaks upstairs, and a black cat trots past you. What do you do?',
  [
    {
      word: 'STAY',
      cue: 'Alert',
      intent: 'wait and listen',
      text: 'Stay still, stay alert and listen.',
      to: 'spooky-skeleton',
      prompt: 'The creaking gets closer. It is a skeleton in fluffy slippers, carrying a plate of biscuits! What do you do?',
      then: [
        { word: 'FEET', cue: 'Admire', intent: 'say something nice', text: 'Admire the slippers on its bony feet.' },
        { word: 'BED', cue: 'Bed', intent: 'say goodnight', text: 'Say goodnight and head off to bed.' },
        { word: 'TEA', cue: 'Cup', intent: 'offer something', text: 'Offer it a nice cup of tea.' },
        { word: 'EAT', cue: 'Dunk', intent: 'accept a treat', text: 'Dunk a biscuit in some milk and eat it.' },
      ],
    },
    {
      word: 'BOO',
      cue: 'Boo',
      intent: 'be bold',
      text: 'Shout "Boo!" into the dark.',
      to: 'spooky-ghost',
      prompt: '"Eek!" squeaks a small ghost, hiding behind a curtain. You scared it! What do you do?',
      then: [
        { word: 'TAG', cue: 'Ask', intent: 'play', text: 'Ask it to play a game of tag.' },
        { word: 'BYE', cue: 'Bye', intent: 'leave', text: 'Whisper "Bye!" and tiptoe away.' },
        { word: 'COOL', cue: 'Cool', intent: 'give a compliment', text: 'Tell it that being a ghost is very cool.' },
        { word: 'EASY', cue: 'Draw', intent: 'calm it down', text: 'Say "Easy now," and gently draw the curtain.' },
      ],
    },
    {
      word: 'CAT',
      cue: 'Cat',
      intent: 'follow',
      text: 'Follow the cat and its glowing eyes.',
      to: 'spooky-attic',
      prompt: 'The cat leads you to a hidden attic, where a music box is playing all by itself. What do you do?',
      then: [
        { word: 'SIT', cue: 'Armchair', intent: 'relax', text: 'Sit in the old armchair and enjoy the tune.' },
        { word: 'GO', cue: 'Back', intent: 'leave', text: 'Go back downstairs, rather quickly.' },
        { word: 'CLOSE', cue: 'Close', intent: 'stop it', text: 'Close the lid, very gently.' },
        { word: 'DOLL', cue: 'Doll', intent: 'investigate', text: 'Look at the tiny dancing doll inside.' },
      ],
    },
    {
      word: 'FLEE',
      cue: 'Dash',
      intent: 'escape',
      text: 'Dash for the front door and flee!',
      to: 'spooky-door',
      prompt: 'The front door is stuck, and a sleepy bat is hanging from the handle. What do you do?',
      then: [
        { word: 'OIL', cue: 'Add', intent: 'use an item', text: 'Add some oil to the squeaky hinges.' },
        { word: 'BAT', cue: 'Bat', intent: 'ask politely', text: 'Ask the bat to move over, please.' },
        { word: 'LIFT', cue: 'Climb', intent: 'find a way out', text: 'Lift the window and climb into the garden.' },
        { word: 'SEE', cue: 'Door', intent: 'explore', text: 'See if there is another door at the back.' },
      ],
    },
  ],
);

/** Bundled scenes of every genre except 'everyday', which lives in story.ts. */
export const genreScenes: readonly StoryScene[] = [...fantasy, ...space, ...mystery, ...spooky];
