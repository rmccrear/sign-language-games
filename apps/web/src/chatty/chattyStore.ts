import { validateScene } from '@sign-language-games/shared';
import {
  normalizeChattyState,
  planTurn,
  type ChattyMove,
  type ChattyScene,
  type ChattyState,
} from '@sign-language-games/shared/chatty';

const STORAGE_KEY = 'slg.chatty.v1';

type WorldId = ChattyState['world'];
const WORLD_IDS: readonly WorldId[] = ['fantasy', 'space'];

export type SavedChatty = {
  state: ChattyState;
  scene: ChattyScene | null;
};

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isChattyMove(value: unknown): value is ChattyMove {
  return value === 'plot' || value === 'chat' || value === 'explore' || value === 'travel';
}

function readAll(): Partial<Record<WorldId, unknown>> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? (parsed as Partial<Record<WorldId, unknown>>) : {};
  } catch {
    return {};
  }
}

function normalizeChattyStateSafe(value: unknown): ChattyState | null {
  try {
    return normalizeChattyState(value);
  } catch {
    return null;
  }
}

function validateSceneForState(value: unknown, state: ChattyState): ChattyScene | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string') return null;

  let ok = false;
  try {
    ok = validateScene(value as unknown as ChattyScene).ok;
  } catch {
    return null;
  }
  if (!ok) return null;

  if (!Array.isArray(value.choices)) return null;
  for (const choice of value.choices) {
    if (!isRecord(choice)) return null;
    if (typeof choice.result !== 'string') return null;
    if (!isChattyMove(choice.move)) return null;
  }

  if (!Array.isArray(value.remember)) return null;
  if (value.source !== 'live' && value.source !== 'ready') return null;

  if (state.beat < 4) {
    try {
      if (value.id !== planTurn(state).id) return null;
    } catch {
      return null;
    }
  }

  return value as unknown as ChattyScene;
}

function loadFromAll(
  all: Partial<Record<WorldId, unknown>>,
  world: WorldId,
): SavedChatty | null {
  const raw = all[world];
  if (!isRecord(raw)) return null;

  const state = normalizeChattyStateSafe(raw.state);
  if (!state) return null;
  if (state.world !== world) return null;

  const scene = validateSceneForState(raw.scene, state);
  return { state, scene };
}

/** The saved game for this world, or null when there is none or it is unusable. */
export function loadChatty(world: WorldId): SavedChatty | null {
  return loadFromAll(readAll(), world);
}

export function saveChatty(saved: SavedChatty): void {
  try {
    if (typeof localStorage === 'undefined') return;

    const existing = readAll();
    const next: Partial<Record<WorldId, SavedChatty>> = {};

    for (const world of WORLD_IDS) {
      if (world === saved.state.world) continue;
      const other = loadFromAll(existing, world);
      if (other) next[world] = other;
    }

    next[saved.state.world] = saved;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or unavailable: the game simply plays on without saving.
  }
}
