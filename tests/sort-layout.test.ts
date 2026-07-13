import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { SortLayout } from "@/components/SortLayout";
import type { SortState } from "@/hooks/useSortState";
import { setArtistGenres } from "@/lib/genre-cache";
import type { Playlist, Track } from "@/lib/types";

function createTrack(artistId = "artist-genre-ui"): Track {
  // Keep the fixture focused on the artist metadata needed by genre lookup.
  return {
    id: "track-genre-ui",
    uri: "spotify:track:track-genre-ui",
    title: "Genre test track",
    artist: "Genre artist",
    artistIds: [artistId],
    album: "Genre album",
    durationMs: 180_000,
    addedAt: "2026-07-13T00:00:00Z",
    artGradient: "from-blue-500 to-purple-500",
  };
}

function createPlaylist(id: string, name: string): Playlist {
  // Use a genre-named destination to exercise the recommendation path end to end.
  return {
    id,
    name,
    nameTokens: name.toLowerCase().split(" "),
    trackCount: 3,
    emoji: "🎵",
    color: "bg-blue-500/20",
    ownerId: "user",
    collaborative: false,
    relationship: "ownedOrCollaborative",
  };
}

function createState(track: Track, playlists: Playlist[]): SortState {
  // Supply only the state surface needed to render the sorting screen deterministically.
  return {
    loading: false,
    authError: null,
    displayName: "Test user",
    sourceType: "liked",
    sourcePlaylist: null,
    sourcePlaylistId: null,
    sourcePlaylistSearch: "",
    setSourcePlaylistSearch: vi.fn(),
    filteredSourcePlaylists: [],
    sourceTrackCount: 1,
    handleSourceTypeChange: vi.fn(),
    handleSourcePlaylistSelect: vi.fn(),
    currentTrack: track,
    canGoBack: false,
    isPlaying: false,
    hasStartedPlayback: false,
    playbackPositionMs: 0,
    removeFromSource: true,
    setRemoveFromSource: vi.fn(),
    sessionSorted: 0,
    searchQuery: "",
    setSearchQuery: vi.fn(),
    playlistFilters: { ownedOrCollaborative: true, saved: true },
    setPlaylistFilters: vi.fn(),
    sourcePlaylistFilters: { ownedOrCollaborative: true, saved: true },
    setSourcePlaylistFilters: vi.fn(),
    playlists,
    filteredPlaylists: playlists,
    feedback: null,
    selectedPlaylistId: null,
    sorting: false,
    handlePlay: vi.fn(),
    handleSeek: vi.fn(),
    handleBack: vi.fn(),
    handleSkip: vi.fn(),
    handleRemoveFromSource: vi.fn(),
    handleSort: vi.fn(),
    handleCreatePlaylist: vi.fn(),
    handleLogout: vi.fn(),
  };
}

describe("SortLayout track guidance", () => {
  test("shows genres and matching playlist recommendations instead of skip guidance", () => {
    // Seed the cache so the server-rendered test represents the loaded UI state.
    const track = createTrack();
    const playlists = [createPlaylist("indie-playlist", "Indie Rock")];
    setArtistGenres({ "artist-genre-ui": ["indie rock"] });

    const html = renderToStaticMarkup(
      createElement(SortLayout, { state: createState(track, playlists) }),
    );

    expect(html).toContain("Genre");
    expect(html).toContain("indie rock");
    expect(html).toContain("Recommended playlists");
    expect(html).toContain("Indie Rock");
    expect(html).not.toContain("Skipped songs");
    expect(html).not.toContain("You can revisit them later.");
  });

  test("keeps the genre section visible when Spotify has no genre data", () => {
    const track = createTrack("artist-without-genres");
    setArtistGenres({ "artist-without-genres": [] });

    const html = renderToStaticMarkup(
      createElement(SortLayout, { state: createState(track, []) }),
    );

    expect(html).toContain("No genre data available");
  });
});
