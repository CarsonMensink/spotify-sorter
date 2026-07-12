export interface Track {
  id: string;
  uri: string;
  title: string;
  artist: string;
  artistIds: string[];
  album: string;
  durationMs: number;
  addedAt: string;
  imageUrl?: string;
  artGradient: string;
}

export interface Playlist {
  id: string;
  name: string;
  nameTokens: string[];
  trackCount: number;
  emoji: string;
  color: string;
  ownerId: string | null;
  collaborative: boolean;
  relationship: PlaylistRelationship;
}

export type PlaylistRelationship = "ownedOrCollaborative" | "saved";

export interface PlaylistFilters {
  ownedOrCollaborative: boolean;
  saved: boolean;
}

export interface SortFeedback {
  message: string;
  type: "success" | "info" | "error";
}

export type SortSourceType = "liked" | "playlist";

export interface SpotifySession {
  authenticated: boolean;
  displayName?: string;
  likedCount?: number;
}
