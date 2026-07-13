import { describe, expect, test } from "vitest";
import {
  clampPlaybackPosition,
  getElapsedPlaybackPosition,
  getOptimisticPlaybackPause,
  getOptimisticPlaybackStart,
  getPlaybackPlayRequest,
  isPlaybackSliderDisabled,
  isPlaybackSliderCommitKey,
} from "@/lib/playback-position";

describe("playback position", () => {
  test("clamps and rounds positions to the track duration", () => {
    expect(clampPlaybackPosition(-1, 120_000)).toBe(0);
    expect(clampPlaybackPosition(42_750.6, 120_000)).toBe(42_751);
    expect(clampPlaybackPosition(150_000, 120_000)).toBe(120_000);
    expect(clampPlaybackPosition(10_000, 0)).toBe(0);
  });

  test("advances from an anchor without exceeding the track duration", () => {
    expect(getElapsedPlaybackPosition(30_000, 1_000, 3_500, 120_000)).toBe(32_500);
    expect(getElapsedPlaybackPosition(119_500, 1_000, 3_500, 120_000)).toBe(120_000);
  });

  test("creates an immediate play state for new and resumed playback", () => {
    expect(getOptimisticPlaybackStart(false, 0, 1_000)).toEqual({
      positionMs: 0,
      timestampMs: 1_000,
    });
    expect(getOptimisticPlaybackStart(true, 42_000, 1_000)).toEqual({
      positionMs: 42_000,
      timestampMs: 1_000,
    });
  });

  test("anchors the immediate pause state at the current position", () => {
    expect(getOptimisticPlaybackPause(30_000, 1_000, 3_500, 120_000)).toEqual({
      positionMs: 32_500,
      timestampMs: 3_500,
    });
  });

  test("recognizes keyboard actions that commit a range value", () => {
    for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]) {
      expect(isPlaybackSliderCommitKey(key)).toBe(true);
    }
    expect(isPlaybackSliderCommitKey("Tab")).toBe(false);
  });

  test("starts a new track with its URI but resumes paused playback without one", () => {
    expect(getPlaybackPlayRequest("spotify:track:id", false)).toEqual({
      action: "play",
      trackUri: "spotify:track:id",
    });
    expect(getPlaybackPlayRequest("spotify:track:id", true)).toEqual({ action: "play" });
  });

  test("only disables seeking before playback starts or while sorting", () => {
    expect(isPlaybackSliderDisabled(false, false)).toBe(true);
    expect(isPlaybackSliderDisabled(true, true)).toBe(true);
    expect(isPlaybackSliderDisabled(true, false)).toBe(false);
  });
});
