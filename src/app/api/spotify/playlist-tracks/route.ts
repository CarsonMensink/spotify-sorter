import { NextRequest, NextResponse } from "next/server";
import { fetchPlaylistTracks, SpotifyAuthError } from "@/lib/spotify";

export async function GET(request: NextRequest) {
  const playlistId = request.nextUrl.searchParams.get("playlistId");

  if (!playlistId) {
    return NextResponse.json({ error: "playlistId is required" }, { status: 400 });
  }

  try {
    const data = await fetchPlaylistTracks(playlistId, 50);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Playlist tracks error:", error);
    return NextResponse.json({ error: "Failed to fetch playlist tracks" }, { status: 500 });
  }
}
