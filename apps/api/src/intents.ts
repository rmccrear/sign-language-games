/**
 * The actions a story's choices may perform, each with a prompt line giving its
 * meaning and an example. A scene's four choices must use four different ones.
 */
export type CategorySet = Readonly<Record<string, string>>;

/** Everyday conversations, such as ordering at the cafe. */
export const CONVERSATION_CATEGORIES: CategorySet = {
  greet: `open the conversation with a hello or an attention-getter. Example: "Hello! Good to see you."`,
  'request-item': `ask for a specific thing such as a drink, food or a ticket. Example: "Could I order a coffee, please?"`,
  'ask-information': `ask a question to get a fact you do not know yet. Example: "Which way is north from here?"`,
  'express-feeling': `say how you feel right now. Example: "I am really hungry and a bit tired."`,
  'offer-help': `offer to do something for someone else. Example: "Do you need help with that bag?"`,
  'make-plan': `suggest or agree on what to do next. Example: "Let's meet at the ticket gate in ten minutes."`,
  'thank-or-compliment': `thank someone or say something nice about them. Example: "Thank you, that is very kind."`,
  'decline-or-leave': `say no politely or end the conversation. Example: "No thank you, I have to go now - goodbye."`,
};

/** Adventures, where a choice is something you do rather than something you say. */
export const ADVENTURE_CATEGORIES: CategorySet = {
  talk: `speak to a character or ask them something. Example: "Ask the owl who lives here."`,
  investigate: `look closer, search, or follow a clue. Example: "Follow the trail of glitter."`,
  'use-item': `use, give or pick up an object. Example: "Light the lantern."`,
  'be-bold': `do the brave, direct thing. Example: "Push the heavy door open."`,
  'hide-or-escape': `get out of sight or get away. Example: "Duck behind the barrel."`,
  'help-someone': `do something kind for a character. Example: "Untangle the kitten from the net."`,
  'be-clever': `use a trick, a joke, a story or a game. Example: "Challenge the troll to a riddle."`,
  'wait-or-rest': `stay put, watch, or take a break. Example: "Sit down and listen to the music."`,
};

function normalizeCategory(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

/**
 * Deterministically checks that every choice declares a valid intent category
 * and that no two choices share the same category.
 */
export function checkIntentDiversity(
  choices: { id: string; category?: unknown; text?: string }[],
  categories: CategorySet,
): { ok: true } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const expected = Object.keys(categories).join(', ');
  const idsByCategory = new Map<string, string[]>();

  choices.forEach((choice, index) => {
    const rawId = typeof choice?.id === 'string' ? choice.id.trim() : '';
    const id = rawId.length > 0 ? rawId : `#${index + 1}`;
    const category = normalizeCategory(choice?.category);

    if (category.length === 0) {
      errors.push(`choice ${id} is missing a category (expected one of ${expected})`);
      return;
    }

    if (!Object.hasOwn(categories, category)) {
      errors.push(`choice ${id} has invalid category "${category}" (expected one of ${expected})`);
      return;
    }

    const existing = idsByCategory.get(category);
    if (existing) {
      existing.push(id);
    } else {
      idsByCategory.set(category, [id]);
    }
  });

  for (const [category, ids] of idsByCategory) {
    if (ids.length > 1) {
      errors.push(`${ids.join(' and ')} are both ${category}`);
    }
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

/** Short bullet list of the categories, each with a meaning and an example, for the prompt. */
export function categoryGuide(categories: CategorySet): string {
  return Object.entries(categories)
    .map(([name, meaning]) => `- ${name}: ${meaning}`)
    .join('\n');
}
