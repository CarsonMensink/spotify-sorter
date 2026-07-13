"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { formatAddedAt, formatDuration } from "@/lib/format";
import { clampPlaybackPosition, isPlaybackSliderCommitKey } from "@/lib/playback-position";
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
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
}

export function PlayButton({ isPlaying, onClick, size = "sm", disabled }: PlayButtonProps) {
  const sizeClass = size === "lg" ? "h-14 w-14" : size === "md" ? "h-12 w-12" : "h-10 w-10";
  const iconSize = size === "lg" ? "h-6 w-6" : size === "md" ? "h-5 w-5" : "h-4 w-4";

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

interface PlaybackSliderProps {
  positionMs: number;
  durationMs: number;
  disabled: boolean;
  onSeek: (positionMs: number) => void | Promise<void>;
}

export function PlaybackSlider({
  positionMs,
  durationMs,
  disabled,
  onSeek,
}: PlaybackSliderProps) {
  const normalizedPosition = clampPlaybackPosition(positionMs, durationMs);
  const [draftPositionMs, setDraftPositionMs] = useState(normalizedPosition);
  const draftPositionRef = useRef(normalizedPosition);
  const interactingRef = useRef(false);
  const progressPercent = durationMs > 0 ? (draftPositionMs / durationMs) * 100 : 0;
  const progressStyle = {
    "--playback-progress": `${progressPercent}%`,
  } as CSSProperties;

  useEffect(() => {
    if (!interactingRef.current) {
      draftPositionRef.current = normalizedPosition;
      setDraftPositionMs(normalizedPosition);
    }
  }, [normalizedPosition]);

  useEffect(() => {
    if (disabled) {
      interactingRef.current = false;
      draftPositionRef.current = normalizedPosition;
      setDraftPositionMs(normalizedPosition);
    }
  }, [disabled, normalizedPosition]);

  const updateDraft = (value: string) => {
    const nextPosition = clampPlaybackPosition(Number(value), durationMs);
    interactingRef.current = true;
    draftPositionRef.current = nextPosition;
    setDraftPositionMs(nextPosition);
  };

  const commitDraft = () => {
    if (disabled || !interactingRef.current) return;
    interactingRef.current = false;
    void onSeek(draftPositionRef.current);
  };

  const handleKeyUp = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isPlaybackSliderCommitKey(event.key)) {
      commitDraft();
    }
  };

  const cancelDraft = () => {
    interactingRef.current = false;
    draftPositionRef.current = normalizedPosition;
    setDraftPositionMs(normalizedPosition);
  };

  return (
    <div className="flex w-full items-center gap-3 text-xs tabular-nums text-[var(--text-muted)]">
      <span className="w-9 text-right">{formatDuration(draftPositionMs)}</span>
      <input
        type="range"
        min={0}
        max={Math.max(0, durationMs)}
        step={1000}
        value={draftPositionMs}
        disabled={disabled}
        onChange={(event) => updateDraft(event.currentTarget.value)}
        onPointerUp={commitDraft}
        onPointerCancel={cancelDraft}
        onKeyUp={handleKeyUp}
        aria-label="Song playback position"
        aria-valuetext={`${formatDuration(draftPositionMs)} of ${formatDuration(durationMs)}`}
        style={progressStyle}
        className="playback-slider h-5 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent outline-none disabled:cursor-default disabled:opacity-40"
      />
      <span className="w-9">{formatDuration(durationMs)}</span>
    </div>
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
  compact?: boolean;
}

export function RemoveFromSourceToggle({
  checked,
  onChange,
  sourceType,
  compact,
}: RemoveFromSourceToggleProps) {
  const label =
    sourceType === "liked"
      ? "Remove from likes"
      : "Remove from playlist";

  return (
    <label className="inline-flex w-fit cursor-pointer items-center gap-2.5 text-sm text-[var(--text-secondary)] select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={`cursor-pointer rounded border-[var(--border-subtle)] bg-[var(--bg-highlight)] accent-[var(--spotify-green)] ${compact ? "h-4 w-4" : "h-5 w-5"}`}
      />
      <span>{label}</span>
    </label>
  );
}

interface RoundActionButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  variant?: "neutral" | "danger";
  children: ReactNode;
}

export function RoundActionButton({
  onClick,
  disabled,
  label,
  variant = "neutral",
  children,
}: RoundActionButtonProps) {
  return (
    <div className="flex min-w-16 flex-col items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        title={label}
        className={`flex h-12 w-12 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
          variant === "danger"
            ? "bg-[var(--bg-highlight)] text-white hover:bg-red-500/20 hover:text-red-200"
            : "bg-[var(--bg-highlight)] text-white hover:bg-[#333]"
        }`}
      >
        {children}
      </button>
    </div>
  );
}

interface SkipButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

export function BackButton({ onClick, disabled }: SkipButtonProps) {
  return (
    <RoundActionButton onClick={onClick} disabled={disabled} label="Go back">
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 5.75c0-.83.96-1.3 1.62-.8L14 10.48V5.75c0-.83.96-1.3 1.62-.8l7 5.25a1 1 0 0 1 0 1.6l-7 5.25c-.66.5-1.62.03-1.62-.8v-4.73l-7.38 5.53c-.66.5-1.62.03-1.62-.8V5.75Z"
          transform="translate(24 0) scale(-1 1)"
        />
      </svg>
    </RoundActionButton>
  );
}

export function SkipButton({ onClick, disabled }: SkipButtonProps) {
  return (
    <RoundActionButton onClick={onClick} disabled={disabled} label="Skip">
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 5.75c0-.83.96-1.3 1.62-.8L14 10.48V5.75c0-.83.96-1.3 1.62-.8l7 5.25a1 1 0 0 1 0 1.6l-7 5.25c-.66.5-1.62.03-1.62-.8v-4.73l-7.38 5.53c-.66.5-1.62.03-1.62-.8V5.75Z" />
      </svg>
    </RoundActionButton>
  );
}

export function SkipInfo() {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm text-[var(--text-secondary)]">
      <svg
        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--spotify-green)]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 3.5a6.5 6.5 0 0 0-3.72 11.83c.45.31.72.82.72 1.37V18h6v-1.3c0-.55.27-1.06.72-1.37A6.5 6.5 0 0 0 12 3.5Z"
        />
        <path strokeLinecap="round" strokeWidth={2} d="M9.5 21h5" />
      </svg>
      <p>
        Skipped songs won&apos;t be sorted right now.
        <br />
        You can revisit them later.
      </p>
    </div>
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
