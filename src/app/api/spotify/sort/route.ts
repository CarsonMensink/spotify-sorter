import { NextRequest, NextResponse } from "next/server";
import {
  addTrackToPlaylist,
  createPlaylist,
  removeTrackFromLikes,
  removeTrackFromPlaylist,
  SpotifyAuthError,
} from "@/lib/spotify";

interface SortRequestBody {
  action?: "sort" | "create-playlist" | "discard-liked" | "discard-playlist";
  trackId?: string;
  trackUri?: string;
  playlistId?: string;
  removeFromSource?: boolean;
  sourceType?: "liked" | "playlist";
  sourcePlaylistId?: string;
  name?: string;
}

export async function POST(request: NextRequest) {
  let body: SortRequestBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    if (body.action === "create-playlist") {
      if (!body.name?.trim()) {
        return NextResponse.json({ error: "Playlist name is required" }, { status: 400 });
      }

      const playlist = await createPlaylist(body.name.trim());
      return NextResponse.json({ playlist });
    }

    if (body.action === "discard-liked") {
      if (!body.trackUri) {
        return NextResponse.json({ error: "trackUri is required" }, { status: 400 });
      }

      await removeTrackFromLikes(body.trackUri);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "discard-playlist") {
      if (!body.trackUri || !body.sourcePlaylistId) {
        return NextResponse.json(
          { error: "trackUri and sourcePlaylistId are required" },
          { status: 400 },
        );
      }

      await removeTrackFromPlaylist(body.sourcePlaylistId, body.trackUri);
      return NextResponse.json({ ok: true });
    }

    const { trackId, trackUri, playlistId, removeFromSource, sourceType, sourcePlaylistId } = body;

    if (!trackId || !trackUri || !playlistId) {
      return NextResponse.json({ error: "Missing sort parameters" }, { status: 400 });
    }

    await addTrackToPlaylist(playlistId, trackUri);

    if (removeFromSource) {
      if (sourceType === "playlist" && sourcePlaylistId) {
        await removeTrackFromPlaylist(sourcePlaylistId, trackUri);
      } else {
        await removeTrackFromLikes(trackUri);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Sort action error:", error);
    return NextResponse.json({ error: "Failed to complete sort action" }, { status: 500 });
  }
}
