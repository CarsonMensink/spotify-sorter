import { NextResponse } from "next/server";
import { fetchAllPlaylists, SpotifyAuthError } from "@/lib/spotify";

export async function GET() {
  try {
    const playlists = await fetchAllPlaylists();
    return NextResponse.json({ playlists });
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Playlists error:", error);
    return NextResponse.json({ error: "Failed to fetch playlists" }, { status: 500 });
  }
}
