import { describe, expect, test } from "vitest";
import {
  createSourceSession,
  getCurrentSourceTrack,
  getSourceSessionKey,
  goBackInSourceSession,
  hideSourceTrack,
  removeTrackFromSourceSession,
  replaceSourceSessionTracks,
  skipSourceTrack,
} from "@/lib/source-session";
import type { Track } from "@/lib/types";

function track(id: string): Track {
  return {
    id,
    uri: `spotify:track:${id}`,
    title: id,
    artist: "Artist",
    artistIds: [],
    album: "Album",
    durationMs: 60_000,
    addedAt: "2026-07-12T00:00:00Z",
    artGradient: "from-black to-white",
  };
}

const tracks = [track("one"), track("two"), track("three")];

describe("source sorting sessions", () => {
  test("uses stable, independent keys for liked songs and playlists", () => {
    expect(getSourceSessionKey("liked", null)).toBe("liked");
    expect(getSourceSessionKey("playlist", "playlist-a")).toBe("playlist:playlist-a");
    expect(getSourceSessionKey("playlist", null)).toBeNull();
  });

  test("advances one song per skip and goes back through explicit skips", () => {
    const initial = createSourceSession(tracks, 3);
    const afterOneSkip = skipSourceTrack(initial, "one");
    const afterTwoSkips = skipSourceTrack(afterOneSkip, "two");

    expect(getCurrentSourceTrack(afterOneSkip)?.id).toBe("two");
    expect(getCurrentSourceTrack(afterTwoSkips)?.id).toBe("three");

    const afterOneBack = goBackInSourceSession(afterTwoSkips);
    const afterTwoBacks = goBackInSourceSession(afterOneBack);

    expect(getCurrentSourceTrack(afterOneBack)?.id).toBe("two");
    expect(getCurrentSourceTrack(afterTwoBacks)?.id).toBe("one");
    expect(afterTwoBacks.skipHistory).toEqual([]);
  });

  test("keeps source progress independent in a session cache", () => {
    const sessions = new Map([
      ["liked", skipSourceTrack(createSourceSession(tracks, 3), "one")],
      [
        "playlist:playlist-a",
        skipSourceTrack(skipSourceTrack(createSourceSession(tracks, 3), "one"), "two"),
      ],
    ]);

    expect(getCurrentSourceTrack(sessions.get("liked")!)?.id).toBe("two");
    expect(getCurrentSourceTrack(sessions.get("playlist:playlist-a")!)?.id).toBe("three");
  });

  test("does not add sorted-but-retained tracks to Back history", () => {
    const session = hideSourceTrack(createSourceSession(tracks, 3), "one");

    expect(getCurrentSourceTrack(session)?.id).toBe("two");
    expect(session.skipHistory).toEqual([]);
    expect(goBackInSourceSession(session)).toBe(session);
  });

  test("removes tracks and cleans their skip history", () => {
    const skipped = skipSourceTrack(createSourceSession(tracks, 3), "one");
    const removed = removeTrackFromSourceSession(skipped, "one");

    expect(removed.tracks.map((item) => item.id)).toEqual(["two", "three"]);
    expect(removed.sourceTrackCount).toBe(2);
    expect(removed.skippedTrackIds.has("one")).toBe(false);
    expect(removed.skipHistory).toEqual([]);
  });

  test("preserves valid skip progress when refreshed tracks replace the source", () => {
    const skipped = skipSourceTrack(createSourceSession(tracks, 3), "one");
    const refreshed = replaceSourceSessionTracks(skipped, [track("one"), track("three")], 2);

    expect(getCurrentSourceTrack(refreshed)?.id).toBe("three");
    expect(refreshed.skipHistory).toEqual(["one"]);
  });
});
