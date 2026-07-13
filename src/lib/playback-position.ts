const PLAYBACK_SLIDER_COMMIT_KEYS = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "End",
  "Home",
  "PageDown",
  "PageUp",
]);

export interface PlaybackAnchor {
  positionMs: number;
  timestampMs: number;
}

export function clampPlaybackPosition(positionMs: number, durationMs: number): number {
  const safeDuration = Math.max(0, Math.round(durationMs));
  const safePosition = Number.isFinite(positionMs) ? Math.round(positionMs) : 0;
  return Math.min(safeDuration, Math.max(0, safePosition));
}

export function getElapsedPlaybackPosition(
  anchorPositionMs: number,
  anchorTimestampMs: number,
  currentTimestampMs: number,
  durationMs: number,
): number {
  const elapsedMs = Math.max(0, currentTimestampMs - anchorTimestampMs);
  return clampPlaybackPosition(anchorPositionMs + elapsedMs, durationMs);
}

export function getOptimisticPlaybackStart(
  canResume: boolean,
  playbackPositionMs: number,
  timestampMs: number,
): PlaybackAnchor {
  // Start the local playback clock immediately so controls respond before Spotify replies.
  return {
    positionMs: canResume ? playbackPositionMs : 0,
    timestampMs,
  };
}

export function getOptimisticPlaybackPause(
  anchorPositionMs: number,
  anchorTimestampMs: number,
  timestampMs: number,
  durationMs: number,
): PlaybackAnchor {
  // Freeze the local playback clock at the pause click while the API request finishes.
  return {
    positionMs: getElapsedPlaybackPosition(
      anchorPositionMs,
      anchorTimestampMs,
      timestampMs,
      durationMs,
    ),
    timestampMs,
  };
}

export function isPlaybackSliderCommitKey(key: string): boolean {
  return PLAYBACK_SLIDER_COMMIT_KEYS.has(key);
}

export function getPlaybackPlayRequest(trackUri: string, canResume: boolean) {
  return canResume ? { action: "play" as const } : { action: "play" as const, trackUri };
}

export function isPlaybackSliderDisabled(hasStartedPlayback: boolean, sorting: boolean): boolean {
  return !hasStartedPlayback || sorting;
}
