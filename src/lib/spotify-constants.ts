export const SPOTIFY_API = "https://api.spotify.com/v1";
export const SPOTIFY_AUTH = "https://accounts.spotify.com";

export const SCOPES = [
  "user-library-read",
  "user-library-modify",
  "playlist-read-private",
  "playlist-modify-private",
  "user-modify-playback-state",
].join(" ");

export function getServerClientId(): string {
  const clientId =
    process.env.SPOTIFY_CLIENT_ID ?? process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
  if (!clientId) {
    throw new Error("SPOTIFY_CLIENT_ID is not configured");
  }
  return clientId;
}

export function getServerConfigError(): string | null {
  if (process.env.SPOTIFY_CLIENT_ID || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID) {
    return null;
  }
  return "Add NEXT_PUBLIC_SPOTIFY_CLIENT_ID to .env.local (one-time Spotify Developer app setup).";
}
