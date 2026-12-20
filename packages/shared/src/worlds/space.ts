import type { WorldPack } from './types';

export const spaceWorld: WorldPack = {
  id: 'space',
  title: 'The Lantern Belt',
  emoji: '🚀',
  blurb: 'Fly a tiny mail ship between odd little moons and the sleepy comet market.',
  core: 'The Lantern Belt is a ring of tiny moons, each with its own odd habits, lit by floating lamps. There is a busy repair station and a market on the tail of a slow comet. Aliens and robots are puzzling but never dangerous, and every mystery has a kind or funny answer. The player flies a small mail ship called the Pip, which beeps when it is worried.',
  startPlace: 'the-pip',
  places: [
    {
      id: 'the-pip',
      name: 'the Pip',
      emoji: '🚀',
      lore: {
        beginning: 'Your little ship hums to itself. There is one chair, one kettle and far too many parcels.',
        middle: 'The Pip is beeping in a new way, and the kettle has started to beep back.',
        end: 'The Pip and the kettle are singing together. They have been writing you a song.',
      },
      exits: ['comet-market', 'fixit-station', 'moon-of-moss'],
    },
    {
      id: 'comet-market',
      name: 'the Comet Market',
      emoji: '☄️',
      lore: {
        beginning: 'Stalls drift about on long ropes, and everyone sings their prices.',
        middle: 'One stall is always shut, but its lamp is warm and somebody inside is humming.',
        end: 'The shut stall opens at last. Its owner was knitting a blanket for the whole market.',
      },
      exits: ['the-pip', 'fixit-station', 'echo-moon'],
    },
    {
      id: 'fixit-station',
      name: 'Fixit Station',
      emoji: '🛠️',
      lore: {
        beginning: 'Robots roll about with trays of bolts. A sign says: "We fix everything except hiccups."',
        middle: 'All the robots have the hiccups. Bolts are bouncing everywhere.',
        end: 'The hiccups are cured, and the sign now says: "We fix everything."',
      },
      exits: ['the-pip', 'comet-market', 'quiet-ring'],
    },
    {
      id: 'moon-of-moss',
      name: 'the Moon of Moss',
      emoji: '🌿',
      lore: {
        beginning: 'The whole moon is soft and green. It giggles when you walk on it.',
        middle: 'The moon has stopped giggling. There is one bare patch, and it looks a little sad.',
        end: 'New moss covers the bare patch, and the moon laughs so much that you bounce.',
      },
      exits: ['the-pip', 'echo-moon'],
    },
    {
      id: 'echo-moon',
      name: 'the Echo Moon',
      emoji: '🌙',
      lore: {
        beginning: 'Whatever you say here comes back, but a little more polite.',
        middle: 'The echo has begun to answer before you speak.',
        end: 'The echo asks how your day was, and waits to hear all of it.',
      },
      exits: ['comet-market', 'moon-of-moss', 'quiet-ring'],
    },
    {
      id: 'quiet-ring',
      name: 'the Quiet Ring',
      emoji: '🪐',
      lore: {
        beginning: 'A wide ring of ice turns slowly. Lamps float above it like sleepy stars.',
        middle: 'One lamp has gone out, and the others have crowded round it.',
        end: 'All the lamps are lit again. They spell out "thank you", with one letter back to front.',
      },
      exits: ['fixit-station', 'echo-moon'],
    },
  ],
  characters: [
    {
      id: 'captain-crumb',
      name: 'Captain Crumb the mouse',
      voice: 'bold and loud, for someone so small',
      home: 'the-pip',
      lore: {
        beginning: 'I am the real captain of this ship. You may keep the chair. I prefer the biscuit tin.',
        middle: 'I have drawn a map of every crumb on board. One of them has moved.',
        end: 'I hereby promote you to Captain. I shall be Admiral.',
      },
    },
    {
      id: 'zib',
      name: 'Zib the stall keeper',
      voice: 'sings half of every sentence',
      home: 'comet-market',
      lore: {
        beginning: 'Star fruit, two for a tune! I do not take money, only songs.',
        middle: 'Somebody paid me with a song so sad that all my fruit has gone blue.',
        end: 'We sang it again with a happy ending, and now the fruit is striped!',
      },
    },
    {
      id: 'bolt',
      name: 'Bolt the repair robot',
      voice: 'careful, exact and secretly silly',
      home: 'fixit-station',
      lore: {
        beginning: 'I have mended 4,012 toasters. Toasters are my favourite. Please do not tell the kettles.',
        middle: 'I have one screw left over and I do not know what it is from. I think it may be mine.',
        end: 'The screw was for my dancing leg. Observe. I can now dance.',
      },
    },
    {
      id: 'mama-fern',
      name: 'Mama Fern the gardener',
      voice: 'warm and slow, and calls everyone "sprout"',
      home: 'moon-of-moss',
      lore: {
        beginning: 'Mind your feet, sprout. This moon is very ticklish on the left side.',
        middle: 'I planted a seed and it has not come up. I have been reading it stories, just in case.',
        end: 'It came up, sprout! It was waiting for the last page.',
      },
    },
    {
      id: 'oop',
      name: 'Oop the three-eyed alien',
      voice: 'curious, and asks questions back',
      home: 'echo-moon',
      lore: {
        beginning: 'What is a hat for? Why do you only have two eyes? Is one of them resting?',
        middle: 'Why does my echo know the answers when I do not?',
        end: 'Did you know that you are my first friend with a hat? Shall I get a hat?',
      },
    },
    {
      id: 'lumen',
      name: 'Lumen the lamp lighter',
      voice: 'gentle and a little sleepy',
      home: 'quiet-ring',
      lore: {
        beginning: 'I light the lamps at night. Out here it is always night, so I am rather busy.',
        middle: 'One lamp will not light. I think it is shy, so I am trying not to stare.',
        end: 'It only wanted to be lit last. Some lamps like to make an entrance.',
      },
    },
  ],
  oddities: [
    { id: 'blinking-parcel', text: 'a parcel that blinks when you say its address', action: 'Read the blinking parcel out loud.', result: 'It blinks twice, as if to say "nearly".' },
    { id: 'floating-sock', text: 'one stripy sock drifting along as if it knows the way', action: 'Follow the stripy sock.', result: 'It waits for you at each corner.' },
    { id: 'tiny-planet', text: 'a planet the size of an orange, with its own tiny clouds', action: 'Peer at the tiny planet.', result: 'A very small voice asks you to breathe more quietly.' },
    { id: 'green-blink', text: 'a green light blinking in a pattern', action: 'Copy the pattern of the green light.', result: 'It blinks back much faster, clearly thrilled.' },
    { id: 'backwards-robot', text: 'a wheeled robot that only rolls backwards', action: 'Walk backwards beside the robot.', result: 'It beeps with joy, because now you are both going the right way.' },
    { id: 'music-dust', text: 'a cloud of dust that tinkles like a music box', action: 'Wave a hand through the dust.', result: 'You have just played the first notes of a tune.' },
    { id: 'lost-postcard', text: 'a postcard addressed to "Whoever Finds This"', action: 'Turn the postcard over.', result: 'It says: "Hello! You found it. Lovely."' },
    { id: 'spare-shadow', text: 'a shadow with nobody standing in it', action: 'Say hello to the spare shadow.', result: 'It waves, then takes a small bow.' },
  ],
};
