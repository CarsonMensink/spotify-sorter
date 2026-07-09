"use client";

import { useState } from "react";
import type { SortState } from "@/hooks/useSortState";
import type { Playlist } from "@/lib/types";

interface PlaylistSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function PlaylistSearch({ value, onChange }: PlaylistSearchProps) {
  return (
    <div className="relative">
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
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg bg-[var(--bg-highlight)] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-[var(--text-muted)] ring-1 ring-[var(--border-subtle)] outline-none focus:ring-[var(--spotify-green)]"
      />
    </div>
  );
}

interface CreatePlaylistFormProps {
  onCreate: (name: string) => Promise<boolean>;
  onCancel: () => void;
}

function CreatePlaylistForm({ onCreate, onCancel }: CreatePlaylistFormProps) {
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const submit = async () => {
    if (creating) return;
    setCreating(true);
    try {
      if (await onCreate(name)) {
        setName("");
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-[var(--bg-highlight)] p-3 ring-1 ring-[var(--border-subtle)]">
      <input
        type="text"
        autoFocus
        placeholder="Playlist name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") onCancel();
        }}
        className="w-full rounded-md bg-[var(--bg-surface)] px-3 py-2 text-sm text-white placeholder:text-[var(--text-muted)] ring-1 ring-[var(--border-subtle)] outline-none focus:ring-[var(--spotify-green)]"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={!name.trim() || creating}
          className="flex-1 rounded-md bg-[var(--spotify-green)] py-1.5 text-sm font-semibold text-black transition-colors hover:bg-[var(--spotify-green-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {creating ? "Creating..." : "Create"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md px-3 py-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-white"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

interface PlaylistListProps {
  playlists: Playlist[];
  selectedId: string | null;
  onSelect: (id: string, name: string) => void;
  disabled?: boolean;
}

function PlaylistList({ playlists, selectedId, onSelect, disabled }: PlaylistListProps) {
  if (playlists.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[var(--text-muted)]">No playlists match your search</p>
    );
  }

  return (
    <div className="flex flex-col gap-0.5">
      {playlists.map((playlist) => (
        <button
          key={playlist.id}
          type="button"
          onClick={() => onSelect(playlist.id, playlist.name)}
          disabled={disabled}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all hover:bg-[var(--bg-highlight)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 ${
            selectedId === playlist.id
              ? "bg-[var(--spotify-green)]/15 shadow-[inset_3px_0_0_0_var(--spotify-green)]"
              : ""
          }`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-lg ${playlist.color}`}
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
  );
}

export function PlaylistPanel({ state }: { state: SortState }) {
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async (name: string) => {
    const created = await state.handleCreatePlaylist(name);
    if (created) setIsCreating(false);
    return created;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 pt-3">
      <div className="flex shrink-0 gap-2">
        <div className="flex-1">
          <PlaylistSearch value={state.searchQuery} onChange={state.setSearchQuery} />
        </div>
        {!isCreating && (
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--bg-highlight)] px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] ring-1 ring-[var(--border-subtle)] transition-colors hover:text-white hover:ring-[var(--spotify-green)]"
            title="Create new playlist"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="hidden sm:inline">New</span>
          </button>
        )}
      </div>

      {isCreating && (
        <CreatePlaylistForm onCreate={handleCreate} onCancel={() => setIsCreating(false)} />
      )}

      <div className="max-h-[calc(100dvh-280px)] min-h-0 flex-1 overflow-y-auto">
        <PlaylistList
          playlists={state.filteredPlaylists}
          selectedId={state.selectedPlaylistId}
          onSelect={state.handleSort}
          disabled={state.sorting || !state.currentTrack}
        />
      </div>
    </div>
  );
}
