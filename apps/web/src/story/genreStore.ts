import { isGenreId, type GenreId } from '@sign-language-games/shared';
import { readStorage, writeStorage } from '../lib/storage';

const STORAGE_KEY = 'slg.story-genre.v1';

/** The genre played last, or null when none was picked yet (or storage is unavailable). */
export function loadGenre(): GenreId | null {
  const raw = readStorage(STORAGE_KEY);
  return isGenreId(raw) ? raw : null;
}

/** If storage is full or unavailable, the picker simply shows again next time. */
export function saveGenre(id: GenreId): void {
  writeStorage(STORAGE_KEY, id);
}
