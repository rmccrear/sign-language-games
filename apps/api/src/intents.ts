export const INTENT_CATEGORIES = [
  'greet',
  'request-item',
  'ask-information',
  'express-feeling',
  'offer-help',
  'make-plan',
  'thank-or-compliment',
  'decline-or-leave',
] as const;

export type IntentCategory = typeof INTENT_CATEGORIES[number];

const CATEGORY_SET: ReadonlySet<string> = new Set<string>(INTENT_CATEGORIES);

const CATEGORY_LIST = INTENT_CATEGORIES.join(', ');

function normalizeCategory(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

/**
 * Deterministically checks that every choice declares a valid intent category
 * and that no two choices share the same category.
 */
export function checkIntentDiversity(
  choices: { id: string; category?: unknown; text?: string }[],
): { ok: true } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const idsByCategory = new Map<IntentCategory, string[]>();

  choices.forEach((choice, index) => {
    const rawId = typeof choice?.id === 'string' ? choice.id.trim() : '';
    const id = rawId.length > 0 ? rawId : `#${index + 1}`;
    const category = normalizeCategory(choice?.category);

    if (category.length === 0) {
      errors.push(`choice ${id} is missing a category (expected one of ${CATEGORY_LIST})`);
      return;
    }

    if (!CATEGORY_SET.has(category)) {
      errors.push(`choice ${id} has invalid category "${category}" (expected one of ${CATEGORY_LIST})`);
      return;
    }

    const known = category as IntentCategory;
    const existing = idsByCategory.get(known);
    if (existing) {
      existing.push(id);
    } else {
      idsByCategory.set(known, [id]);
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
export function categoryGuide(): string {
  return [
    `- greet: open the conversation with a hello or an attention-getter. Example: "Hello! Good to see you."`,
    `- request-item: ask for a specific thing such as a drink, food or a ticket. Example: "Could I order a coffee, please?"`,
    `- ask-information: ask a question to get a fact you do not know yet. Example: "Which way is north from here?"`,
    `- express-feeling: say how you feel right now. Example: "I am really hungry and a bit tired."`,
    `- offer-help: offer to do something for someone else. Example: "Do you need help with that bag?"`,
    `- make-plan: suggest or agree on what to do next. Example: "Let's meet at the ticket gate in ten minutes."`,
    `- thank-or-compliment: thank someone or say something nice about them. Example: "Thank you, that is very kind."`,
    `- decline-or-leave: say no politely or end the conversation. Example: "No thank you, I have to go now - goodbye."`,
  ].join('\n');
}
