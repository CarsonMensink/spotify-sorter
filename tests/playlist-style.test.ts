import { describe, expect, test } from "vitest";
import { getPlaylistStyle } from "@/lib/playlist-style";

describe("getPlaylistStyle", () => {
  test("returns deterministic styles for the same playlist id", () => {
    expect(getPlaylistStyle("playlist-123")).toEqual(getPlaylistStyle("playlist-123"));
  });

  test("returns an emoji and a translucent Tailwind background class", () => {
    const style = getPlaylistStyle("abc");

    expect(style.emoji.length).toBeGreaterThan(0);
    expect(style.color).toMatch(/^bg-[a-z]+-500\/20$/);
  });

  test("varies style by playlist id hash", () => {
    expect(getPlaylistStyle("a")).not.toEqual(getPlaylistStyle("b"));
  });
});
