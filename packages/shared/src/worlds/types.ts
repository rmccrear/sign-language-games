/**
 * Story material for Chatty Stories. Places and characters are written in the
 * same three parts as a plot, so the game can reveal them bit by bit and the
 * story model never sees more than it needs.
 */
export type WorldId = 'fantasy' | 'space';

export const STORY_PARTS = ['beginning', 'middle', 'end'] as const;
export type StoryPart = (typeof STORY_PARTS)[number];

/** What is known in each part of a plot: first impressions, a hitch, the truth. */
export type InThreeParts = Readonly<Record<StoryPart, string>>;

export interface WorldPlace {
  id: string;
  /** Reads well after "to", as in "to the Glass Lake". */
  name: string;
  emoji: string;
  lore: InThreeParts;
  /** Ids of the places the player can travel to from here. */
  exits: readonly string[];
}

export interface WorldCharacter {
  id: string;
  /** Reads well at the start of a sentence and after "with". */
  name: string;
  /** How they talk, for the story model. */
  voice: string;
  /** The place where the player meets them. */
  home: string;
  /** What they say about themselves, in their own words. */
  lore: InThreeParts;
}

/** Something odd to look into. `action` and `result` are used when no model is available. */
export interface WorldOddity {
  id: string;
  text: string;
  action: string;
  result: string;
}

export interface WorldPack {
  id: WorldId;
  title: string;
  emoji: string;
  blurb: string;
  /** Always sent to the story model: setting, tone and the player's job. */
  core: string;
  startPlace: string;
  places: readonly WorldPlace[];
  characters: readonly WorldCharacter[];
  oddities: readonly WorldOddity[];
}
