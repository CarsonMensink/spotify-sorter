"use client";

import type { SortSourceType } from "@/lib/types";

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
