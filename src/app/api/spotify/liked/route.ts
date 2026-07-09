import { NextResponse } from "next/server";
import { fetchLikedTracks, SpotifyAuthError } from "@/lib/spotify";

export async function GET() {
  try {
    const data = await fetchLikedTracks(50);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Liked tracks error:", error);
    return NextResponse.json({ error: "Failed to fetch liked songs" }, { status: 500 });
  }
}
