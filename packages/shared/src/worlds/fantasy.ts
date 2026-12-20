import type { WorldPack } from './types';

export const fantasyWorld: WorldPack = {
  id: 'fantasy',
  title: 'The Kingdom of Thistledown',
  emoji: '🐉',
  blurb: 'Carry messages through a kingdom where the magic is small and a bit stubborn.',
  core: 'The Kingdom of Thistledown is a storybook land of one small castle, deep woods and wide water. Magic is small, everyday and a bit stubborn: teapots sulk and doors like to be thanked. Creatures may be grumpy but never cruel, and every trouble has a kind or funny reason. The player is the new royal messenger, with a satchel and good boots.',
  startPlace: 'castle-market',
  places: [
    {
      id: 'castle-market',
      name: 'the Castle Market',
      emoji: '🏰',
      lore: {
        beginning: 'Bright stalls fill the castle yard. A cheese seller and a hat seller are trying to shout louder than each other.',
        middle: 'The clock on the castle tower is running backwards, and the stalls keep packing up by mistake.',
        end: 'Everyone has stopped shouting. They are hanging up lanterns for a party, and they want you to pick the music.',
      },
      exits: ['whispering-woods', 'stone-bridge', 'old-library'],
    },
    {
      id: 'whispering-woods',
      name: 'the Whispering Woods',
      emoji: '🌲',
      lore: {
        beginning: 'The trees whisper to each other as you pass. Most of it is gossip about squirrels.',
        middle: 'The trees have gone quiet. One of them is holding its breath, and its leaves are turning pink.',
        end: 'The trees have agreed to tell you their best secret: they move one step to the left every night.',
      },
      exits: ['castle-market', 'glass-lake', 'windy-cliffs'],
    },
    {
      id: 'stone-bridge',
      name: 'the Stone Bridge',
      emoji: '🌉',
      lore: {
        beginning: 'An old bridge crosses a slow green river. Somebody has knitted a scarf for every post.',
        middle: 'One scarf is missing, and wet footprints go from its post down to the water.',
        end: 'A shy river troll is wearing the scarf. It only wanted to match the bridge.',
      },
      exits: ['castle-market', 'glass-lake'],
    },
    {
      id: 'glass-lake',
      name: 'the Glass Lake',
      emoji: '💧',
      lore: {
        beginning: 'The lake is so still that the clouds stop to look at themselves in it.',
        middle: 'Your reflection waves at you one moment too late. It seems to be pointing at something behind you.',
        end: 'Your reflection bows. It was practising all along, and it would like to know how it did.',
      },
      exits: ['whispering-woods', 'stone-bridge', 'windy-cliffs'],
    },
    {
      id: 'windy-cliffs',
      name: 'the Windy Cliffs',
      emoji: '🪁',
      lore: {
        beginning: 'The wind here collects hats. Dozens of them spin slowly in the air, just out of reach.',
        middle: 'The wind has started to bring things back, but always to the wrong person.',
        end: 'The wind drops the last hat gently on your head. It fits, and the air goes still and sweet.',
      },
      exits: ['whispering-woods', 'glass-lake', 'old-library'],
    },
    {
      id: 'old-library',
      name: 'the Old Library',
      emoji: '📚',
      lore: {
        beginning: 'The books here like to choose their own readers. One has already hopped into your satchel.',
        middle: 'A whole shelf has turned to face the wall. The books are sulking, and will not say why.',
        end: 'The books turn round again, one by one. They only wanted someone to read them a story for a change.',
      },
      exits: ['castle-market', 'windy-cliffs'],
    },
  ],
  characters: [
    {
      id: 'moss',
      name: 'Moss the hedgehog',
      voice: 'quick, polite and easily delighted',
      home: 'whispering-woods',
      lore: {
        beginning: 'I collect lost buttons, and I give every one of them a name.',
        middle: 'I am looking for one special button. Please do not ask me why. Well, you can ask.',
        end: 'It is the button from the coat my grandmother made me. Now that I have it, I can be warm all winter.',
      },
    },
    {
      id: 'dame-pickle',
      name: 'Dame Pickle the goose',
      voice: 'very grand, as if she owns the kingdom',
      home: 'castle-market',
      lore: {
        beginning: 'I am the oldest guard in this castle, and I have never once lost a fight with a cabbage.',
        middle: 'I have lost my voice for giving orders. It went up at the end, like a question, and it has stayed there?',
        end: 'It turns out people help faster when I ask nicely. Do not tell the other geese.',
      },
    },
    {
      id: 'brindle',
      name: 'Brindle the river troll',
      voice: 'slow, deep and shy',
      home: 'stone-bridge',
      lore: {
        beginning: 'I look after the bridge. I do not charge a toll, but I do like a nice leaf.',
        middle: 'I have learned to knit, but I only know how to make scarves. I have made forty.',
        end: 'I have made you a scarf. It is a bit long. You can share it with a friend.',
      },
    },
    {
      id: 'ripple',
      name: 'Ripple the frog',
      voice: 'cheerful, and speaks in little rhymes',
      home: 'glass-lake',
      lore: {
        beginning: 'I sing at noon, I sing at night. I never get the high notes right!',
        middle: 'My song has lost its final line. I wish that I could borrow thine.',
        end: 'The final line was plain to see: you sing it best in company!',
      },
    },
    {
      id: 'gust',
      name: 'Gust the little dragon',
      voice: 'excited, and always out of breath',
      home: 'windy-cliffs',
      lore: {
        beginning: 'I can fly! I can fly nearly as high as that bush!',
        middle: 'I told my cousins I can breathe fire. So far it is just warm air and a bit of toast smell.',
        end: 'I lit a candle! A very small candle! Everyone clapped!',
      },
    },
    {
      id: 'page',
      name: 'Page the librarian',
      voice: 'whispers everything, even surprises',
      home: 'old-library',
      lore: {
        beginning: 'Welcome. Please keep your voice low. The dictionaries are asleep.',
        middle: 'One book has been out for a hundred years. The fine is now eleven thousand biscuits.',
        end: 'The book came home by itself last night. It said it had seen the sea.',
      },
    },
  ],
  oddities: [
    { id: 'humming-bell', text: 'a small brass bell that hums when nobody looks at it', action: 'Check the humming bell.', result: 'The bell stops, then hums a little louder.' },
    { id: 'tiny-ladder', text: 'a ladder the size of a spoon leaning on a wall', action: 'Look at the tiny ladder.', result: 'At the top you find a tiny flag that says "Well done".' },
    { id: 'upside-rain', text: 'a patch of rain that falls upwards', action: 'Step into the upside-down rain.', result: 'Your socks get wet first, then your chin.' },
    { id: 'sleepy-signpost', text: 'a signpost that is snoring', action: 'Tap the snoring signpost.', result: 'It yawns, points at you, and goes back to sleep.' },
    { id: 'glitter-trail', text: 'a trail of silver glitter that goes round in a circle', action: 'Follow the silver glitter.', result: 'It leads you right back to where you started, only now you are sparkling.' },
    { id: 'lost-kite', text: 'a kite with a letter tied to its tail', action: 'Catch the kite and read the letter.', result: 'The letter says: "If found, please fly me."' },
    { id: 'polite-door', text: 'a door standing on its own, with nothing behind it', action: 'Knock on the lonely door.', result: 'A voice says, "Not today, thank you," very kindly.' },
    { id: 'warm-stone', text: 'a round stone that is as warm as fresh bread', action: 'Pick up the warm stone.', result: 'It purrs once and settles into your hand.' },
  ],
};
