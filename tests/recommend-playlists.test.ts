import { describe, expect, test } from "vitest";
import { recommendPlaylists } from "@/lib/recommend-playlists";
import type { Playlist } from "@/lib/types";

function playlist(id: string, name: string, nameTokens: string[] = []): Playlist {
  return {
    id,
    name,
    nameTokens,
    trackCount: 0,
    emoji: "x",
    color: "bg-blue-500/20",
    ownerId: "user",
    collaborative: false,
    relationship: "ownedOrCollaborative",
  };
}

describe("recommendPlaylists", () => {
  test("returns no recommendations when there are no genres", () => {
    expect(recommendPlaylists([], [playlist("rock", "Rock")])).toEqual([]);
  });

  test("prioritizes exact genre phrases over partial word matches", () => {
    const playlists = [
      playlist("workout", "Workout Rock", ["workout", "rock"]),
      playlist("indie", "Indie Rock Favorites", ["indie", "rock", "favorites"]),
      playlist("quiet", "Quiet Piano", ["quiet", "piano"]),
    ];

    expect(recommendPlaylists(["indie rock"], playlists).map((p) => p.id)).toEqual([
      "indie",
      "workout",
    ]);
  });

  test("uses name tokens for word matches and ignores short genre words", () => {
    const playlists = [
      playlist("dance", "Friday", ["dancefloor"]),
      playlist("pop", "Pop", ["pop"]),
    ];

    expect(recommendPlaylists(["dancefloor", "pop"], playlists).map((p) => p.id)).toEqual([
      "pop",
      "dance",
    ]);
  });

  test("excludes selected ids and applies the requested limit", () => {
    const playlists = [
      playlist("one", "Jazz One"),
      playlist("two", "Jazz Two"),
      playlist("three", "Jazz Three"),
    ];

    expect(
      recommendPlaylists(["jazz"], playlists, { excludeIds: ["one"], limit: 1 }).map(
        (p) => p.id,
      ),
    ).toEqual(["two"]);
  });
});
