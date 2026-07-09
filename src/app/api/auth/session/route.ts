import { NextResponse } from "next/server";
import {
  fetchCurrentUser,
  fetchLikedTracks,
  getValidAccessToken,
  SpotifyAuthError,
} from "@/lib/spotify";

export async function GET() {
  try {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
      return NextResponse.json({ authenticated: false });
    }

    const [user, liked] = await Promise.all([
      fetchCurrentUser(),
      fetchLikedTracks(1),
    ]);

    return NextResponse.json({
      authenticated: true,
      displayName: user.display_name ?? "Spotify User",
      likedCount: liked.total,
    });
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ authenticated: false });
    }

    console.error("Session check error:", error);
    return NextResponse.json({ error: "Failed to check session" }, { status: 500 });
  }
}
