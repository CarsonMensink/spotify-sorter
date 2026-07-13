import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const spotifyMocks = vi.hoisted(() => {
  class MockSpotifyAuthError extends Error {}

  return {
    addTrackToPlaylist: vi.fn(),
    createPlaylist: vi.fn(),
    removeTrackFromLikes: vi.fn(),
    removeTrackFromPlaylist: vi.fn(),
    SpotifyAuthError: MockSpotifyAuthError,
  };
});

vi.mock("@/lib/spotify", () => spotifyMocks);

import { POST } from "@/app/api/spotify/sort/route";

function request(body: Record<string, unknown>): NextRequest {
  return new NextRequest("http://localhost/api/spotify/sort", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("sort source discard actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("removes a playlist source track without touching liked songs", async () => {
    const response = await POST(
      request({
        action: "discard-playlist",
        sourcePlaylistId: "source-id",
        trackUri: "spotify:track:track-id",
      }),
    );

    expect(response.status).toBe(200);
    expect(spotifyMocks.removeTrackFromPlaylist).toHaveBeenCalledWith(
      "source-id",
      "spotify:track:track-id",
    );
    expect(spotifyMocks.removeTrackFromLikes).not.toHaveBeenCalled();
  });

  test("requires a playlist source for playlist discard", async () => {
    const response = await POST(
      request({ action: "discard-playlist", trackUri: "spotify:track:track-id" }),
    );

    expect(response.status).toBe(400);
    expect(spotifyMocks.removeTrackFromPlaylist).not.toHaveBeenCalled();
  });
});
