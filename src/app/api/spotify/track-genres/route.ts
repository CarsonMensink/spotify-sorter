import { NextRequest, NextResponse } from "next/server";
import { fetchArtistsGenresMap, SpotifyAuthError } from "@/lib/spotify";

export async function GET(request: NextRequest) {
  const artistIds = request.nextUrl.searchParams.get("artistIds");

  if (!artistIds) {
    return NextResponse.json({ error: "artistIds is required" }, { status: 400 });
  }

  const ids = artistIds.split(",").filter(Boolean);
  if (ids.length === 0) {
    return NextResponse.json({ artistGenres: {} });
  }

  try {
    const artistGenres = await fetchArtistsGenresMap(ids);
    return NextResponse.json({ artistGenres });
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Track genres error:", error);
    return NextResponse.json({ error: "Failed to fetch track genres" }, { status: 500 });
  }
}
