import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const spotifyMocks = vi.hoisted(() => {
  class MockSpotifyAuthError extends Error {}

  return {
    pausePlayback: vi.fn(),
    seekPlayback: vi.fn(),
    startPlayback: vi.fn(),
    SpotifyAuthError: MockSpotifyAuthError,
  };
});

vi.mock("@/lib/spotify", () => spotifyMocks);

import { POST } from "@/app/api/spotify/play/route";

function request(body: Record<string, unknown>): NextRequest {
  return new NextRequest("http://localhost/api/spotify/play", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("playback route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("seeks to a validated integer position", async () => {
    const response = await POST(request({ action: "seek", positionMs: 42_750 }));

    expect(response.status).toBe(200);
    expect(spotifyMocks.seekPlayback).toHaveBeenCalledWith(42_750);
  });

  test("resumes playback without requiring a track URI", async () => {
    spotifyMocks.startPlayback.mockResolvedValueOnce({ ok: true });

    const response = await POST(request({ action: "play" }));

    expect(response.status).toBe(200);
    expect(spotifyMocks.startPlayback).toHaveBeenCalledWith(undefined);
  });

  test.each([NaN, -1, 1.5, "1000", null])(
    "rejects an invalid seek position: %s",
    async (positionMs) => {
      const response = await POST(request({ action: "seek", positionMs }));

      expect(response.status).toBe(400);
      expect(spotifyMocks.seekPlayback).not.toHaveBeenCalled();
    },
  );

  test("rejects unknown playback actions", async () => {
    const response = await POST(request({ action: "rewind" }));

    expect(response.status).toBe(400);
    expect(spotifyMocks.pausePlayback).not.toHaveBeenCalled();
    expect(spotifyMocks.startPlayback).not.toHaveBeenCalled();
  });
});
