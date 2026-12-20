/**
 * Camera geometry: MediaPipe landmarks are fractions of the picture's WIDTH
 * (x, and z, which uses the width's scale) and HEIGHT (y).
 *
 * Why this matters: in a 4:3 picture the height is only 3/4 of the width, so
 * the same physical distance is a 4/3 larger fraction in y than in x. The
 * letter rules in classify.ts were tuned on square pictures, so a handshape
 * measured straight off a 4:3 camera looks squashed in y and scores wrong
 * (Y upright was the reported case). trueShape undoes that squash once, at
 * the edge of the app, and everything downstream works in true proportions.
 */
import type { HandLandmarks, Landmark } from './hand';

/** Width / height of the picture players see, and of the landmarks passed around the app. */
export const CAMERA_ASPECT = 4 / 3;

/** Landmarks of a 4:3 picture -> true proportions (what scoreLetter and friends need): y / CAMERA_ASPECT, x and z unchanged. */
export function trueShape(hand: HandLandmarks): Landmark[] {
  // Only y is wrong: x already is a fraction of the width, and z is expressed
  // on the width's scale too, so both are already in square-picture units.
  return hand.map((p) => ({ x: p.x, y: p.y / CAMERA_ASPECT, z: p.z }));
}

/** The inverse: a true-proportion hand (the fixtures) as a 4:3 camera would report it: y * CAMERA_ASPECT. */
export function asCameraSees(hand: HandLandmarks): Landmark[] {
  // The same squash a 4:3 camera applies: a vertical distance is a 4/3 larger
  // fraction of the height than of the width.
  return hand.map((p) => ({ x: p.x, y: p.y * CAMERA_ASPECT, z: p.z }));
}

/**
 * Landmarks of a width x height video -> landmarks of the centred 4:3 crop the player sees (CSS object-fit: cover).
 * Phones held upright give a tall video. 640x480 returns equal values. Non-positive sizes return the points unchanged.
 * Taller than 4:3: visible height = width / CAMERA_ASPECT; y = (y*height - (height-visible)/2) / visible.
 * Wider than 4:3: visible width = height * CAMERA_ASPECT; x likewise, and z = z * width / visible.
 */
export function toFrame(hand: HandLandmarks, width: number, height: number): Landmark[] {
  if (!(width > 0) || !(height > 0)) {
    // Before the camera reports a size there is no crop to apply; keep the
    // points as they are rather than dividing by zero.
    return hand.map((p) => ({ x: p.x, y: p.y, z: p.z }));
  }
  const aspect = width / height;
  if (aspect < CAMERA_ASPECT) {
    // Taller than 4:3 (a phone held upright): object-fit: cover keeps the full
    // width and cuts the top and bottom, so the visible height in pixels is
    // width / CAMERA_ASPECT. y counts from the top of the VIDEO, so go to
    // video pixels, drop the hidden top band, then divide by what is visible.
    // x needs nothing: the whole width is on screen.
    const visible = width / CAMERA_ASPECT;
    const hiddenTop = (height - visible) / 2;
    return hand.map((p) => ({
      x: p.x,
      y: (p.y * height - hiddenTop) / visible,
      z: p.z,
    }));
  }
  if (aspect > CAMERA_ASPECT) {
    // Wider than 4:3: the full height is kept and the sides are cut, so the
    // visible width is height * CAMERA_ASPECT. z uses the width's scale, so it
    // has to shrink with the crop too.
    const visible = height * CAMERA_ASPECT;
    const hiddenLeft = (width - visible) / 2;
    return hand.map((p) => ({
      x: (p.x * width - hiddenLeft) / visible,
      y: p.y,
      z: (p.z * width) / visible,
    }));
  }
  // Exactly 4:3 (e.g. 640x480): the whole picture is already the frame.
  return hand.map((p) => ({ x: p.x, y: p.y, z: p.z }));
}
