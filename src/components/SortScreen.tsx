"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ProgressBar, Toast } from "@/components/shared/Chrome";
import { SortLayout } from "@/components/SortLayout";
import { useSortState } from "@/hooks/useSortState";

export function SortScreen() {
  const router = useRouter();
  const state = useSortState();

  useEffect(() => {
    if (!state.loading && state.authError) {
      router.replace("/");
    }
  }, [state.loading, state.authError, router]);

  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-base)]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--spotify-green)] border-t-transparent" />
          <p className="text-sm text-[var(--text-secondary)]">Loading your library...</p>
        </div>
      </div>
    );
  }

  if (state.authError) {
    return null;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-base)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--spotify-green)]">
              <svg className="h-4 w-4 text-black" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-white">Spotify Sorter</h1>
              <p className="text-xs text-[var(--text-muted)]">
                {state.displayName ? `Signed in as ${state.displayName}` : "Connected to Spotify"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <ProgressBar
              sourceType={state.sourceType}
              sourceLabel={state.sourcePlaylist?.name}
              remainingCount={state.sourceTrackCount}
              sessionSorted={state.sessionSorted}
            />
            <button
              type="button"
              onClick={state.handleLogout}
              className="shrink-0 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-white"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8">
        <SortLayout state={state} />
      </main>

      <Toast feedback={state.feedback} />
    </div>
  );
}
