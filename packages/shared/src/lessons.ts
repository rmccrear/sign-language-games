import { LETTER_PACKS, type SignLetter } from './hand';

export type Lesson = {
  letter: SignLetter;
  /** One-line description of the handshape. */
  description: string;
  /** Short actionable signing tip. */
  tip: string;
  /** Common mistake to avoid. */
  mistake: string;
  /** Emoji used as a lightweight visual until we have licensed sign media. */
  emoji: string;
};

// Tips adapted from the author's earlier sign-lang-learners prototype.
export const LESSONS: readonly Lesson[] = [
  {
    letter: 'A',
    description: 'A closed fist with the thumb resting along the side.',
    tip: 'Close your fingers into a fist and keep your thumb visible along the side.',
    mistake: 'Tucking the thumb inside the fist (that is closer to S or T).',
    emoji: '✊',
  },
  {
    letter: 'B',
    description: 'A flat hand, fingers together and pointing up, thumb folded across the palm.',
    tip: 'Hold your fingers straight up together and fold the thumb across the palm.',
    mistake: 'Spreading the fingers apart.',
    emoji: '✋',
  },
  {
    letter: 'C',
    description: 'A rounded open curve, like holding a cup.',
    tip: 'Curve the hand like you are holding a cup without closing the shape.',
    mistake: 'Closing the curve so the thumb touches the fingers (that is O).',
    emoji: '🫲',
  },
  {
    letter: 'D',
    description: 'Index finger points up; the other fingers meet the thumb in a circle.',
    tip: 'Touch thumb and middle finger together while the index finger points upward.',
    mistake: 'Letting the middle finger rise with the index.',
    emoji: '☝️',
  },
  {
    letter: 'O',
    description: 'Fingertips and thumb tip meet to form a round O.',
    tip: 'Bring all your fingertips to touch your thumb tip and keep the hand round like the letter O.',
    mistake: 'Leaving a gap between the fingers and thumb (that is C).',
    emoji: '⭕',
  },
  {
    letter: 'L',
    description: 'Index finger up and thumb out to the side, making an "L" shape; other fingers curled.',
    tip: 'Point the index finger straight up and stretch the thumb out sideways while the other fingers stay curled.',
    mistake: 'Bending the index finger or tucking the thumb against the palm.',
    emoji: '👆',
  },
  {
    letter: 'I',
    description: 'Pinky finger straight up, other fingers curled, thumb folded across them.',
    tip: 'Lift only the pinky straight up and lay the thumb across the curled fingers.',
    mistake: 'Sticking the thumb out to the side (that is Y).',
    emoji: '🤟',
  },
  {
    letter: 'Y',
    description: 'Thumb and pinky stretched out, the middle three fingers curled — "hang loose".',
    tip: 'Stretch the thumb and pinky wide and curl the index, middle and ring fingers into the palm.',
    mistake: 'Letting the index finger lift up with the pinky.',
    emoji: '🤙',
  },
  {
    letter: 'F',
    description: 'Thumb and index fingertips touch in a circle; middle, ring and pinky stay straight up.',
    tip: 'Touch your thumb and index fingertips together and hold the other three fingers up, slightly apart.',
    mistake: 'Closing all the fingers into a circle (that is O).',
    emoji: '👌',
  },
  {
    letter: 'G',
    description: 'Index and thumb point sideways, parallel, like a tiny pinch held flat; other fingers curled.',
    tip: 'Hold the index and thumb straight and parallel, pointing to the side, with the other fingers curled in.',
    mistake: 'Pointing the index finger up (that is D or L).',
    emoji: '👉',
  },
  {
    letter: 'T',
    description: 'A fist with the thumb tucked between the index and middle fingers, thumb tip peeking out.',
    tip: 'Close your hand into a fist and slide the thumb between the index and middle fingers so just the tip shows.',
    mistake: 'Leaving the thumb beside the fist (that is A) or laying it across the front (that is S).',
    emoji: '🤜',
  },
  {
    letter: 'S',
    description: 'A fist with the thumb wrapped across the front of the fingers.',
    tip: 'Curl your fingers into a fist and wrap the thumb across the front, over the knuckles of the fingers.',
    mistake: 'Leaving the thumb resting beside the fist (that is A).',
    emoji: '👊',
  },
  {
    letter: 'E',
    description: 'Fingertips curled down to rest on the thumb, which is folded across the palm under them.',
    tip: 'Fold the thumb across the palm and curl the fingertips down until they rest on it.',
    mistake: 'Squeezing everything into a tight fist (that is S).',
    emoji: '🫳',
  },
  {
    letter: 'U',
    description: 'Index and middle fingers straight up and pressed together; the thumb holds the other two down.',
    tip: 'Point your index and middle fingers up, touching each other, and hold your ring finger and pinky down with your thumb.',
    mistake: 'Letting the two fingers spread apart (that is V).',
    emoji: '✌️',
  },
  {
    letter: 'H',
    description: 'The U handshape turned sideways: index and middle fingers together, pointing to the side.',
    tip: 'Press your index and middle fingers together and point them to the side, with the other fingers folded in.',
    mistake: 'Pointing the two fingers up (that is U).',
    emoji: '👈',
  },
  {
    letter: 'W',
    description: 'Index, middle and ring fingers up and spread; the thumb holds the pinky down.',
    tip: 'Spread your index, middle and ring fingers and hold your pinky down with your thumb.',
    mistake: 'Letting the pinky come up with the other three fingers.',
    emoji: '🖖',
  },
  {
    letter: 'R',
    description: 'Index and middle fingers up and crossed, like crossing your fingers for luck.',
    tip: 'Cross your middle finger over your index finger and point them up; fold the other fingers down.',
    mistake: 'Leaving the two fingers side by side (that is U).',
    emoji: '🤞',
  },
  {
    letter: 'V',
    description: 'Index and middle fingers up and spread apart in a V; the thumb holds the other two down.',
    tip: 'Spread your index and middle fingers into a V and rest your thumb on your folded ring finger.',
    mistake: 'Putting the thumb up between the two fingers (that is K).',
    emoji: '✌️',
  },
  {
    letter: 'N',
    description: 'A fist with the thumb tucked under two fingers, the index and middle.',
    tip: 'Tuck your thumb under your index and middle fingers and drape those two over it.',
    mistake: 'Draping three fingers over the thumb (that is M) or only one (that is T).',
    emoji: '✊',
  },
  {
    letter: 'K',
    description: 'Index finger up, middle finger angled forward, with the thumb between them.',
    tip: 'Start from a V, then bring your thumb up so its tip touches your middle finger.',
    mistake: 'Leaving the thumb down on the ring finger (that is V).',
    emoji: '✌️',
  },
  {
    letter: 'P',
    description: 'The K handshape tipped over, so the middle finger points down.',
    tip: 'Make a K, then bend your wrist so your index finger points out and your middle finger hangs down.',
    mistake: 'Keeping the hand upright (that is K).',
    emoji: '👇',
  },
  {
    letter: 'M',
    description: 'A fist with the thumb tucked under three fingers: index, middle and ring.',
    tip: 'Tuck your thumb across your palm, then drape your index, middle and ring fingers over it.',
    mistake: 'Draping only two fingers over the thumb (that is N).',
    emoji: '✊',
  },
  {
    letter: 'X',
    description: 'A fist with the index finger raised and bent into a hook.',
    tip: 'Make a fist, lift your index finger, and bend it like a hook.',
    mistake: 'Straightening the index finger all the way (that starts to look like D).',
    emoji: '🪝',
  },
  {
    letter: 'Q',
    description: 'The G handshape pointing down: index finger and thumb point at the floor.',
    tip: 'Make a G, then bend your wrist so your index finger and thumb both point down.',
    mistake: 'Pointing to the side (that is G).',
    emoji: '👇',
  },
  {
    letter: 'J',
    description: 'The I handshape, drawing a J in the air with the pinky.',
    tip: 'Make an I and hold it still for a moment. Then draw a J with your pinky: down, then hook to the side. Stop at the end.',
    mistake: 'Holding still the whole time (that is I).',
    emoji: '🪝',
  },
  {
    letter: 'Z',
    description: 'Index finger pointing, drawing a Z in the air.',
    tip: 'Point your index finger up and hold it still for a moment. Then draw a Z: across, down at a slant, and across again. Stop at the end.',
    mistake: 'Drawing too small or too fast for the camera to follow.',
    emoji: '⚡',
  },
];

export function getLesson(letter: string): Lesson | undefined {
  return LESSONS.find((l) => l.letter === letter.toUpperCase());
}

/** Lessons for the letters of a pack, in pack order. Unknown packs give []. */
export function lessonsInPack(pack: number): readonly Lesson[] {
  const letters = LETTER_PACKS[pack];
  if (!letters) return [];
  const out: Lesson[] = [];
  for (const letter of letters) {
    const lesson = LESSONS.find((l) => l.letter === letter);
    if (lesson) out.push(lesson);
  }
  return out;
}
