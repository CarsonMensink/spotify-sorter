import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { BackButton, PlaybackSlider } from "@/components/shared/TrackElements";

describe("PlaybackSlider", () => {
  test("renders timestamps and an accessible disabled range", () => {
    const html = renderToStaticMarkup(
      createElement(PlaybackSlider, {
        positionMs: 42_000,
        durationMs: 180_000,
        disabled: true,
        onSeek: vi.fn(),
      }),
    );

    expect(html).toContain('type="range"');
    expect(html).toContain('aria-label="Song playback position"');
    expect(html).toContain('aria-valuetext="0:42 of 3:00"');
    expect(html).toContain('disabled=""');
    expect(html).toContain("disabled:cursor-default");
    expect(html).not.toContain("disabled:cursor-not-allowed");
    expect(html).toContain(">0:42<");
    expect(html).toContain(">3:00<");
  });

  test("renders an enabled range for active playback", () => {
    const html = renderToStaticMarkup(
      createElement(PlaybackSlider, {
        positionMs: 1_000,
        durationMs: 10_000,
        disabled: false,
        onSeek: vi.fn(),
      }),
    );

    expect(html).not.toContain('disabled=""');
    expect(html).toContain("playback-slider");
    expect(html).toContain("appearance-none");
    expect(html).toContain("--playback-progress:10%");
    expect(html).toContain("outline-none");
    expect(html).not.toContain("focus-visible:ring-2");
  });
});

describe("BackButton", () => {
  test("renders an accessible disabled history control", () => {
    const html = renderToStaticMarkup(
      createElement(BackButton, { onClick: vi.fn(), disabled: true }),
    );

    expect(html).toContain('aria-label="Go back"');
    expect(html).toContain('title="Go back"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('transform="translate(24 0) scale(-1 1)"');
  });
});
