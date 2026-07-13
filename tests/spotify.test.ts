import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const cookieMock = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    store: {
      get: vi.fn((name: string) =>
        values.has(name) ? { value: values.get(name) as string } : undefined,
      ),
      set: vi.fn((name: string, value: string) => {
        values.set(name, value);
      }),
      delete: vi.fn((name: string) => {
        values.delete(name);
      }),
    },
  };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieMock.store),
}));

import {
  addTrackToPlaylist,
  clearTokenCookies,
  createPlaylist,
  fetchAllPlaylists,
  fetchArtistsGenresMap,
  fetchLikedTracks,
  fetchPlaylistTracks,
  getValidAccessToken,
  mapSpotifyPlaylist,
  mapSpotifyTrack,
  pausePlayback,
  removeTrackFromLikes,
  removeTrackFromPlaylist,
  seekPlayback,
  setTokenCookies,
  SpotifyAuthError,
  spotifyFetch,
  startPlayback,
} from "@/lib/spotify";

const accessCookie = "spotify_access_token";
const refreshCookie = "spotify_refresh_token";
const expiresCookie = "spotify_token_expires_at";

function jsonResponse(body: unknown, init: { status?: number; ok?: boolean } = {}): Response {
  const status = init.status ?? 200;
  return {
    ok: init.ok ?? status < 400,
    status,
    text: vi.fn(async () => JSON.stringify(body)),
    json: vi.fn(async () => body),
  } as unknown as Response;
}

function textResponse(text: string, init: { status?: number; ok?: boolean } = {}): Response {
  const status = init.status ?? 200;
  return {
    ok: init.ok ?? status < 400,
    status,
    text: vi.fn(async () => text),
    json: vi.fn(async () => JSON.parse(text)),
  } as unknown as Response;
}

function emptyResponse(status = 204): Response {
  return {
    ok: status < 400,
    status,
    text: vi.fn(async () => ""),
    json: vi.fn(async () => undefined),
  } as unknown as Response;
}

function seedValidCookies(accessToken = "access-token") {
  cookieMock.values.set(accessCookie, accessToken);
  cookieMock.values.set(refreshCookie, "refresh-token");
  cookieMock.values.set(expiresCookie, String(Date.now() + 60 * 60 * 1000));
}

describe("spotify mappers", () => {
  test("maps a Spotify saved track into the app track shape", () => {
    expect(
      mapSpotifyTrack({
        added_at: "2026-07-09T00:00:00Z",
        track: {
          id: "track-1",
          uri: "spotify:track:track-1",
          name: "Song",
          duration_ms: 123_000,
          album: { name: "Album", images: [{ url: "cover.jpg" }] },
          artists: [
            { id: "artist-1", name: "Artist One" },
            { id: "artist-2", name: "Artist Two" },
          ],
        },
      }),
    ).toMatchObject({
      id: "track-1",
      uri: "spotify:track:track-1",
      title: "Song",
      artist: "Artist One, Artist Two",
      artistIds: ["artist-1", "artist-2"],
      album: "Album",
      durationMs: 123_000,
      addedAt: "2026-07-09T00:00:00Z",
      imageUrl: "cover.jpg",
      artGradient: "from-violet-600 via-fuchsia-500 to-orange-400",
    });
  });

  test("returns null for saved track entries without a usable track id", () => {
    expect(mapSpotifyTrack({ added_at: "date", track: null })).toBeNull();
    expect(
      mapSpotifyTrack({
        added_at: "date",
        track: {
          id: "",
          uri: "",
          name: "Missing",
          duration_ms: 0,
          album: { name: "Album", images: [] },
          artists: [],
        },
      }),
    ).toBeNull();
  });

  test("maps playlists with tokenized names and deterministic styling", () => {
    const playlist = mapSpotifyPlaylist({
      id: "playlist-1",
      name: "Indie Rock / Road",
      tracks: { total: 42 },
    });

    expect(playlist).toMatchObject({
      id: "playlist-1",
      name: "Indie Rock / Road",
      nameTokens: ["indie", "rock", "road"],
      trackCount: 42,
      ownerId: null,
      collaborative: false,
      relationship: "saved",
    });
    expect(playlist.emoji).toBeTruthy();
    expect(playlist.color).toMatch(/^bg-[a-z]+-500\/20$/);
  });
});

