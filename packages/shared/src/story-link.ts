/**
 * Shareable story links. The query string is what players share, so it is also
 * what a link is read back from; links shared before modes existed said
 * `story=spelling` and still open the spelling stories.
 */
import { isGenreId, type GenreId } from './genres';
import { isSpellingGenreId, type SpellingGenreId } from './spelling-story';

export type StoryMode = 'letters' | 'spelling';

/** A shared story link: the mode, and the genre when one was picked. */
export type StoryLink =
  | { mode: 'letters'; genre: GenreId | null }
  | { mode: 'spelling'; genre: SpellingGenreId | null };

/** Read a shared link's query params back into a story link. */
export function parseStoryLink(params: {
  mode?: unknown;
  genre?: unknown;
  story?: unknown;
}): StoryLink {
  const spelling =
    params.mode === 'spelling' || (params.mode === undefined && params.story === 'spelling');
  const genre = params.genre;
  if (spelling) {
    return { mode: 'spelling', genre: isSpellingGenreId(genre) ? genre : null };
  }
  return { mode: 'letters', genre: isGenreId(genre) ? genre : null };
}

/** The href to share for a mode, with the genre when one was picked. */
export function storyHref(mode: StoryMode, genre?: GenreId | SpellingGenreId | null): string {
  const params = new URLSearchParams({ mode });
  if (genre) params.set('genre', genre);
  return `/story?${params.toString()}`;
}
