export function removeTrackFromSourceState(tracks, trackId, sourceTrackCount) {
  return {
    tracks: tracks.filter((track) => track.id !== trackId),
    sourceTrackCount: Math.max(0, sourceTrackCount - 1),
  };
}
