import { afterEach, describe, expect, test, vi } from "vitest";
import {
  collectArtistIds,
  getTrackGenres,
  hasUncachedArtists,
  prefetchArtistGenres,
  setArtistGenres,
  subscribeToGenreCache,
} from "@/lib/genre-cache";

describe("genre-cache", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("stores genres by artist and deduplicates genres across a track", () => {
    setArtistGenres({
      "cache-a": ["indie", "rock"],
      "cache-b": ["rock", "pop"],
    });

    expect(getTrackGenres(["cache-a", "cache-b"])).toEqual(["indie", "rock", "pop"]);
  });

  test("reports whether any unique non-empty artist id is uncached", () => {
    setArtistGenres({ "cache-known": ["jazz"] });

    expect(hasUncachedArtists(["", "cache-known", "cache-known"])).toBe(false);
    expect(hasUncachedArtists(["cache-known", "cache-missing"])).toBe(true);
  });

  test("notifies subscribers when new genres are stored and allows unsubscribe", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToGenreCache(listener);

    setArtistGenres({ "cache-notify": ["soul"] });
    unsubscribe();
    setArtistGenres({ "cache-notify-again": ["funk"] });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  test("prefetches uncached artists in chunks and ignores failed responses", async () => {
    const ids = Array.from({ length: 51 }, (_, index) => `prefetch-${index}`);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          artistGenres: Object.fromEntries(ids.slice(0, 50).map((id) => [id, ["genre-a"]])),
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ artistGenres: { [ids[50]]: ["genre-b"] } }),
      });

    vi.stubGlobal("fetch", fetchMock);

    await prefetchArtistGenres(ids);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `/api/spotify/track-genres?artistIds=${encodeURIComponent(ids.slice(0, 50).join(","))}`,
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      `/api/spotify/track-genres?artistIds=${ids[50]}`,
    );
    expect(getTrackGenres([ids[0]])).toEqual(["genre-a"]);
    expect(getTrackGenres([ids[50]])).toEqual([]);
  });

  test("does not fetch artists that are already cached", async () => {
    setArtistGenres({ "prefetch-cached": ["ambient"] });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await prefetchArtistGenres(["prefetch-cached", "prefetch-cached"]);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("collects artist ids from tracks without deduplicating", () => {
    expect(
      collectArtistIds([
        { artistIds: ["a", "b"] },
        { artistIds: ["b", "c"] },
      ]),
    ).toEqual(["a", "b", "b", "c"]);
  });
});
