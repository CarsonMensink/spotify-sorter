import type { Playlist } from "@/lib/types";

function scorePlaylistMatch(playlist: Playlist, genres: string[]): number {
  const name = playlist.name.toLowerCase();
  const tokens = new Set(playlist.nameTokens);
  let score = 0;

  for (const genre of genres) {
    const normalized = genre.toLowerCase();
    if (name.includes(normalized)) {
      score += 10;
      continue;
    }

    for (const word of normalized.split(/[\s-]+/)) {
      if (word.length > 3 && (name.includes(word) || tokens.has(word))) {
        score += 3;
      }
    }
  }

  return score;
}

export function recommendPlaylists(
  genres: string[],
  playlists: Playlist[],
  options?: { excludeIds?: string[]; limit?: number },
): Playlist[] {
  const exclude = new Set(options?.excludeIds ?? []);
  const limit = options?.limit ?? 4;

  if (genres.length === 0) return [];

  return playlists
    .filter((playlist) => !exclude.has(playlist.id))
    .map((playlist) => ({
      playlist,
      score: scorePlaylistMatch(playlist, genres),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ playlist }) => playlist);
}
