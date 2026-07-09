import { afterEach, describe, expect, test, vi } from "vitest";
import { openInSpotifyApp } from "@/lib/spotify-app";

describe("openInSpotifyApp", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("opens a track with the Spotify app URI and removes the temporary link", () => {
    const anchor = {
      href: "",
      style: { display: "" },
      click: vi.fn(),
    };
    const appendChild = vi.fn();
    const removeChild = vi.fn();
    vi.stubGlobal("document", {
      createElement: vi.fn(() => anchor),
      body: { appendChild, removeChild },
    });

    openInSpotifyApp("track-123");

    expect(anchor.href).toBe("spotify:track:track-123");
    expect(anchor.style.display).toBe("none");
    expect(appendChild).toHaveBeenCalledWith(anchor);
    expect(anchor.click).toHaveBeenCalledOnce();
    expect(removeChild).toHaveBeenCalledWith(anchor);
  });
});
