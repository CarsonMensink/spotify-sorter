"use client";

import type { SortState } from "@/hooks/useSortState";
import { useTrackDetails } from "@/hooks/useTrackDetails";
import { PlaylistPanel } from "@/components/shared/PlaylistElements";
import { SourceSelector } from "@/components/shared/SourceSelector";
import { canRemoveFromPlaylist } from "@/lib/playlist-list";
import { isPlaybackSliderDisabled } from "@/lib/playback-position";
import {
  AlbumArt,
  BackButton,
  EmptyInbox,
  PlayButton,
  PlaybackSlider,
  RemoveFromSourceToggle,
  RoundActionButton,
  SkipButton,
  TrackGenreSection,
  TrackInfo,
} from "@/components/shared/TrackElements";

export function SortLayout({ state }: { state: SortState }) {
  const showTrackPanel =
    state.sourceType === "liked" ||
    (state.sourceType === "playlist" && state.sourcePlaylistId !== null);

  const hasTracks = state.currentTrack !== null;
  const canRemoveFromSource =
    state.sourceType === "liked" || canRemoveFromPlaylist(state.sourcePlaylist);
  // Show the track's Spotify genres and likely destinations while the user decides where it belongs.
  const trackDetails = useTrackDetails(
    state.currentTrack,
    state.playlists,
    state.sourcePlaylistId ? [state.sourcePlaylistId] : [],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch lg:gap-8">
      <div className="flex h-full min-h-0 flex-col gap-6 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
        <SourceSelector state={state} />

        {showTrackPanel ? (
          hasTracks ? (
            <>
              <div className="flex flex-col gap-5 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-center">
                <AlbumArt track={state.currentTrack!} size="md" isPlaying={state.isPlaying} />
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-5">
                  <TrackInfo track={state.currentTrack!} compact />
                  <PlaybackSlider
                    positionMs={state.playbackPositionMs}
                    durationMs={state.currentTrack!.durationMs}
                    disabled={isPlaybackSliderDisabled(
                      state.hasStartedPlayback,
                      state.sorting,
                    )}
                    onSeek={state.handleSeek}
                  />
                  <div className="flex items-start gap-4">
                    <BackButton
                      onClick={state.handleBack}
                      disabled={state.sorting || !state.canGoBack}
                    />
                    <div className="flex min-w-16 flex-col items-center gap-2">
                      <PlayButton
                        isPlaying={state.isPlaying}
                        onClick={state.handlePlay}
                        disabled={state.sorting}
                        size="md"
                      />
                    </div>
                    <SkipButton onClick={state.handleSkip} disabled={state.sorting} />
                    <RoundActionButton
                      onClick={state.handleRemoveFromSource}
                      disabled={state.sorting || !canRemoveFromSource}
                      label={
                        state.sourceType === "liked"
                          ? "Remove from Likes"
                          : "Remove from this playlist"
                      }
                      variant="danger"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="m6 6 12 12M18 6 6 18"
                        />
                      </svg>
                    </RoundActionButton>
                  </div>
                </div>
              </div>

              <div>
                <TrackInfo track={state.currentTrack!} />
              </div>

              <div className="flex flex-col gap-5 border-t border-[var(--border-subtle)] pt-5">
                <RemoveFromSourceToggle
                  checked={state.removeFromSource}
                  onChange={state.setRemoveFromSource}
                  sourceType={state.sourceType}
                />
                <TrackGenreSection
                  genres={trackDetails.genres}
                  recommendedPlaylists={trackDetails.recommendedPlaylists}
                  loading={trackDetails.loading}
                  onSelectPlaylist={state.handleSort}
                  disabled={state.sorting}
                />
              </div>
            </>
          ) : (
            <EmptyInbox />
          )
        ) : (
          <p className="py-8 text-center text-sm text-[var(--text-muted)]">
            Select a playlist above to start sorting
          </p>
        )}
      </div>

      <div className="flex h-full min-h-0 flex-col border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
        <h3 className="shrink-0 text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
          Sort into playlist
        </h3>
        <PlaylistPanel state={state} />
      </div>
    </div>
  );
}
