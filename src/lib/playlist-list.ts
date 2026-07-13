import type { Playlist, PlaylistFilters } from "@/lib/types";

export function canRemoveFromPlaylist(playlist: Playlist | null): boolean {
  return playlist?.relationship === "ownedOrCollaborative";
}

export function getFilteredPlaylists(
  playlists: Playlist[],
  filters: PlaylistFilters,
  searchQuery: string,
  excludedPlaylistId: string | null = null,
): Playlist[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return playlists.filter((playlist) => {
    if (playlist.id === excludedPlaylistId) return false;
    if (
      playlist.relationship === "ownedOrCollaborative" &&
      !filters.ownedOrCollaborative
    ) {
      return false;
    }
    if (playlist.relationship === "saved" && !filters.saved) return false;

    return playlist.name.toLowerCase().includes(normalizedQuery);
  });
}

export function getFilteredDestinationPlaylists(
  playlists: Playlist[],
  filters: PlaylistFilters,
  searchQuery: string,
  sourcePlaylistId: string | null,
): Playlist[] {
  return getFilteredPlaylists(playlists, filters, searchQuery, sourcePlaylistId);
}

export function promotePlaylist(playlists: Playlist[], playlistId: string): Playlist[] {
  const playlistIndex = playlists.findIndex((playlist) => playlist.id === playlistId);
  if (playlistIndex <= 0) return playlists;

  const playlist = playlists[playlistIndex];
  return [playlist, ...playlists.slice(0, playlistIndex), ...playlists.slice(playlistIndex + 1)];
}
