import type { SortSourceType, Track } from "@/lib/types";

export interface SourceSession {
  tracks: Track[];
  sourceTrackCount: number;
  skippedTrackIds: Set<string>;
  skipHistory: string[];
}

export function createSourceSession(tracks: Track[], sourceTrackCount: number): SourceSession {
  return {
    tracks,
    sourceTrackCount,
    skippedTrackIds: new Set(),
    skipHistory: [],
  };
}

export function getSourceSessionKey(
  sourceType: SortSourceType,
  sourcePlaylistId: string | null,
): string | null {
  if (sourceType === "liked") return "liked";
  return sourcePlaylistId ? `playlist:${sourcePlaylistId}` : null;
}

export function getCurrentSourceTrack(session: SourceSession): Track | null {
  return session.tracks.find((track) => !session.skippedTrackIds.has(track.id)) ?? null;
}

export function skipSourceTrack(session: SourceSession, trackId: string): SourceSession {
  if (session.skippedTrackIds.has(trackId)) return session;

  return {
    ...session,
    skippedTrackIds: new Set(session.skippedTrackIds).add(trackId),
    skipHistory: [...session.skipHistory, trackId],
  };
}

export function hideSourceTrack(session: SourceSession, trackId: string): SourceSession {
  if (session.skippedTrackIds.has(trackId)) return session;

  return {
    ...session,
    skippedTrackIds: new Set(session.skippedTrackIds).add(trackId),
  };
}

export function goBackInSourceSession(session: SourceSession): SourceSession {
  const trackId = session.skipHistory.at(-1);
  if (!trackId) return session;

  const skippedTrackIds = new Set(session.skippedTrackIds);
  skippedTrackIds.delete(trackId);

  return {
    ...session,
    skippedTrackIds,
    skipHistory: session.skipHistory.slice(0, -1),
  };
}

export function removeTrackFromSourceSession(
  session: SourceSession,
  trackId: string,
): SourceSession {
  const skippedTrackIds = new Set(session.skippedTrackIds);
  skippedTrackIds.delete(trackId);

  return {
    tracks: session.tracks.filter((track) => track.id !== trackId),
    sourceTrackCount: Math.max(0, session.sourceTrackCount - 1),
    skippedTrackIds,
    skipHistory: session.skipHistory.filter((id) => id !== trackId),
  };
}

export function replaceSourceSessionTracks(
  session: SourceSession,
  tracks: Track[],
  sourceTrackCount: number,
): SourceSession {
  const trackIds = new Set(tracks.map((track) => track.id));
  const skippedTrackIds = new Set(
    [...session.skippedTrackIds].filter((trackId) => trackIds.has(trackId)),
  );

  return {
    tracks,
    sourceTrackCount,
    skippedTrackIds,
    skipHistory: session.skipHistory.filter((trackId) => trackIds.has(trackId)),
  };
}
