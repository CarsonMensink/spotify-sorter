import { NextResponse } from "next/server";
import { getValidAccessToken, SpotifyAuthError } from "@/lib/spotify";

export async function GET() {
  try {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
      throw new SpotifyAuthError("Not authenticated");
    }

    return NextResponse.json({ accessToken });
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Token route error:", error);
    return NextResponse.json({ error: "Failed to get access token" }, { status: 500 });
  }
}
