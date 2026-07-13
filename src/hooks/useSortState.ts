"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { collectArtistIds, prefetchArtistGenres } from "@/lib/genre-cache";
import {
  canRemoveFromPlaylist,
  getFilteredDestinationPlaylists,
  getFilteredPlaylists,
  promotePlaylist,
} from "@/lib/playlist-list";
import { openInSpotifyApp } from "@/lib/spotify-app";
import { removeTrackFromSourceState } from "@/lib/sort-state.mjs";
import type { Playlist, PlaylistFilters, SortFeedback, SortSourceType, Track } from "@/lib/types";

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const text = await response.text();
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!response.ok) {
    throw new Error(typeof data.error === "string" ? data.error : "Request failed");
  }

  return data as T;
}

export function useSortState() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<SortSourceType>("liked");
  const [sourcePlaylistId, setSourcePlaylistId] = useState<string | null>(null);
  const [sourcePlaylistSearch, setSourcePlaylistSearch] = useState("");
  const [sourceTracks, setSourceTracks] = useState<Track[]>([]);
  const [sourceTrackCount, setSourceTrackCount] = useState(0);
  const [trackIndex, setTrackIndex] = useState(0);
  const [skippedTrackIds, setSkippedTrackIds] = useState<Set<string>>(new Set());
  const [isPlaying, setIsPlaying] = useState(false);
  const [removeFromSource, setRemoveFromSource] = useState(true);
  const [sessionSorted, setSessionSorted] = useState(0);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [playlistFilters, setPlaylistFilters] = useState<PlaylistFilters>({
    ownedOrCollaborative: true,
    saved: true,
  });
  const [sourcePlaylistFilters, setSourcePlaylistFilters] = useState<PlaylistFilters>({
    ownedOrCollaborative: true,
    saved: true,
  });
  const [feedback, setFeedback] = useState<SortFeedback | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [sorting, setSorting] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);

  const sourcePlaylist = useMemo(
    () => playlists.find((p) => p.id === sourcePlaylistId) ?? null,
    [playlists, sourcePlaylistId],
  );

  const availableTracks = useMemo(
    () => sourceTracks.filter((track) => !skippedTrackIds.has(track.id)),
    [sourceTracks, skippedTrackIds],
  );

  const currentTrack = availableTracks[trackIndex % Math.max(availableTracks.length, 1)] ?? null;

  const filteredPlaylists = useMemo(
    () =>
      getFilteredDestinationPlaylists(
        playlists,
        playlistFilters,
        searchQuery,
        sourceType === "playlist" ? sourcePlaylistId : null,
      ),
    [playlists, playlistFilters, searchQuery, sourceType, sourcePlaylistId],
  );

  const filteredSourcePlaylists = useMemo(
    () => getFilteredPlaylists(playlists, sourcePlaylistFilters, sourcePlaylistSearch),
    [playlists, sourcePlaylistFilters, sourcePlaylistSearch],
  );

  const showFeedback = useCallback(
    (message: string, type: SortFeedback["type"] = "success") => {
      setFeedback({ message, type });
      setTimeout(() => setFeedback(null), 2500);
    },
    [],
  );

  const resetTrackPosition = useCallback(() => {
    setTrackIndex(0);
    setSkippedTrackIds(new Set());
    setIsPlaying(false);
    setSelectedPlaylistId(null);
  }, []);

  const loadLikedSource = useCallback(async () => {
    const data = await apiFetch<{ tracks: Track[]; total: number }>("/api/spotify/liked");
    setSourceTracks(data.tracks);
    setSourceTrackCount(data.total);
    resetTrackPosition();
    void prefetchArtistGenres(collectArtistIds(data.tracks));
  }, [resetTrackPosition]);

  const loadPlaylistSource = useCallback(
    async (playlistId: string) => {
      const data = await apiFetch<{ tracks: Track[]; total: number }>(
        `/api/spotify/playlist-tracks?playlistId=${encodeURIComponent(playlistId)}`,
      );
      setSourceTracks(data.tracks);
      setSourceTrackCount(data.total);
      resetTrackPosition();
      void prefetchArtistGenres(collectArtistIds(data.tracks));
    },
    [resetTrackPosition],
  );

  const loadPlaylists = useCallback(async () => {
    const data = await apiFetch<{ playlists: Playlist[] }>("/api/spotify/playlists");
    setPlaylists(data.playlists);
  }, []);

  const initialize = useCallback(async () => {
    setLoading(true);
    setAuthError(null);

    try {
      const session = await apiFetch<{
        authenticated: boolean;
        displayName?: string;
      }>("/api/auth/session");

      if (!session.authenticated) {
        setAuthError("Not authenticated");
        return;
      }

      setDisplayName(session.displayName ?? null);
      await Promise.all([loadLikedSource(), loadPlaylists()]);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [loadLikedSource, loadPlaylists]);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  const handleSourceTypeChange = useCallback(
    async (type: SortSourceType) => {
      setSourceType(type);
      setSourcePlaylistId(null);
      setSourcePlaylistSearch("");

      if (type === "liked") {
        try {
          await loadLikedSource();
        } catch (error) {
          showFeedback(
            error instanceof Error ? error.message : "Failed to load liked songs",
            "error",
          );
        }
      } else {
        setSourceTracks([]);
        setSourceTrackCount(0);
        resetTrackPosition();
      }
    },
    [loadLikedSource, resetTrackPosition, showFeedback],
  );

  const handleSourcePlaylistSelect = useCallback(
    async (playlistId: string) => {
      const playlist = playlists.find((p) => p.id === playlistId);
      if (!playlist) return;

      try {
        setSourcePlaylistId(playlistId);
        setSourcePlaylistSearch("");
        await loadPlaylistSource(playlistId);
        showFeedback(`Sorting from "${playlist.name}"`, "info");
      } catch (error) {
        showFeedback(
          error instanceof Error ? error.message : "Failed to load playlist tracks",
          "error",
        );
      }
    },
    [playlists, loadPlaylistSource, showFeedback],
  );

  const handlePlay = useCallback(async () => {
    if (!currentTrack) return;

    if (isPlaying) {
      try {
        await apiFetch("/api/spotify/play", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "pause" }),
        });
        setIsPlaying(false);
      } catch {
        setIsPlaying(false);
      }
      return;
    }

    try {
      const result = await apiFetch<{ ok: boolean; reason?: string }>("/api/spotify/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "play", trackUri: currentTrack.uri }),
      });

      if (result.ok) {
        setIsPlaying(true);
        showFeedback("Playing in Spotify", "info");
        return;
      }

      if (result.reason === "no_device") {
        openInSpotifyApp(currentTrack.id);
        setIsPlaying(true);
        showFeedback("Opened in Spotify app — start playback there", "info");
        return;
      }
    } catch {
      // Fall through to app URI below.
    }

    openInSpotifyApp(currentTrack.id);
    setIsPlaying(true);
    showFeedback("Opened in Spotify app", "info");
  }, [currentTrack, isPlaying, showFeedback]);

  const handleSkip = useCallback(async () => {
    if (!currentTrack) return;

    setSkippedTrackIds((prev) => new Set(prev).add(currentTrack.id));
    setTrackIndex((index) => index + 1);
    setIsPlaying(false);
    setSelectedPlaylistId(null);

    showFeedback("Skipped song", "info");
  }, [currentTrack, showFeedback]);

  const handleRemoveFromSource = useCallback(async () => {
    if (!currentTrack || sorting) return;

    if (
      sourceType === "playlist" &&
      (!sourcePlaylistId || !canRemoveFromPlaylist(sourcePlaylist))
    ) {
      return;
    }

    const removedTrackId = currentTrack.id;
    const isLikedSource = sourceType === "liked";

    setSorting(true);
    try {
      await apiFetch("/api/spotify/sort", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isLikedSource
            ? { action: "discard-liked", trackUri: currentTrack.uri }
            : {
                action: "discard-playlist",
                sourcePlaylistId,
                trackUri: currentTrack.uri,
              },
        ),
      });

      setSourceTracks((tracks) => removeTrackFromSourceState(tracks, removedTrackId, 0).tracks);
      setSourceTrackCount((count) =>
        removeTrackFromSourceState([], removedTrackId, count).sourceTrackCount,
      );
      setTrackIndex(0);
      setIsPlaying(false);
      setSelectedPlaylistId(null);
      if (!isLikedSource && sourcePlaylistId) {
        setPlaylists((playlists) =>
          playlists.map((playlist) =>
            playlist.id === sourcePlaylistId
              ? { ...playlist, trackCount: Math.max(0, playlist.trackCount - 1) }
              : playlist,
          ),
        );
      }
      showFeedback(
        isLikedSource ? "Removed from liked songs" : "Removed from this playlist",
        "info",
      );
    } catch (error) {
      showFeedback(
        error instanceof Error
          ? error.message
          : isLikedSource
            ? "Failed to remove from liked songs"
            : "Failed to remove from this playlist",
        "error",
      );
    } finally {
      setSorting(false);
    }
  }, [currentTrack, sorting, sourceType, sourcePlaylistId, sourcePlaylist, showFeedback]);

  const refreshSourceData = useCallback(async () => {
    if (sourceType === "liked") {
      const data = await apiFetch<{ tracks: Track[]; total: number }>("/api/spotify/liked");
      setSourceTracks(data.tracks);
      setSourceTrackCount(data.total);
      return;
    }

    if (sourcePlaylistId) {
      const data = await apiFetch<{ tracks: Track[]; total: number }>(
        `/api/spotify/playlist-tracks?playlistId=${encodeURIComponent(sourcePlaylistId)}`,
      );
      setSourceTracks(data.tracks);
      setSourceTrackCount(data.total);
    }
  }, [sourceType, sourcePlaylistId]);

  const handleSort = useCallback(
    async (playlistId: string, playlistName: string) => {
      if (!currentTrack || sorting) return;

      const sortedTrackId = currentTrack.id;

      setSelectedPlaylistId(playlistId);
      setSorting(true);

      try {
        await apiFetch("/api/spotify/sort", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "sort",
            trackId: currentTrack.id,
            trackUri: currentTrack.uri,
            playlistId,
            removeFromSource,
            sourceType,
            sourcePlaylistId,
          }),
        });

        setSessionSorted((count) => count + 1);
        setPlaylists((prev) =>
          promotePlaylist(
            prev.map((playlist) =>
              playlist.id === playlistId
                ? { ...playlist, trackCount: playlist.trackCount + 1 }
                : playlist,
            ),
            playlistId,
          ),
        );

        if (removeFromSource) {
          setSourceTracks((tracks) =>
            removeTrackFromSourceState(tracks, sortedTrackId, 0).tracks,
          );
          setSourceTrackCount((count) =>
            removeTrackFromSourceState([], sortedTrackId, count).sourceTrackCount,
          );
          if (sourceType === "playlist" && sourcePlaylistId) {
            setPlaylists((prev) =>
              prev.map((playlist) =>
                playlist.id === sourcePlaylistId
                  ? { ...playlist, trackCount: Math.max(0, playlist.trackCount - 1) }
                  : playlist,
              ),
            );
          }
        } else {
          setSkippedTrackIds((prev) => new Set(prev).add(sortedTrackId));
          setTrackIndex((index) => index + 1);
        }

        setIsPlaying(false);
        setSelectedPlaylistId(null);
        showFeedback(`Sorted into "${playlistName}"`);

        if (removeFromSource) {
          void refreshSourceData().catch(() => {
            // Sort already succeeded; keep optimistic local state if refresh fails.
          });
        }
      } catch (error) {
        setSelectedPlaylistId(null);
        showFeedback(error instanceof Error ? error.message : "Failed to sort track", "error");
      } finally {
        setSorting(false);
      }
    },
    [
      currentTrack,
      sorting,
      removeFromSource,
      sourceType,
      sourcePlaylistId,
      showFeedback,
      refreshSourceData,
    ],
  );

  const handleCreatePlaylist = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return false;

      try {
        const data = await apiFetch<{ playlist: Playlist }>("/api/spotify/sort", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create-playlist", name: trimmed }),
        });

        setPlaylists((prev) => [data.playlist, ...prev]);
        setSearchQuery("");
        showFeedback(`Created "${trimmed}"`);
        return true;
      } catch (error) {
        showFeedback(
          error instanceof Error ? error.message : "Failed to create playlist",
          "error",
        );
        return false;
      }
    },
    [showFeedback],
  );

  const handleLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }, []);

  return {
    loading,
    authError,
    displayName,
    sourceType,
    sourcePlaylist,
    sourcePlaylistId,
    sourcePlaylistSearch,
    setSourcePlaylistSearch,
    filteredSourcePlaylists,
    sourceTrackCount,
    handleSourceTypeChange,
    handleSourcePlaylistSelect,
    currentTrack,
    isPlaying,
    removeFromSource,
    setRemoveFromSource,
    sessionSorted,
    searchQuery,
    setSearchQuery,
    playlistFilters,
    setPlaylistFilters,
    sourcePlaylistFilters,
    setSourcePlaylistFilters,
    playlists,
    filteredPlaylists,
    feedback,
    selectedPlaylistId,
    sorting,
    handlePlay,
    handleSkip,
    handleRemoveFromSource,
    handleSort,
    handleCreatePlaylist,
    handleLogout,
  };
}

export type SortState = ReturnType<typeof useSortState>;
