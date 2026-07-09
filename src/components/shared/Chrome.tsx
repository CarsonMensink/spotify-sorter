"use client";

import type { SortFeedback, SortSourceType } from "@/lib/types";

interface ProgressBarProps {
  sourceType: SortSourceType;
  sourceLabel?: string;
  remainingCount: number;
  sessionSorted: number;
}

export function ProgressBar({
  sourceType,
  sourceLabel,
  remainingCount,
  sessionSorted,
}: ProgressBarProps) {
  const sourceText =
    sourceType === "liked"
      ? "Liked songs"
      : sourceLabel
        ? sourceLabel
        : "Playlist";

  return (
    <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
      <span>
        {sourceText}:{" "}
        <span className="font-semibold text-white">{remainingCount.toLocaleString()}</span>
      </span>
      <span className="text-[var(--text-muted)]">·</span>
      <span>
        Sorted: <span className="font-semibold text-[var(--spotify-green)]">{sessionSorted}</span>
      </span>
    </div>
  );
}

interface ToastProps {
  feedback: SortFeedback | null;
}

export function Toast({ feedback }: ToastProps) {
  if (!feedback) return null;

  const style =
    feedback.type === "success"
      ? "bg-[var(--spotify-green)] text-black"
      : feedback.type === "error"
        ? "bg-red-600 text-white"
        : "bg-[var(--bg-highlight)] text-white ring-1 ring-[var(--border-subtle)]";

  return (
    <div
      className={`toast-enter fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-medium shadow-lg ${style}`}
    >
      {feedback.message}
    </div>
  );
}
