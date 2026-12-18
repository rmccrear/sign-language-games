import { isGenreId, type GenreId } from '@sign-language-games/shared';

const STORAGE_KEY = 'slg.story-genre.v1';

/** The genre played last, or null when none was picked yet (or storage is unavailable). */
export function loadGenre(): GenreId | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    return isGenreId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveGenre(id: GenreId): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Storage full or unavailable: the picker simply shows again next time.
  }
}
