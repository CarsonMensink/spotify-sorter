"use client";

import { formatAddedAt, formatDuration } from "@/lib/format";
import type { Playlist, Track } from "@/lib/types";

interface AlbumArtProps {
  track: Track;
  size?: "sm" | "md" | "lg" | "xl";
  isPlaying?: boolean;
}

const sizeClasses = {
  sm: "h-16 w-16 rounded-md",
  md: "h-32 w-32 rounded-lg",
  lg: "h-48 w-48 rounded-xl",
  xl: "h-64 w-64 rounded-2xl",
};

export function AlbumArt({ track, size = "md", isPlaying }: AlbumArtProps) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-gradient-to-br ${track.artGradient} ${sizeClasses[size]} shadow-2xl ${
        isPlaying ? "playing-pulse ring-2 ring-[var(--spotify-green)]" : ""
      }`}
    >
      {track.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={track.imageUrl} alt={track.album} className="h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center opacity-20">
          <span className="text-4xl font-black uppercase tracking-widest text-white/50">
            {track.album.slice(0, 2)}
          </span>
        </div>
      )}
    </div>
  );
}

interface PlayButtonProps {
  isPlaying: boolean;
  onClick: () => void;
  size?: "sm" | "lg";
  disabled?: boolean;
}

export function PlayButton({ isPlaying, onClick, size = "sm", disabled }: PlayButtonProps) {
  const sizeClass = size === "lg" ? "h-14 w-14" : "h-10 w-10";
  const iconSize = size === "lg" ? "h-6 w-6" : "h-4 w-4";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex ${sizeClass} items-center justify-center rounded-full bg-[var(--spotify-green)] text-black transition-colors hover:bg-[var(--spotify-green-hover)] hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40`}
      aria-label={isPlaying ? "Pause" : "Play"}
    >
      {isPlaying ? (
        <svg className={iconSize} fill="currentColor" viewBox="0 0 24 24">
          <rect x="6" y="4" width="4" height="16" rx="1" />
          <rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
      ) : (
        <svg className={`${iconSize} ml-0.5`} fill="currentColor" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" />
        </svg>
      )}
    </button>
  );
}

interface TrackInfoProps {
  track: Track;
  compact?: boolean;
}

export function TrackInfo({ track, compact }: TrackInfoProps) {
  return (
    <div className={compact ? "min-w-0" : ""}>
      <h2
        className={`font-bold text-white ${compact ? "truncate text-lg" : "text-2xl md:text-3xl"}`}
      >
        {track.title}
      </h2>
      <p className={`text-[var(--text-secondary)] ${compact ? "truncate text-sm" : "text-lg"}`}>
        {track.artist}
      </p>
      {!compact && (
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          {track.album} · {formatDuration(track.durationMs)} · {formatAddedAt(track.addedAt)}
        </p>
      )}
    </div>
  );
}

interface RemoveFromSourceToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  sourceType: "liked" | "playlist";
}

export function RemoveFromSourceToggle({
  checked,
  onChange,
  sourceType,
}: RemoveFromSourceToggleProps) {
  const label =
    sourceType === "liked"
      ? "Remove from likes after sorting"
      : "Remove from playlist after sorting";

  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text-secondary)] select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-[var(--border-subtle)] bg-[var(--bg-highlight)] accent-[var(--spotify-green)]"
      />
      {label}
    </label>
  );
}

interface SkipButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}

export function SkipButton({ onClick, disabled, label = "Skip" }: SkipButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="rounded-full px-4 py-2 text-sm font-medium text-[var(--text-secondary)] ring-1 ring-[var(--border-subtle)] transition-colors hover:bg-[var(--bg-highlight)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}

export function EmptyInbox() {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="text-4xl">🎉</span>
      <h3 className="text-lg font-semibold text-white">All caught up!</h3>
      <p className="text-sm text-[var(--text-secondary)]">No tracks left in this source.</p>
    </div>
  );
}

interface TrackGenreSectionProps {
  genres: string[];
  recommendedPlaylists: Playlist[];
  loading: boolean;
  onSelectPlaylist: (id: string, name: string) => void;
  disabled?: boolean;
}

export function TrackGenreSection({
  genres,
  recommendedPlaylists,
  loading,
  onSelectPlaylist,
  disabled,
}: TrackGenreSectionProps) {
  const hasGenres = genres.length > 0;
  const hasRecommendations = recommendedPlaylists.length > 0;

  if (!loading && !hasGenres && !hasRecommendations) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-4">
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Genre
        </h3>
        {loading ? (
          <div className="flex gap-2">
            <span className="h-6 w-16 animate-pulse rounded-full bg-[var(--bg-highlight)]" />
            <span className="h-6 w-20 animate-pulse rounded-full bg-[var(--bg-highlight)]" />
          </div>
        ) : hasGenres ? (
          <div className="flex flex-wrap gap-1.5">
            {genres.map((genre) => (
              <span
                key={genre}
                className="rounded-full bg-[var(--bg-highlight)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)] ring-1 ring-[var(--border-subtle)]"
              >
                {genre}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">No genre data available</p>
        )}
      </div>

      {!loading && hasRecommendations && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Recommended playlists
          </h3>
          <div className="flex flex-wrap gap-2">
            {recommendedPlaylists.map((playlist) => (
              <button
                key={playlist.id}
                type="button"
                onClick={() => onSelectPlaylist(playlist.id, playlist.name)}
                disabled={disabled}
                className="flex items-center gap-2 rounded-lg bg-[var(--bg-highlight)] px-3 py-1.5 text-sm text-white ring-1 ring-[var(--border-subtle)] transition-colors hover:ring-[var(--spotify-green)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-sm ${playlist.color}`}
                >
                  {playlist.emoji}
                </span>
                <span className="truncate">{playlist.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
