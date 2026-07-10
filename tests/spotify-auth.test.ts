import { afterEach, describe, expect, test, vi } from "vitest";
import {
  consumeOAuthSession,
  getCanonicalAppUrl,
  getRedirectUri,
  getSpotifyClientId,
} from "@/lib/spotify-auth";

function makeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => data.set(key, value)),
    removeItem: vi.fn((key: string) => data.delete(key)),
  };
}

describe("spotify-auth", () => {
  const originalClientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID = originalClientId;
    vi.unstubAllGlobals();
  });

  test("reads the public Spotify client id from env", () => {
    process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID = "client-123";

    expect(getSpotifyClientId()).toBe("client-123");
  });

  test("returns null when the public Spotify client id is missing", () => {
    delete process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;

    expect(getSpotifyClientId()).toBeNull();
  });

  test("uses the stable local redirect URI on the server", () => {
    vi.stubGlobal("window", undefined);

    expect(getRedirectUri()).toBe("http://127.0.0.1:3000/callback");
  });

  test("uses loopback IP instead of localhost in browser redirect URI", () => {
    vi.stubGlobal("window", { location: { origin: "http://localhost:3000" } });

    expect(getRedirectUri()).toBe("http://127.0.0.1:3000/callback");
  });

  test("canonicalizes a localhost app URL to the loopback IP", () => {
    expect(getCanonicalAppUrl("http://localhost:3000/?source=login#top")).toBe(
      "http://127.0.0.1:3000/?source=login#top",
    );
  });

  test("canonicalizes all alternate local hosts to the loopback origin", () => {
    expect(getCanonicalAppUrl("http://127.0.0.1:3000/")).toBeNull();
    expect(getCanonicalAppUrl("http://192.168.1.10:3000/sort")).toBe(
      "http://127.0.0.1:3000/sort",
    );
  });

  test("consumes and removes OAuth verifier and state from session storage", () => {
    const storage = makeStorage({
      spotify_pkce_verifier: "verifier",
      spotify_oauth_state: "state",
    });
    vi.stubGlobal("sessionStorage", storage);

    expect(consumeOAuthSession()).toEqual({
      codeVerifier: "verifier",
      expectedState: "state",
    });
    expect(storage.removeItem).toHaveBeenCalledWith("spotify_pkce_verifier");
    expect(storage.removeItem).toHaveBeenCalledWith("spotify_oauth_state");
  });
});
