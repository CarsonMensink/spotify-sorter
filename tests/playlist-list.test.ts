import { describe, expect, test } from "vitest";
import {
  canRemoveFromPlaylist,
  getFilteredDestinationPlaylists,
  getFilteredPlaylists,
  promotePlaylist,
} from "@/lib/playlist-list";
import type { Playlist } from "@/lib/types";

const playlists: Playlist[] = [
  {
    id: "owned",
    name: "My Mix",
    nameTokens: ["my", "mix"],
    trackCount: 4,
    emoji: "M",
    color: "bg-blue-500/20",
    ownerId: "me",
    collaborative: false,
    relationship: "ownedOrCollaborative",
  },
  {
    id: "collaborative",
    name: "Shared Mix",
    nameTokens: ["shared", "mix"],
    trackCount: 6,
    emoji: "S",
    color: "bg-blue-500/20",
    ownerId: "friend",
    collaborative: true,
    relationship: "ownedOrCollaborative",
  },
  {
    id: "saved",
    name: "Saved Finds",
    nameTokens: ["saved", "finds"],
    trackCount: 8,
    emoji: "F",
    color: "bg-blue-500/20",
    ownerId: "friend",
    collaborative: false,
    relationship: "saved",
  },
];

describe("destination playlist list", () => {
  test("filters playlists by relationship, search, and source playlist", () => {
    expect(
      getFilteredDestinationPlaylists(
        playlists,
        { ownedOrCollaborative: true, saved: false },
        "mix",
        "collaborative",
      ).map((playlist) => playlist.id),
    ).toEqual(["owned"]);

    expect(
      getFilteredDestinationPlaylists(
        playlists,
        { ownedOrCollaborative: false, saved: false },
        "",
        null,
      ),
    ).toEqual([]);
  });

  test("uses the same relationship and search filters for source playlists", () => {
    expect(
      getFilteredPlaylists(
        playlists,
        { ownedOrCollaborative: false, saved: true },
        "finds",
      ).map((playlist) => playlist.id),
    ).toEqual(["saved"]);
  });

  test("only allows removal from owned or collaborative playlists", () => {
    expect(canRemoveFromPlaylist(playlists[0])).toBe(true);
    expect(canRemoveFromPlaylist(playlists[1])).toBe(true);
    expect(canRemoveFromPlaylist(playlists[2])).toBe(false);
    expect(canRemoveFromPlaylist(null)).toBe(false);
  });

  test("promotes a sorted playlist while preserving the other order", () => {
    expect(promotePlaylist(playlists, "saved").map((playlist) => playlist.id)).toEqual([
      "saved",
      "owned",
      "collaborative",
    ]);
    expect(promotePlaylist(playlists, "owned")).toBe(playlists);
  });
});
