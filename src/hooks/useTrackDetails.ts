"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getTrackGenres,
  hasUncachedArtists,
  prefetchArtistGenres,
  subscribeToGenreCache,
} from "@/lib/genre-cache";
import { recommendPlaylists } from "@/lib/recommend-playlists";
import type { Playlist, Track } from "@/lib/types";

interface TrackDetails {
  genres: string[];
  recommendedPlaylists: Playlist[];
  loading: boolean;
}

function useGenreCacheVersion(): number {
  const [version, setVersion] = useState(0);

  useEffect(() => subscribeToGenreCache(() => setVersion((v) => v + 1)), []);

  return version;
}

export function useTrackDetails(
  track: Track | null,
  playlists: Playlist[],
  excludePlaylistIds: string[] = [],
): TrackDetails {
  const cacheVersion = useGenreCacheVersion();
  const artistIdsKey = track?.artistIds.join(",") ?? "";

  useEffect(() => {
    if (!track || track.artistIds.length === 0) return;
    void prefetchArtistGenres(track.artistIds);
  }, [track?.id, artistIdsKey, track]);

  const genres = useMemo(() => {
    if (!track) return [];
    return getTrackGenres(track.artistIds);
    // cacheVersion triggers recompute when prefetch fills the cache
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track?.id, artistIdsKey, cacheVersion]);

  const loading = useMemo(() => {
    if (!track || track.artistIds.length === 0) return false;
    return hasUncachedArtists(track.artistIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track?.id, artistIdsKey, cacheVersion]);

  const recommendedPlaylists = useMemo(
    () => recommendPlaylists(genres, playlists, { excludeIds: excludePlaylistIds, limit: 4 }),
    [genres, playlists, excludePlaylistIds],
  );

  return { genres, recommendedPlaylists, loading };
}
