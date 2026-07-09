"use client";

import type { SortState } from "@/hooks/useSortState";
import { useTrackDetails } from "@/hooks/useTrackDetails";
import { PlaylistPanel } from "@/components/shared/PlaylistElements";
import { SourceSelector } from "@/components/shared/SourceSelector";
import {
  AlbumArt,
  EmptyInbox,
  PlayButton,
  RemoveFromSourceToggle,
  SkipButton,
  TrackGenreSection,
  TrackInfo,
} from "@/components/shared/TrackElements";

export function SortLayout({ state }: { state: SortState }) {
  const showTrackPanel =
    state.sourceType === "liked" ||
    (state.sourceType === "playlist" && state.sourcePlaylistId !== null);

  const hasTracks = state.currentTrack !== null;

  const excludePlaylistIds =
    state.sourceType === "playlist" && state.sourcePlaylistId
      ? [state.sourcePlaylistId]
      : [];

  const trackDetails = useTrackDetails(
    state.currentTrack,
    state.playlists,
    excludePlaylistIds,
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch lg:gap-8">
      <div className="flex h-full min-h-0 flex-col gap-6 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
        <SourceSelector state={state} />

        {showTrackPanel ? (
          hasTracks ? (
            <>
              <div className="flex gap-5">
                <AlbumArt track={state.currentTrack!} size="md" isPlaying={state.isPlaying} />
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
                  <TrackInfo track={state.currentTrack!} compact />
                  <PlayButton
                    isPlaying={state.isPlaying}
                    onClick={state.handlePlay}
                    disabled={state.sorting}
                  />
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <TrackInfo track={state.currentTrack!} />
              </div>

              <TrackGenreSection
                genres={trackDetails.genres}
                recommendedPlaylists={trackDetails.recommendedPlaylists}
                loading={trackDetails.loading}
                onSelectPlaylist={state.handleSort}
                disabled={state.sorting}
              />

              <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
                <RemoveFromSourceToggle
                  checked={state.removeFromSource}
                  onChange={state.setRemoveFromSource}
                  sourceType={state.sourceType}
                />
                <SkipButton
                  onClick={state.handleSkip}
                  disabled={state.sorting}
                  label={state.sourceType === "liked" ? "Remove from Likes" : "Skip"}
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
