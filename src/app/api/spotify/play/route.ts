import { NextRequest, NextResponse } from "next/server";
import { pausePlayback, seekPlayback, SpotifyAuthError, startPlayback } from "@/lib/spotify";

interface PlayRequestBody {
  action: "play" | "pause" | "seek";
  positionMs?: number;
  trackUri?: string;
}

export async function POST(request: NextRequest) {
  let body: PlayRequestBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    if (body.action === "pause") {
      await pausePlayback();
      return NextResponse.json({ ok: true });
    }

    if (body.action === "seek") {
      if (!Number.isInteger(body.positionMs) || (body.positionMs ?? -1) < 0) {
        return NextResponse.json({ error: "positionMs must be a non-negative integer" }, { status: 400 });
      }

      await seekPlayback(body.positionMs as number);
      return NextResponse.json({ ok: true });
    }

    if (body.action !== "play") {
      return NextResponse.json({ error: "Invalid playback action" }, { status: 400 });
    }

    const result = await startPlayback(body.trackUri);

    if (!result.ok) {
      return NextResponse.json({ ok: false, reason: result.reason });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof SpotifyAuthError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Playback error:", error);
    return NextResponse.json({ error: "Failed to control playback" }, { status: 500 });
  }
}
