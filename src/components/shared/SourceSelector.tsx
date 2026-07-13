"use client";

import type { SortState } from "@/hooks/useSortState";
import type { SortSourceType } from "@/lib/types";
import { PlaylistFilterMenu } from "@/components/shared/PlaylistElements";

const SOURCE_OPTIONS: { type: SortSourceType; label: string }[] = [
  { type: "liked", label: "Liked Songs" },
  { type: "playlist", label: "Playlist" },
];

export function SourceSelector({ state }: { state: SortState }) {
  const showPicker = state.sourceType === "playlist" && !state.sourcePlaylistId;

  return (
    <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Sort from
        </p>
        <div className="flex rounded-lg bg-[var(--bg-highlight)] p-1 ring-1 ring-[var(--border-subtle)]">
          {SOURCE_OPTIONS.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => state.handleSourceTypeChange(type)}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                state.sourceType === type
                  ? "bg-[var(--spotify-green)] text-black"
                  : "text-[var(--text-secondary)] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {state.sourceType === "playlist" && state.sourcePlaylist && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-[var(--bg-highlight)] px-3 py-2.5 ring-1 ring-[var(--border-subtle)]">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{state.sourcePlaylist.name}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {state.sourceTrackCount.toLocaleString()} tracks remaining
            </p>
          </div>
          <button
            type="button"
            onClick={() => state.handleSourceTypeChange("playlist")}
            className="shrink-0 text-xs font-medium text-[var(--spotify-green)] hover:underline"
          >
            Change
          </button>
        </div>
      )}

      {showPicker && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-[var(--text-secondary)]">Choose a playlist to sort from</p>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <svg
                className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                type="text"
                placeholder="Search playlists..."
                value={state.sourcePlaylistSearch}
                onChange={(e) => state.setSourcePlaylistSearch(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-highlight)] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-[var(--text-muted)] ring-1 ring-[var(--border-subtle)] outline-none focus:ring-[var(--spotify-green)]"
              />
            </div>
            <PlaylistFilterMenu
              filters={state.sourcePlaylistFilters}
              setFilters={state.setSourcePlaylistFilters}
              menuId="source-playlist-filter-menu"
            />
          </div>
          <div className="max-h-48 overflow-y-auto pr-1">
            {state.filteredSourcePlaylists.length === 0 ? (
              <p className="py-4 text-center text-sm text-[var(--text-muted)]">
                No playlists match these filters
              </p>
            ) : (
              <div className="flex flex-col gap-0.5">
                {state.filteredSourcePlaylists.map((playlist) => (
                  <button
                    key={playlist.id}
                    type="button"
                    onClick={() => state.handleSourcePlaylistSelect(playlist.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-all hover:bg-[var(--bg-highlight)] active:scale-[0.99]"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-base ${playlist.color}`}
                    >
                      {playlist.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{playlist.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{playlist.trackCount} tracks</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
