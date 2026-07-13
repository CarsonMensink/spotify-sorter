"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { collectArtistIds, prefetchArtistGenres } from "@/lib/genre-cache";
import {
  canRemoveFromPlaylist,
  getFilteredDestinationPlaylists,
  getFilteredPlaylists,
  promotePlaylist,
} from "@/lib/playlist-list";
import { openInSpotifyApp } from "@/lib/spotify-app";
import {
  clampPlaybackPosition,
  getElapsedPlaybackPosition,
  getOptimisticPlaybackPause,
  getOptimisticPlaybackStart,
  getPlaybackPlayRequest,
} from "@/lib/playback-position";
import {
  createSourceSession,
  getCurrentSourceTrack,
  getSourceSessionKey,
  goBackInSourceSession,
  hideSourceTrack,
  removeTrackFromSourceSession,
  replaceSourceSessionTracks,
  skipSourceTrack,
  type SourceSession,
} from "@/lib/source-session";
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
  const [activeSourceSession, setActiveSourceSession] = useState<SourceSession>(() =>
    createSourceSession([], 0),
  );
  const sourceSessionCacheRef = useRef(new Map<string, SourceSession>());
  const activeSourceKeyRef = useRef<string | null>("liked");
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedPlayback, setHasStartedPlayback] = useState(false);
  const [playbackPositionMs, setPlaybackPositionMs] = useState(0);
  const playbackAnchorRef = useRef({ positionMs: 0, timestampMs: 0 });
  // Ignore late Spotify responses so rapid play/pause clicks keep the latest local intent.
  const playbackRequestIdRef = useRef(0);
  const seekingRef = useRef(false);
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

  const sourceTrackCount = activeSourceSession.sourceTrackCount;

  const sourcePlaylist = useMemo(
    () => playlists.find((p) => p.id === sourcePlaylistId) ?? null,
    [playlists, sourcePlaylistId],
  );

  const currentTrack = useMemo(
    () => getCurrentSourceTrack(activeSourceSession),
    [activeSourceSession],
  );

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

  const resetPlaybackPosition = useCallback(() => {
    playbackRequestIdRef.current += 1;
    playbackAnchorRef.current = { positionMs: 0, timestampMs: 0 };
    seekingRef.current = false;
    setHasStartedPlayback(false);
    setPlaybackPositionMs(0);
  }, []);

  const resetTrackUi = useCallback(() => {
    setIsPlaying(false);
    resetPlaybackPosition();
    setSelectedPlaylistId(null);
  }, [resetPlaybackPosition]);

  const persistActiveSourceSession = useCallback(() => {
    const sourceKey = activeSourceKeyRef.current;
    if (sourceKey) {
      sourceSessionCacheRef.current.set(sourceKey, activeSourceSession);
    }
  }, [activeSourceSession]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return;

    const updatePosition = () => {
      if (seekingRef.current) return;

      const nextPosition = getElapsedPlaybackPosition(
        playbackAnchorRef.current.positionMs,
        playbackAnchorRef.current.timestampMs,
        Date.now(),
        currentTrack.durationMs,
      );
      setPlaybackPositionMs(nextPosition);

      if (nextPosition >= currentTrack.durationMs) {
        setIsPlaying(false);
      }
    };

    updatePosition();
    const intervalId = window.setInterval(updatePosition, 250);
    return () => window.clearInterval(intervalId);
  }, [currentTrack, isPlaying]);

  const loadLikedSource = useCallback(async () => {
    const data = await apiFetch<{ tracks: Track[]; total: number }>("/api/spotify/liked");
    const sourceSession = createSourceSession(data.tracks, data.total);
    sourceSessionCacheRef.current.set("liked", sourceSession);
    activeSourceKeyRef.current = "liked";
    setActiveSourceSession(sourceSession);
    resetTrackUi();
    void prefetchArtistGenres(collectArtistIds(data.tracks));
  }, [resetTrackUi]);

  const loadPlaylistSource = useCallback(
    async (playlistId: string) => {
      const data = await apiFetch<{ tracks: Track[]; total: number }>(
        `/api/spotify/playlist-tracks?playlistId=${encodeURIComponent(playlistId)}`,
      );
      const sourceSession = createSourceSession(data.tracks, data.total);
      const sourceKey = getSourceSessionKey("playlist", playlistId)!;
      sourceSessionCacheRef.current.set(sourceKey, sourceSession);
      activeSourceKeyRef.current = sourceKey;
      setActiveSourceSession(sourceSession);
      resetTrackUi();
      void prefetchArtistGenres(collectArtistIds(data.tracks));
    },
    [resetTrackUi],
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
      if (type === "liked" && sourceType === "liked") return;

      persistActiveSourceSession();
      setSourceType(type);
      setSourcePlaylistId(null);
      setSourcePlaylistSearch("");

      if (type === "liked") {
        activeSourceKeyRef.current = "liked";
        const cachedSession = sourceSessionCacheRef.current.get("liked");
        if (cachedSession) {
          setActiveSourceSession(cachedSession);
          resetTrackUi();
          return;
        }

        try {
          await loadLikedSource();
        } catch (error) {
          showFeedback(
            error instanceof Error ? error.message : "Failed to load liked songs",
            "error",
          );
        }
      } else {
        activeSourceKeyRef.current = null;
        setActiveSourceSession(createSourceSession([], 0));
        resetTrackUi();
      }
    },
    [
      loadLikedSource,
      persistActiveSourceSession,
      resetTrackUi,
      showFeedback,
      sourceType,
    ],
  );

  const handleSourcePlaylistSelect = useCallback(
    async (playlistId: string) => {
      const playlist = playlists.find((p) => p.id === playlistId);
      if (!playlist) return;

      try {
        persistActiveSourceSession();
        const sourceKey = getSourceSessionKey("playlist", playlistId)!;
        setSourcePlaylistId(playlistId);
        setSourcePlaylistSearch("");
        activeSourceKeyRef.current = sourceKey;

        const cachedSession = sourceSessionCacheRef.current.get(sourceKey);
        if (cachedSession) {
          setActiveSourceSession(cachedSession);
          resetTrackUi();
        } else {
          await loadPlaylistSource(playlistId);
        }
        showFeedback(`Sorting from "${playlist.name}"`, "info");
      } catch (error) {
        showFeedback(
          error instanceof Error ? error.message : "Failed to load playlist tracks",
          "error",
        );
      }
    },
    [playlists, loadPlaylistSource, persistActiveSourceSession, resetTrackUi, showFeedback],
  );

  const handlePlay = useCallback(async () => {
    if (!currentTrack) return;

    if (isPlaying) {
      playbackRequestIdRef.current += 1;
      const pauseState = getOptimisticPlaybackPause(
        playbackAnchorRef.current.positionMs,
        playbackAnchorRef.current.timestampMs,
        Date.now(),
        currentTrack.durationMs,
      );
      playbackAnchorRef.current = pauseState;
      setPlaybackPositionMs(pauseState.positionMs);
      setIsPlaying(false);
      try {
        await apiFetch("/api/spotify/play", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "pause" }),
        });
      } catch {
        // Keep the local pause state; the next play attempt can synchronize with Spotify again.
      }
      return;
    }

    const canResume = hasStartedPlayback;
    const requestId = ++playbackRequestIdRef.current;
    const startState = getOptimisticPlaybackStart(canResume, playbackPositionMs, Date.now());
    playbackAnchorRef.current = startState;
    setPlaybackPositionMs(startState.positionMs);
    setHasStartedPlayback(true);
    setIsPlaying(true);

    try {
      const result = await apiFetch<{ ok: boolean; reason?: string }>("/api/spotify/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(getPlaybackPlayRequest(currentTrack.uri, canResume)),
      });

      if (requestId !== playbackRequestIdRef.current) return;

      if (result.ok) {
        showFeedback("Playing in Spotify", "info");
        return;
      }

      if (result.reason === "no_device") {
        openInSpotifyApp(currentTrack.id);
        setIsPlaying(false);
        resetPlaybackPosition();
        showFeedback("Opened in Spotify app — start playback there", "info");
        return;
      }
    } catch {
      // Fall through to app URI below.
    }

    if (requestId !== playbackRequestIdRef.current) return;

    openInSpotifyApp(currentTrack.id);
    setIsPlaying(false);
    resetPlaybackPosition();
    showFeedback("Opened in Spotify app", "info");
  }, [
    currentTrack,
    hasStartedPlayback,
    isPlaying,
    playbackPositionMs,
    resetPlaybackPosition,
    showFeedback,
  ]);

  const handleSeek = useCallback(
    async (positionMs: number) => {
      if (!currentTrack || !hasStartedPlayback || seekingRef.current) return;

      const nextPosition = clampPlaybackPosition(positionMs, currentTrack.durationMs);
      seekingRef.current = true;
      setPlaybackPositionMs(nextPosition);

      try {
        await apiFetch("/api/spotify/play", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "seek", positionMs: nextPosition }),
        });
        playbackAnchorRef.current = { positionMs: nextPosition, timestampMs: Date.now() };
      } catch (error) {
        setPlaybackPositionMs(
          getElapsedPlaybackPosition(
            playbackAnchorRef.current.positionMs,
            playbackAnchorRef.current.timestampMs,
            Date.now(),
            currentTrack.durationMs,
          ),
        );
        showFeedback(error instanceof Error ? error.message : "Failed to seek playback", "error");
      } finally {
        seekingRef.current = false;
      }
    },
    [currentTrack, hasStartedPlayback, showFeedback],
  );

  const handleSkip = useCallback(async () => {
    if (!currentTrack) return;

    setActiveSourceSession((session) => skipSourceTrack(session, currentTrack.id));
    setIsPlaying(false);
    resetPlaybackPosition();
    setSelectedPlaylistId(null);

    showFeedback("Skipped song", "info");
  }, [currentTrack, resetPlaybackPosition, showFeedback]);

  const handleBack = useCallback(() => {
    if (activeSourceSession.skipHistory.length === 0) return;

    setActiveSourceSession(goBackInSourceSession);
    setIsPlaying(false);
    resetPlaybackPosition();
    setSelectedPlaylistId(null);
    showFeedback("Returned to previous song", "info");
  }, [activeSourceSession.skipHistory.length, resetPlaybackPosition, showFeedback]);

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

      setActiveSourceSession((session) =>
        removeTrackFromSourceSession(session, removedTrackId),
      );
      setIsPlaying(false);
      resetPlaybackPosition();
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
  }, [
    currentTrack,
    sorting,
    sourceType,
    sourcePlaylistId,
    sourcePlaylist,
    resetPlaybackPosition,
    showFeedback,
  ]);

  const refreshSourceData = useCallback(async () => {
    const sourceKey = getSourceSessionKey(sourceType, sourcePlaylistId);
    if (!sourceKey) return;

    let data: { tracks: Track[]; total: number };
    if (sourceType === "liked") {
      data = await apiFetch<{ tracks: Track[]; total: number }>("/api/spotify/liked");
    } else if (sourcePlaylistId) {
      data = await apiFetch<{ tracks: Track[]; total: number }>(
        `/api/spotify/playlist-tracks?playlistId=${encodeURIComponent(sourcePlaylistId)}`,
      );
    } else {
      return;
    }

    if (activeSourceKeyRef.current === sourceKey) {
      setActiveSourceSession((session) => {
        const refreshedSession = replaceSourceSessionTracks(
          session,
          data.tracks,
          data.total,
        );
        sourceSessionCacheRef.current.set(sourceKey, refreshedSession);
        return refreshedSession;
      });
      return;
    }

    const cachedSession = sourceSessionCacheRef.current.get(sourceKey);
    if (cachedSession) {
      sourceSessionCacheRef.current.set(
        sourceKey,
        replaceSourceSessionTracks(cachedSession, data.tracks, data.total),
      );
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
          setActiveSourceSession((session) =>
            removeTrackFromSourceSession(session, sortedTrackId),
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
          setActiveSourceSession((session) => hideSourceTrack(session, sortedTrackId));
        }

        setIsPlaying(false);
        resetPlaybackPosition();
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
      resetPlaybackPosition,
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
    canGoBack: activeSourceSession.skipHistory.length > 0,
    isPlaying,
    hasStartedPlayback,
    playbackPositionMs,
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
    handleSeek,
    handleBack,
    handleSkip,
    handleRemoveFromSource,
    handleSort,
    handleCreatePlaylist,
    handleLogout,
  };
}

export type SortState = ReturnType<typeof useSortState>;
