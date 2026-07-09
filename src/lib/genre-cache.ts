"use client";

const cache = new Map<string, string[]>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeToGenreCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTrackGenres(artistIds: string[]): string[] {
  const genres = new Set<string>();
  for (const id of artistIds) {
    const cached = cache.get(id);
    if (cached) {
      for (const genre of cached) {
        genres.add(genre);
      }
    }
  }
  return [...genres];
}

export function hasUncachedArtists(artistIds: string[]): boolean {
  const unique = [...new Set(artistIds.filter(Boolean))];
  return unique.some((id) => !cache.has(id));
}

function getUncachedArtistIds(artistIds: string[]): string[] {
  return [...new Set(artistIds.filter((id) => id && !cache.has(id)))];
}

export function setArtistGenres(artistGenres: Record<string, string[]>): void {
  for (const [id, genres] of Object.entries(artistGenres)) {
    cache.set(id, genres);
  }
  notify();
}

export async function prefetchArtistGenres(artistIds: string[]): Promise<void> {
  const uncached = getUncachedArtistIds(artistIds);
  if (uncached.length === 0) return;

  for (let i = 0; i < uncached.length; i += 50) {
    const chunk = uncached.slice(i, i + 50);
    const params = new URLSearchParams({ artistIds: chunk.join(",") });
    const response = await fetch(`/api/spotify/track-genres?${params}`);
    if (!response.ok) continue;

    const data = (await response.json()) as { artistGenres?: Record<string, string[]> };
    if (data.artistGenres) {
      setArtistGenres(data.artistGenres);
    }
  }
}

export function collectArtistIds(tracks: { artistIds: string[] }[]): string[] {
  return tracks.flatMap((track) => track.artistIds);
}
