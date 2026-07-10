import { SCOPES, SPOTIFY_AUTH } from "@/lib/spotify-constants";

const VERIFIER_KEY = "spotify_pkce_verifier";
const STATE_KEY = "spotify_oauth_state";

function base64UrlEncode(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function generateCodeVerifier(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function generateCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64UrlEncode(digest);
}

export function getSpotifyClientId(): string | null {
  return process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID ?? null;
}

export function getCanonicalAppUrl(currentUrl: string): string | null {
  const url = new URL(currentUrl);
  if (url.hostname !== "localhost") {
    return null;
  }

  url.hostname = "127.0.0.1";
  return url.toString();
}

export function getRedirectUri(): string {
  if (typeof window === "undefined") {
    return "";
  }
  // Spotify rejects "localhost" — loopback IP is required (see Spotify redirect URI docs).
  const origin = window.location.origin.replace("://localhost", "://127.0.0.1");
  return `${origin}/callback`;
}

/** Redirect the user to Spotify's login page (standard OAuth PKCE). */
export async function loginWithSpotify(): Promise<void> {
  const clientId = getSpotifyClientId();
  if (!clientId) {
    throw new Error("missing_client_id");
  }

  const verifier = generateCodeVerifier();
  const challenge = await generateCodeChallenge(verifier);
  const state = generateCodeVerifier();

  sessionStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(STATE_KEY, state);

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: getRedirectUri(),
    scope: SCOPES,
    code_challenge_method: "S256",
    code_challenge: challenge,
    state,
  });

  window.location.href = `${SPOTIFY_AUTH}/authorize?${params.toString()}`;
}

export function consumeOAuthSession(): {
  codeVerifier: string | null;
  expectedState: string | null;
} {
  const codeVerifier = sessionStorage.getItem(VERIFIER_KEY);
  const expectedState = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  return { codeVerifier, expectedState };
}
