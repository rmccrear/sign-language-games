import type { GenreId } from "@sign-language-games/shared";
import { ADVENTURE_CATEGORIES, CONVERSATION_CATEGORIES, type CategorySet } from "./intents";

/** What the story generator is told about a genre. Server-owned: clients only send the genre id. */
export type GenreBrief = {
  setting: string;
  goal: string;
  /** Voice and safety notes; omitted for the everyday story. */
  tone?: string;
  knownSigns: readonly string[];
  categories: CategorySet;
};

export const GENRE_BRIEFS: Record<GenreId, GenreBrief> = {
  fantasy: {
    setting: "a storybook kingdom of castles, talking animals, friendly dragons and everyday magic",
    goal: "finish a small magical quest and make a new friend along the way",
    tone: "warm, funny and full of wonder; creatures may be grumpy but never cruel",
    knownSigns: [],
    categories: ADVENTURE_CATEGORIES,
  },
  space: {
    setting: "a small spaceship exploring strange moons, odd planets and busy space stations",
    goal: "solve a surprise in space and meet whoever is behind it",
    tone: "curious, playful and a little silly; aliens and robots are more puzzling than dangerous",
    knownSigns: [],
    categories: ADVENTURE_CATEGORIES,
  },
  mystery: {
    setting: "a quirky small town where harmless things keep going missing",
    goal: "follow the clues and work out what really happened",
    tone: "clever and light-hearted; missing objects and mix-ups only, with no murder or violence",
    knownSigns: [],
    categories: ADVENTURE_CATEGORIES,
  },
  spooky: {
    setting: "a creaky old house with ghosts, bats and skeletons who turn out to be friendly",
    goal: "find out what is making the strange noises and get through the night with a smile",
    tone: "gently spooky, never frightening; every scare has a funny or kind explanation",
    knownSigns: [],
    categories: ADVENTURE_CATEGORIES,
  },
  everyday: {
    setting: "a busy station cafe",
    goal: "order something to eat and find your way around the station",
    knownSigns: ["hello", "thank you", "goodbye", "hungry", "water", "coffee", "bus", "north"],
    categories: CONVERSATION_CATEGORIES,
  },
};
