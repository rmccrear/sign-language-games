import type { SignLetter } from './hand';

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
];

export function getLesson(letter: string): Lesson | undefined {
  return LESSONS.find((l) => l.letter === letter.toUpperCase());
}
