/**
 * Chatty Stories: an open-ended story in a world that a Fireworks model writes
 * as it goes. Code owns the map, the plot position and the rules; the model only
 * supplies wording. See docs/chatty-stories.md.
 *
 * CONTRACT (written by Claude; implementation in chatty.ts by Fireworks).
 */
import type { StoryChoice, StoryChoiceId } from './story';
import type { StoryPart, WorldCharacter, WorldId, WorldOddity, WorldPlace } from './worlds/types';

/**
 * plot: deals with the plot. chat: talk to the character who is here.
 * explore: look into something odd. travel: go to another place.
 */
export type ChattyMove = 'plot' | 'chat' | 'explore' | 'travel';

export interface ChattyChoice extends StoryChoice {
  move: ChattyMove;
  /** One sentence shown as soon as the choice is made, while the next scene is written. */
  result: string;
}

export interface ChattyScene {
  id: string;
  prompt: string;
  choices: ChattyChoice[];
  /** Up to two short facts the model wants remembered. */
  remember: string[];
  /** 'live' when a model wrote it, 'ready' when it was filled in from our own material. */
  source: 'live' | 'ready';
}

export interface ChattyState {
  v: 1;
  world: WorldId;
  /** Varies the picks from one game to the next; a whole number from 0 to 999999. */
  seed: number;
  /** Id of the current place. */
  place: string;
  /** Id of the current plot formula, and what its blanks are filled with. */
  plot: string;
  slots: Record<string, string>;
  /** 0 hook, 1 complication, 2 discovery, 3 climax, 4 ending. */
  beat: number;
  /**
   * True when the current scene is about the plot beat. False when the player
   * has wandered off, so the scene is about the place and who is there.
   */
  staged: boolean;
  /** Turns since the player last made a plot move. */
  away: number;
  /** Scenes played, from 0. */
  turn: number;
  /** Ids of characters the player has talked to, and of plots finished this time round. */
  met: string[];
  done: string[];
  /** Short facts to remember, oldest first. */
  facts: string[];
  /** The turn the current scene follows on from. */
  last: { prompt: string; choice: string; result: string; move: ChattyMove } | null;
}

export const CHATTY_LIMITS = {
  facts: 12,
  factLength: 90,
  lastPrompt: 500,
  lastText: 200,
  /** The plot comes to the player after this many turns away from it. */
  away: 3,
} as const;

/** One of the four choices the writer must word, in A-D order. */
export interface ChoicePlan {
  id: StoryChoiceId;
  move: ChattyMove;
  /** Shown as a tag. Different for each of the four. */
  intent: string;
  /** What this choice must be about, for the story model. */
  brief: string;
  /** Ready-written wording, used when there is no model. */
  text: string;
  result: string;
}

/** Everything needed to write one scene. The ending is never part of a plan. */
export interface TurnPlan {
  id: string;
  part: StoryPart;
  kind: 'plot' | 'wander';
  place: WorldPlace;
  destination: WorldPlace;
  character: WorldCharacter;
  oddity: WorldOddity;
  /** The chosen slice of story material, filled in and ready to send. */
  material: string[];
  /** Ready-written scene text, used when there is no model. */
  prompt: string;
  choices: ChoicePlan[];
}

/** The end of a plot: collected like any other ending, then the world carries on. */
export interface ChattyEnding {
  /** `chatty-<plot id>-<ending id>` */
  id: string;
  title: string;
  text: string;
}
