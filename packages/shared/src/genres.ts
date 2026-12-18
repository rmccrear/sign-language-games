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
type Action = { word: string; intent: string; text: string };
/** An opening choice plus the scene it leads to. */
type Branch = Action & { to: string; prompt: string; then: Four<Action> };

const IDS: Four<StoryChoiceId> = ['A', 'B', 'C', 'D'];

/** An opening scene with four branches, each ending in choices that loop back to it. */
function buildStory(introId: string, prompt: string, branches: Four<Branch>): StoryScene[] {
  const toChoices = (actions: readonly Action[], next: (index: number) => string) =>
    actions.map(({ word, intent, text }, index) => ({
      id: IDS[index] as StoryChoiceId,
      intent,
      text,
      nextSceneId: next(index),
      word,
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

// Every word may only use SIGN_LETTERS, and the four words of a scene must
// start with different letters (story.test.ts checks this).

const fantasy = buildStory(
  'fantasy-intro',
  'A huge dragon is curled up in front of the castle gate. It opens one golden eye and looks straight at you. What do you do?',
  [
    {
      word: 'FEED',
      intent: 'share food',
      text: 'Offer the dragon the cheese sandwich from your bag.',
      to: 'fantasy-feast',
      prompt: 'The dragon gobbles up the sandwich and wags its tail. It wants to be friends! What now?',
      then: [
        { word: 'EAT', intent: 'share a meal', text: 'Share the rest of your picnic together.' },
        { word: 'FLY', intent: 'be bold', text: 'Climb on its back and fly over the castle.' },
        { word: 'DOG', intent: 'teach a trick', text: 'Teach it to roll over like a very big dog.' },
        { word: 'BYE', intent: 'say goodbye', text: 'Wave goodbye and stroll in through the open gate.' },
      ],
    },
    {
      word: 'GOLD',
      intent: 'make a deal',
      text: 'Hold out a gold coin and ask to pass.',
      to: 'fantasy-treasure',
      prompt: 'The dragon drops your coin onto a giant pile of treasure. "Fair is fair," it rumbles. "Now pick a prize." What do you choose?',
      then: [
        { word: 'BELL', intent: 'call for help', text: 'Take the silver bell that calls friendly dragons.' },
        { word: 'COAT', intent: 'hide', text: 'Take the coat that makes you invisible.' },
        { word: 'DICE', intent: 'play a game', text: 'Take the lucky dice and challenge the dragon to a game.' },
        { word: 'GIFT', intent: 'be kind', text: 'Take nothing, and give the dragon a gift instead.' },
      ],
    },
    {
      word: 'TALE',
      intent: 'tell a story',
      text: 'Sit down and tell the dragon a bedtime tale.',
      to: 'fantasy-asleep',
      prompt: 'The dragon falls fast asleep, snoring little puffs of smoke. The way is clear! What do you do?',
      then: [
        { word: 'GO', intent: 'move on', text: 'Stride through the gate before it wakes up.' },
        { word: 'BED', intent: 'be kind', text: 'Fetch some blankets and make the dragon a cosy bed.' },
        { word: 'TAIL', intent: 'have fun', text: 'Slide down its long tail into the courtyard.' },
        { word: 'ICE', intent: 'use an item', text: 'Cool its smoky nose with a little ice.' },
      ],
    },
    {
      word: 'SIDE',
      intent: 'sneak',
      text: 'Tiptoe around the side of the castle wall.',
      to: 'fantasy-goblin',
      prompt: 'Behind the wall is a tiny door, guarded by a goblin with a lantern. "Password?" it whispers. What do you do?',
      then: [
        { word: 'CASTLE', intent: 'take a guess', text: 'Guess the password: "Is it castle?"' },
        { word: 'SILLY', intent: 'be funny', text: 'Tell a silly joke until the goblin giggles.' },
        { word: 'LOST', intent: 'ask for help', text: 'Explain that you are lost and ask for help.' },
        { word: 'BOLD', intent: 'be bold', text: 'Say "I do not need one!" and march right in.' },
      ],
    },
  ],
);

const space = buildStory(
  'space-intro',
  'Your spaceship is drifting past a purple moon. Something goes tap, tap, tap on the outside of the hatch. What do you do?',
  [
    {
      word: 'CALL',
      intent: 'ask for advice',
      text: 'Call space base on the radio.',
      to: 'space-message',
      prompt: '"Space base here," the radio crackles. "That tapping is a code! It says: come to dinner on the moon." How do you reply?',
      then: [
        { word: 'YES', intent: 'accept', text: 'Say yes and set a course for the purple moon.' },
        { word: 'FOOD', intent: 'ask a question', text: 'Ask what kind of food is on a moon menu.' },
        { word: 'LATE', intent: 'make a plan', text: 'Say you will be a little late, but save you a seat.' },
        { word: 'BASE', intent: 'invite a friend', text: 'Invite everyone at space base to come too.' },
      ],
    },
    {
      word: 'SEAL',
      intent: 'stay safe',
      text: 'Seal the inner door and check the cameras.',
      to: 'space-alien',
      prompt: 'The door hisses shut. On the screen, a small green alien is shivering outside. What do you do?',
      then: [
        { word: 'COAT', intent: 'share an item', text: 'Pass it a warm space coat.' },
        { word: 'LOST', intent: 'ask a question', text: 'Ask over the speaker if it is lost.' },
        { word: 'SAFE', intent: 'welcome it', text: 'Let it in and tell it that it is safe now.' },
        { word: 'DIAL', intent: 'use the ship', text: 'Turn the heater dial all the way up.' },
      ],
    },
    {
      word: 'TOOL',
      intent: 'use an item',
      text: 'Grab a tool and track down the noise.',
      to: 'space-bolt',
      prompt: 'It was only a loose bolt, but a tiny star map is scratched onto it! What do you do?',
      then: [
        { word: 'FIT', intent: 'fix it', text: 'Fit the bolt back in place and fly on.' },
        { word: 'GOLD', intent: 'explore', text: 'Follow the map to the golden asteroid.' },
        { word: 'DATA', intent: 'investigate', text: 'Scan the map and study the data.' },
        { word: 'TELL', intent: 'share the news', text: 'Tell your crew what you found.' },
      ],
    },
    {
      word: 'GO',
      intent: 'be brave',
      text: 'Put on your space suit, go to the hatch and open it.',
      to: 'space-dog',
      prompt: 'A robot dog floats in, wagging its antenna. It looks very pleased to see you. What do you do?',
      then: [
        { word: 'SIT', intent: 'give a command', text: 'Ask it to sit, and see what happens.' },
        { word: 'BALL', intent: 'play', text: 'Throw a glowing space ball for it to chase.' },
        { word: 'TAG', intent: 'investigate', text: 'Read its name tag to find out where it lives.' },
        { word: 'FEED', intent: 'be kind', text: 'Feed it a crunchy battery biscuit.' },
      ],
    },
  ],
);

const mystery = buildStory(
  'mystery-intro',
  'The golden owl has vanished from the town museum! Muddy footprints lead away from its empty stand. Where do you start, detective?',
  [
    {
      word: 'FEET',
      intent: 'follow a trail',
      text: 'Follow the muddy marks left by somebody\'s feet.',
      to: 'mystery-garden',
      prompt: 'The footprints end in the garden, where someone has been digging. What do you do?',
      then: [
        { word: 'DIG', intent: 'search', text: 'Dig where the soil is soft.' },
        { word: 'BOOT', intent: 'compare clues', text: 'Compare the prints with the boot by the shed.' },
        { word: 'CAT', intent: 'follow a witness', text: 'Follow the muddy cat hiding under the hedge.' },
        { word: 'TELL', intent: 'report back', text: 'Tell the museum director what you found.' },
      ],
    },
    {
      word: 'LIST',
      intent: 'read the records',
      text: 'Read the list of last night\'s visitors.',
      to: 'mystery-expert',
      prompt: 'Every visitor signed out except one: an owl expert, who is sitting in the museum cafe right now. What do you do?',
      then: [
        { word: 'TEA', intent: 'have a chat', text: 'Sit down for tea and ask some friendly questions.' },
        { word: 'BAG', intent: 'ask to search', text: 'Ask politely to see inside the expert\'s bag.' },
        { word: 'FILE', intent: 'do research', text: 'Read the expert\'s file before you say anything.' },
        { word: 'COAT', intent: 'look for clues', text: 'Check the lumpy coat hanging by the door.' },
      ],
    },
    {
      word: 'ALIBI',
      intent: 'question a suspect',
      text: 'Ask the night guard for an alibi.',
      to: 'mystery-guard',
      prompt: '"I was asleep!" says the guard, yawning. But there is a golden feather stuck to the guard\'s hat. What do you do?',
      then: [
        { word: 'FACTS', intent: 'ask directly', text: 'Point at the feather and ask for the facts.' },
        { word: 'DOG', intent: 'get help', text: 'Let the museum dog sniff the feather.' },
        { word: 'BED', intent: 'check the story', text: 'Check whether the guard\'s bed was slept in.' },
        { word: 'LIE', intent: 'make a claim', text: 'Say, "I think that might be a lie."' },
      ],
    },
    {
      word: 'SAFE',
      intent: 'search a hiding place',
      text: 'Look inside the museum safe.',
      to: 'mystery-note',
      prompt: 'The safe clicks open. Inside is a note with just two words: "Look up." What do you do?',
      then: [
        { word: 'LIFT', intent: 'explore', text: 'Ride the lift to the top floor.' },
        { word: 'SOFA', intent: 'look around', text: 'Stand on the sofa and peer into the big lamp.' },
        { word: 'GLASS', intent: 'use an item', text: 'Use a magnifying glass to look for hidden writing.' },
        { word: 'BELL', intent: 'climb', text: 'Climb up to the old bell tower.' },
      ],
    },
  ],
);

const spooky = buildStory(
  'spooky-intro',
  'The lights go out in the old house on the hill. A floorboard creaks upstairs, and a black cat trots past you. What do you do?',
  [
    {
      word: 'BOO',
      intent: 'be bold',
      text: 'Shout "Boo!" into the dark.',
      to: 'spooky-ghost',
      prompt: '"Eek!" squeaks a small ghost, hiding behind a curtain. You scared it! What do you do?',
      then: [
        { word: 'EASY', intent: 'calm it down', text: 'Say, "Easy now, I am friendly."' },
        { word: 'TAG', intent: 'play', text: 'Start a game of tag along the hallway.' },
        { word: 'COOL', intent: 'say something nice', text: 'Tell it that being a ghost is very cool.' },
        { word: 'BYE', intent: 'leave', text: 'Wave goodbye and back away slowly.' },
      ],
    },
    {
      word: 'CAT',
      intent: 'follow',
      text: 'Follow the cat and its glowing eyes.',
      to: 'spooky-attic',
      prompt: 'The cat leads you to a hidden attic, where a music box is playing all by itself. What do you do?',
      then: [
        { word: 'CLOSE', intent: 'stop it', text: 'Close the lid, very gently.' },
        { word: 'DOLL', intent: 'investigate', text: 'Look closer at the tiny dancing doll inside.' },
        { word: 'SIT', intent: 'relax', text: 'Sit down with the cat and enjoy the tune.' },
        { word: 'GO', intent: 'leave', text: 'Go back downstairs, rather quickly.' },
      ],
    },
    {
      word: 'FLEE',
      intent: 'escape',
      text: 'Run for the front door!',
      to: 'spooky-door',
      prompt: 'The front door is stuck, and a sleepy bat is hanging from the handle. What do you do?',
      then: [
        { word: 'BAT', intent: 'ask politely', text: 'Ask the bat to move over, please.' },
        { word: 'LIFT', intent: 'find a way out', text: 'Lift the window and climb into the garden.' },
        { word: 'OIL', intent: 'use an item', text: 'Drip some oil on the squeaky hinges.' },
        { word: 'SEE', intent: 'explore', text: 'See if there is a back door.' },
      ],
    },
    {
      word: 'STAY',
      intent: 'wait and listen',
      text: 'Stay very still and listen.',
      to: 'spooky-skeleton',
      prompt: 'The creaking gets closer. It is a skeleton in fluffy slippers, carrying a plate of biscuits! What do you do?',
      then: [
        { word: 'EAT', intent: 'accept a treat', text: 'Eat a biscuit. It would be rude not to.' },
        { word: 'TEA', intent: 'offer something', text: 'Offer to make a pot of tea.' },
        { word: 'FEET', intent: 'say something nice', text: 'Admire the slippers on its bony feet.' },
        { word: 'BED', intent: 'say goodnight', text: 'Say goodnight and head off to bed.' },
      ],
    },
  ],
);

/** Bundled scenes of every genre except 'everyday', which lives in story.ts. */
export const genreScenes: readonly StoryScene[] = [...fantasy, ...space, ...mystery, ...spooky];
