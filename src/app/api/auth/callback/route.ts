import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens, setTokenCookies } from "@/lib/spotify";
import { getServerConfigError } from "@/lib/spotify-constants";
import { getSpotifyRedirectUri } from "@/lib/app-url";

interface CallbackBody {
  code?: string;
  codeVerifier?: string;
}

export async function POST(request: NextRequest) {
  const configError = getServerConfigError();
  if (configError) {
    return NextResponse.json({ error: configError }, { status: 500 });
  }

  let body: CallbackBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { code, codeVerifier } = body;

  if (!code || !codeVerifier) {
    return NextResponse.json({ error: "Missing OAuth parameters" }, { status: 400 });
  }

  try {
    const tokens = await exchangeCodeForTokens(
      code,
      codeVerifier,
      getSpotifyRedirectUri(
        process.env.NODE_ENV,
        process.env.NEXT_PUBLIC_APP_URL,
        request.nextUrl.origin,
      ),
    );
    await setTokenCookies(tokens);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Auth callback error:", error);
    return NextResponse.json({ error: "Failed to complete Spotify login" }, { status: 500 });
  }
}
