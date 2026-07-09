import { afterEach, describe, expect, test } from "vitest";
import {
  getServerClientId,
  getServerConfigError,
  SCOPES,
  SPOTIFY_API,
  SPOTIFY_AUTH,
} from "@/lib/spotify-constants";

describe("spotify-constants", () => {
  const originalServerClientId = process.env.SPOTIFY_CLIENT_ID;
  const originalPublicClientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;

  afterEach(() => {
    process.env.SPOTIFY_CLIENT_ID = originalServerClientId;
    process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID = originalPublicClientId;
  });

  test("exports Spotify endpoint constants and required scopes", () => {
    expect(SPOTIFY_API).toBe("https://api.spotify.com/v1");
    expect(SPOTIFY_AUTH).toBe("https://accounts.spotify.com");
    expect(SCOPES.split(" ")).toEqual([
      "user-library-read",
      "user-library-modify",
      "playlist-read-private",
      "playlist-modify-private",
      "user-modify-playback-state",
    ]);
  });

  test("prefers the server client id over the public client id", () => {
    process.env.SPOTIFY_CLIENT_ID = "server-client";
    process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID = "public-client";

    expect(getServerClientId()).toBe("server-client");
  });

  test("falls back to the public client id on the server", () => {
    delete process.env.SPOTIFY_CLIENT_ID;
    process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID = "public-client";

    expect(getServerClientId()).toBe("public-client");
  });

  test("throws and reports setup guidance when no client id is configured", () => {
    delete process.env.SPOTIFY_CLIENT_ID;
    delete process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;

    expect(() => getServerClientId()).toThrow("SPOTIFY_CLIENT_ID is not configured");
    expect(getServerConfigError()).toContain("NEXT_PUBLIC_SPOTIFY_CLIENT_ID");
  });
});
