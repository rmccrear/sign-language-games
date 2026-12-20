import { describe, expect, test } from 'bun:test';
import { CAMERA_ASPECT, asCameraSees, toFrame, trueShape } from './camera';
import { scoreLetter } from './classify';
import { MATCH_THRESHOLD, STILL_LETTERS, type HandLandmarks, type Landmark } from './hand';
import { makeHand } from './hand-fixtures';

/**
 * The inverse of toFrame: a hand in the crop the player sees -> the same hand
 * in the full video frame. Used to place a fixture inside a 480x640 or
 * 1280x720 video the way the camera would report it.
 */
function fromFrame(hand: HandLandmarks, width: number, height: number): Landmark[] {
  const aspect = width / height;
  if (aspect < CAMERA_ASPECT_SAFE()) {
    // Tall video: full width is shown, only y is offset and scaled.
    const visible = width / CAMERA_ASPECT;
    const hiddenTop = (height - visible) / 2;
    return hand.map((p) => ({
      x: p.x,
      y: (p.y * visible + hiddenTop) / height,
      z: p.z,
    }));
  }
  if (aspect > CAMERA_ASPECT) {
    // Wide video: full height is shown, x is offset and scaled, and z follows
    // the width's scale.
    const visible = height * CAMERA_ASPECT;
    const hiddenLeft = (width - visible) / 2;
    return hand.map((p) => ({
      x: (p.x * visible + hiddenLeft) / width,
      y: p.y,
      z: (p.z * visible) / width,
    }));
  }
  return hand.map((p) => ({ x: p.x, y: p.y, z: p.z }));
}

/** Local alias so the aspect test reads the same way as in camera.ts. */
function CAMERA_ASPECT_SAFE(): number {
  return CAMERA_ASPECT;
}

describe('trueShape and asCameraSees', () => {
  test('the round trip returns the fixture', () => {
    for (const letter of STILL_LETTERS) {
      const hand = makeHand(letter);
      const back = trueShape(asCameraSees(hand));
      expect(back.length).toBe(hand.length);
      back.forEach((point, i) => {
        const original = hand[i];
        if (!original) throw new Error(`Hand is missing landmark ${i}`);
        expect(point.x).toBeCloseTo(original.x, 10);
        expect(point.y).toBeCloseTo(original.y, 10);
        expect(point.z).toBeCloseTo(original.z, 10);
      });
    }
  });

  test('a 4:3 camera stretches y by the aspect and trueShape undoes it', () => {
    const hand = makeHand('O');
    const seen = asCameraSees(hand);
    hand.forEach((original, i) => {
      const squashed = seen[i];
      if (!squashed) throw new Error(`Hand is missing landmark ${i}`);
      // Only y changes: x and z already use the width's scale.
      expect(squashed.x).toBeCloseTo(original.x, 12);
      expect(squashed.y).toBeCloseTo(original.y * CAMERA_ASPECT, 12);
      expect(squashed.z).toBeCloseTo(original.z, 12);
    });
  });
});

describe('the 4:3 squash bug', () => {
  test('Y upright only scores right after trueShape', () => {
    const hand = makeHand('Y');
    const asSeen = asCameraSees(hand);
    // This is what a player signing Y on a 4:3 webcam looked like before the
    // fix: the vertical spread of the pinky and thumb was stretched by 4/3.
    expect(scoreLetter(asSeen, 'Y').score).toBeLessThan(MATCH_THRESHOLD);
    expect(scoreLetter(trueShape(asSeen), 'Y').score).toBeGreaterThanOrEqual(MATCH_THRESHOLD);
  });
});

describe('the same handshape scores the same at any tilt once the squash is undone', () => {
  const angles = [-30, -15, 0, 15, 30];

  for (const letter of STILL_LETTERS) {
    test(`${letter} keeps its score`, () => {
      for (const rotateDeg of angles) {
        const hand = makeHand(letter, { rotateDeg });
        // A tilted hand in a 4:3 picture -> what the camera reports -> back to
        // true proportions: the rules must see the same handshape as the
        // fixture.
        const restored = trueShape(asCameraSees(hand));
        expect(scoreLetter(restored, letter).score).toBeCloseTo(
          scoreLetter(hand, letter).score,
          5,
        );
      }
    });
  }
});

describe('toFrame', () => {
  test('640x480 is the 4:3 frame already, so nothing changes', () => {
    const hand = makeHand('B');
    const out = toFrame(hand, 640, 480);
    expect(out.length).toBe(hand.length);
    out.forEach((point, i) => {
      const original = hand[i];
      if (!original) throw new Error(`Hand is missing landmark ${i}`);
      expect(point.x).toBeCloseTo(original.x, 12);
      expect(point.y).toBeCloseTo(original.y, 12);
      expect(point.z).toBeCloseTo(original.z, 12);
    });
  });

  test('non-positive sizes return the points unchanged', () => {
    const hand = makeHand('B');
    expect(toFrame(hand, 0, 480)).toEqual(hand);
    expect(toFrame(hand, 640, 0)).toEqual(hand);
    expect(toFrame(hand, -640, -480)).toEqual(hand);
  });

  for (const [width, height] of [[480, 640], [1280, 720]] as const) {
    test(`the centre of a ${width}x${height} video stays the centre`, () => {
      // Put the wrist exactly in the middle of the video.
      const hand = makeHand('O', { translate: { x: 0, y: -0.3 } });
      const out = toFrame(hand, width, height);
      const wrist = out[0];
      if (!wrist) throw new Error('Hand is missing the wrist');
      expect(wrist.x).toBeCloseTo(0.5, 10);
      expect(wrist.y).toBeCloseTo(0.5, 10);
    });

    test(`a hand in a ${width}x${height} video scores the same as the fixture`, () => {
      for (const letter of STILL_LETTERS) {
        const fixture = makeHand(letter);
        // Where the camera reports the fixture's hand inside this video: the
        // crop is the 4:3 frame the player sees, so the frame's numbers are
        // asCameraSees(fixture).
        const inVideo = fromFrame(asCameraSees(fixture), width, height);
        const seen = trueShape(toFrame(inVideo, width, height));
        expect(scoreLetter(seen, letter).score).toBeCloseTo(
          scoreLetter(fixture, letter).score,
          5,
        );
      }
    });
  }
});