describe("spotify API wrappers", () => {
  const originalServerClientId = process.env.SPOTIFY_CLIENT_ID;
  const originalPublicClientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;

  beforeEach(() => {
    cookieMock.values.clear();
    cookieMock.store.get.mockClear();
    cookieMock.store.set.mockClear();
    cookieMock.store.delete.mockClear();
    process.env.SPOTIFY_CLIENT_ID = "client-id";
    process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID = "public-client-id";
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    process.env.SPOTIFY_CLIENT_ID = originalServerClientId;
    process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID = originalPublicClientId;
    vi.unstubAllGlobals();
  });

  test("sets and clears token cookies", async () => {
    await setTokenCookies({
      access_token: "access",
      refresh_token: "refresh",
      expires_in: 3600,
    });

    expect(cookieMock.store.set).toHaveBeenCalledWith(
      accessCookie,
      "access",
      expect.objectContaining({ httpOnly: true, sameSite: "lax", maxAge: 3600 }),
    );
    expect(cookieMock.store.set).toHaveBeenCalledWith(
      refreshCookie,
      "refresh",
      expect.objectContaining({ maxAge: 60 * 60 * 24 * 30 }),
    );

    await clearTokenCookies();

    expect(cookieMock.store.delete).toHaveBeenCalledWith(accessCookie);
    expect(cookieMock.store.delete).toHaveBeenCalledWith(refreshCookie);
    expect(cookieMock.store.delete).toHaveBeenCalledWith(expiresCookie);
  });

  test("returns a cached valid access token", async () => {
    seedValidCookies("cached-token");

    await expect(getValidAccessToken()).resolves.toBe("cached-token");
    expect(fetch).not.toHaveBeenCalled();
  });

  test("refreshes an expired access token and persists the replacement", async () => {
    cookieMock.values.set(accessCookie, "expired-access");
    cookieMock.values.set(refreshCookie, "refresh-token");
    cookieMock.values.set(expiresCookie, String(Date.now() - 1000));
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse({ access_token: "new-access", expires_in: 3600 }) as Response,
    );

    await expect(getValidAccessToken()).resolves.toBe("new-access");

    expect(fetch).toHaveBeenCalledWith(
      "https://accounts.spotify.com/api/token",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }),
    );
    expect(cookieMock.store.set).toHaveBeenCalledWith(
      accessCookie,
      "new-access",
      expect.any(Object),
    );
    expect(cookieMock.store.set).toHaveBeenCalledWith(
      refreshCookie,
      "refresh-token",
      expect.any(Object),
    );
  });

  test("clears cookies and returns null when token refresh fails", async () => {
    cookieMock.values.set(accessCookie, "expired-access");
    cookieMock.values.set(refreshCookie, "refresh-token");
    cookieMock.values.set(expiresCookie, String(Date.now() - 1000));
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("nope", { status: 400 }) as Response);

    await expect(getValidAccessToken()).resolves.toBeNull();
    expect(cookieMock.store.delete).toHaveBeenCalledWith(accessCookie);
  });

  test("spotifyFetch sends auth headers and parses JSON", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ok: true }) as Response);

    await expect(spotifyFetch("/me", { headers: { "X-Test": "yes" } })).resolves.toEqual({
      ok: true,
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://api.spotify.com/v1/me",
      expect.objectContaining({
        headers: {
          Authorization: "Bearer access",
          "Content-Type": "application/json",
          "X-Test": "yes",
        },
      }),
    );
  });

  test("spotifyFetch returns undefined for empty success responses", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(emptyResponse(204) as Response);

    await expect(spotifyFetch("/empty")).resolves.toBeUndefined();
  });

  test("spotifyFetch clears cookies and throws auth errors on Spotify 401s", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("expired", { status: 401 }) as Response);

    await expect(spotifyFetch("/me")).rejects.toBeInstanceOf(SpotifyAuthError);
    expect(cookieMock.store.delete).toHaveBeenCalledWith(accessCookie);
  });

  test("spotifyFetch throws detailed errors for non-auth failures", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("bad request", { status: 400 }) as Response);

    await expect(spotifyFetch("/bad")).rejects.toThrow(
      "Spotify API error (400): bad request",
    );
  });

  test("fetchLikedTracks maps and filters saved tracks", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse({
        total: 2,
        next: null,
        items: [
          {
            added_at: "date",
            track: {
              id: "track-1",
              uri: "spotify:track:track-1",
              name: "Song",
              duration_ms: 10,
              album: { name: "Album", images: [] },
              artists: [],
            },
          },
          { added_at: "date", track: null },
        ],
      }) as Response,
    );

    await expect(fetchLikedTracks(25)).resolves.toMatchObject({
      total: 2,
      tracks: [{ id: "track-1" }],
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://api.spotify.com/v1/me/tracks?limit=25",
      expect.any(Object),
    );
  });

  test("fetchPlaylistTracks supports both track and item payload shapes", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(
      jsonResponse({
        total: 2,
        next: null,
        items: [
          {
            added_at: "date",
            item: {
              id: "track-1",
              uri: "spotify:track:track-1",
              name: "Song",
              duration_ms: 10,
              album: { name: "Album", images: [] },
              artists: [],
            },
          },
        ],
      }) as Response,
    );

    await expect(fetchPlaylistTracks("playlist-id", 10)).resolves.toMatchObject({
      total: 2,
      tracks: [{ id: "track-1" }],
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://api.spotify.com/v1/playlists/playlist-id/items?limit=10",
      expect.any(Object),
    );
  });

  test("fetchAllPlaylists follows pagination links", async () => {
    seedValidCookies("access");
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse({ id: "current-user", display_name: "Me" }) as Response)
      .mockResolvedValueOnce(
        jsonResponse({
          total: 2,
          next: "https://api.spotify.com/v1/me/playlists?offset=50",
          items: [
            {
              id: "one",
              name: "One",
              tracks: { total: 1 },
              owner: { id: "current-user" },
              collaborative: false,
            },
          ],
        }) as Response,
      )
      .mockResolvedValueOnce(
        jsonResponse({
          total: 2,
          next: null,
          items: [
            {
              id: "two",
              name: "Two",
              tracks: { total: 2 },
              owner: { id: "other-user" },
              collaborative: false,
            },
          ],
        }) as Response,
      );

    await expect(fetchAllPlaylists()).resolves.toMatchObject([
      { id: "one", relationship: "ownedOrCollaborative" },
      { id: "two", relationship: "saved" },
    ]);
    expect(fetch).toHaveBeenNthCalledWith(
      3,
      "https://api.spotify.com/v1/me/playlists?offset=50",
      expect.any(Object),
    );
  });

  test("createPlaylist posts a private playlist and maps the response", async () => {
    seedValidCookies("access");
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        jsonResponse({ id: "new", name: "New Playlist", tracks: { total: 0 } }) as Response,
      )
      .mockResolvedValueOnce(jsonResponse({ id: "current-user", display_name: "Me" }) as Response);

    await expect(createPlaylist("New Playlist")).resolves.toMatchObject({
      id: "new",
      name: "New Playlist",
      relationship: "ownedOrCollaborative",
    });
    expect(fetch).toHaveBeenCalledWith(
      "https://api.spotify.com/v1/me/playlists",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: "New Playlist",
          public: false,
          collaborative: false,
        }),
      }),
    );
  });

  test("playlist mutation helpers call the expected Spotify endpoints", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValue(emptyResponse(204) as Response);

    await addTrackToPlaylist("playlist-id", "spotify:track:id");
    await removeTrackFromLikes("spotify:track:id");
    await removeTrackFromPlaylist("source-id", "spotify:track:id");

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "https://api.spotify.com/v1/playlists/playlist-id/items",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ uris: ["spotify:track:id"] }),
      }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "https://api.spotify.com/v1/me/library?uris=spotify%3Atrack%3Aid",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      3,
      "https://api.spotify.com/v1/playlists/source-id/items",
      expect.objectContaining({
        method: "DELETE",
        body: JSON.stringify({ items: [{ uri: "spotify:track:id" }] }),
      }),
    );
  });

  test("startPlayback returns success, no-device, and auth errors", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(emptyResponse(204) as Response);
    await expect(startPlayback("spotify:track:id")).resolves.toEqual({ ok: true });

    vi.mocked(fetch).mockResolvedValueOnce(textResponse("missing", { status: 404 }) as Response);
    await expect(startPlayback("spotify:track:id")).resolves.toEqual({
      ok: false,
      reason: "no_device",
    });

    vi.mocked(fetch).mockResolvedValueOnce(textResponse("expired", { status: 401 }) as Response);
    await expect(startPlayback("spotify:track:id")).rejects.toBeInstanceOf(SpotifyAuthError);
  });

  test("startPlayback resumes the active device when no track URI is provided", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(emptyResponse(204) as Response);

    await expect(startPlayback()).resolves.toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith(
      "https://api.spotify.com/v1/me/player/play",
      expect.objectContaining({ method: "PUT", body: undefined }),
    );
  });

  test("pausePlayback treats 204 and 404 responses as non-errors", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(emptyResponse(204) as Response);
    await expect(pausePlayback()).resolves.toBeUndefined();

    vi.mocked(fetch).mockResolvedValueOnce(textResponse("no device", { status: 404 }) as Response);
    await expect(pausePlayback()).resolves.toBeUndefined();
  });

  test("seekPlayback sends an integer position and handles playback errors", async () => {
    seedValidCookies("access");
    vi.mocked(fetch).mockResolvedValueOnce(emptyResponse(204) as Response);

    await expect(seekPlayback(42_750)).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledWith(
      "https://api.spotify.com/v1/me/player/seek?position_ms=42750",
      expect.objectContaining({
        method: "PUT",
        headers: { Authorization: "Bearer access" },
      }),
    );

    vi.mocked(fetch).mockResolvedValueOnce(textResponse("no device", { status: 404 }) as Response);
    await expect(seekPlayback(1_000)).rejects.toThrow("No active Spotify device");

    vi.mocked(fetch).mockResolvedValueOnce(textResponse("expired", { status: 401 }) as Response);
    await expect(seekPlayback(1_000)).rejects.toBeInstanceOf(SpotifyAuthError);
  });

  test("fetchArtistsGenresMap deduplicates ids, chunks requests, and fills missing artists", async () => {
    seedValidCookies("access");
    const ids = Array.from({ length: 51 }, (_, index) => `artist-${index}`);
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        jsonResponse({
          artists: ids.slice(0, 50).map((id) => ({ id, genres: [`genre-${id}`] })),
        }) as Response,
      )
      .mockResolvedValueOnce(jsonResponse({ artists: [null] }) as Response);

    const result = await fetchArtistsGenresMap([...ids, ids[0], ""]);

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenNthCalledWith(
      1,
      `https://api.spotify.com/v1/artists?ids=${ids.slice(0, 50).join(",")}`,
      expect.any(Object),
    );
    expect(result["artist-0"]).toEqual(["genre-artist-0"]);
    expect(result["artist-50"]).toEqual([]);
  });
});
