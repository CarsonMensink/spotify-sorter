import { cookies } from "next/headers";
import { getPlaylistStyle } from "@/lib/playlist-style";
import { tokenizeName } from "@/lib/tokenize";
import { getServerClientId, SPOTIFY_API, SPOTIFY_AUTH } from "@/lib/spotify-constants";
import type { Playlist, Track } from "@/lib/types";

export { SCOPES, SPOTIFY_API, SPOTIFY_AUTH } from "@/lib/spotify-constants";

const COOKIE_ACCESS_TOKEN = "spotify_access_token";
const COOKIE_REFRESH_TOKEN = "spotify_refresh_token";
const COOKIE_TOKEN_EXPIRES = "spotify_token_expires_at";

const TOKEN_REFRESH_BUFFER_MS = 60_000;

interface SpotifyTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface SpotifyImage {
  url: string;
}

interface SpotifyArtist {
  id: string;
  name: string;
}

interface SpotifyArtistFull {
  id: string;
  genres: string[];
}

interface SpotifyAlbum {
  name: string;
  images: SpotifyImage[];
}

interface SpotifyTrackObject {
  id: string;
  uri: string;
  name: string;
  duration_ms: number;
  album: SpotifyAlbum;
  artists: SpotifyArtist[];
}

interface SpotifySavedTrack {
  added_at: string;
  track: SpotifyTrackObject | null;
}

interface SpotifyPlaylistItem {
  id: string;
  name: string;
  tracks: { total: number };
  owner?: { id: string };
  collaborative?: boolean;
}

interface SpotifyPaging<T> {
  items: T[];
  total: number;
  next: string | null;
}

interface SpotifyUser {
  id: string;
  display_name: string | null;
}

export async function setTokenCookies(tokens: {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}): Promise<void> {
  const cookieStore = await cookies();
  const expiresAt = Date.now() + tokens.expires_in * 1000;

  cookieStore.set(COOKIE_ACCESS_TOKEN, tokens.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: tokens.expires_in,
  });

  cookieStore.set(COOKIE_TOKEN_EXPIRES, String(expiresAt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  if (tokens.refresh_token) {
    cookieStore.set(COOKIE_REFRESH_TOKEN, tokens.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export async function clearTokenCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_ACCESS_TOKEN);
  cookieStore.delete(COOKIE_REFRESH_TOKEN);
  cookieStore.delete(COOKIE_TOKEN_EXPIRES);
}

async function readTokensFromCookies(): Promise<SpotifyTokens | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(COOKIE_ACCESS_TOKEN)?.value;
  const refreshToken = cookieStore.get(COOKIE_REFRESH_TOKEN)?.value;
  const expiresAt = Number(cookieStore.get(COOKIE_TOKEN_EXPIRES)?.value ?? 0);

  if (!accessToken || !refreshToken) {
    return null;
  }

  return { accessToken, refreshToken, expiresAt };
}

export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string,
  redirectUri: string,
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: getServerClientId(),
    code_verifier: codeVerifier,
  });

  const response = await fetch(`${SPOTIFY_AUTH}/api/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  return response.json();
}

async function refreshAccessToken(refreshToken: string): Promise<{
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: getServerClientId(),
  });

  const response = await fetch(`${SPOTIFY_AUTH}/api/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token refresh failed: ${error}`);
  }

  return response.json();
}

export async function getValidAccessToken(): Promise<string | null> {
  const tokens = await readTokensFromCookies();
  if (!tokens) return null;

  if (tokens.expiresAt - Date.now() > TOKEN_REFRESH_BUFFER_MS) {
    return tokens.accessToken;
  }

  try {
    const refreshed = await refreshAccessToken(tokens.refreshToken);
    await setTokenCookies({
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token ?? tokens.refreshToken,
      expires_in: refreshed.expires_in,
    });
    return refreshed.access_token;
  } catch {
    await clearTokenCookies();
    return null;
  }
}

export async function spotifyFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    throw new SpotifyAuthError("Not authenticated");
  }

  const response = await fetch(`${SPOTIFY_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (response.status === 401) {
    await clearTokenCookies();
    throw new SpotifyAuthError("Session expired");
  }

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Spotify API error (${response.status}): ${error}`);
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text.trim()) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export class SpotifyAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpotifyAuthError";
  }
}

const ART_GRADIENTS = [
  "from-violet-600 via-fuchsia-500 to-orange-400",
  "from-emerald-700 via-teal-500 to-cyan-300",
  "from-rose-600 via-pink-500 to-amber-300",
  "from-slate-700 via-indigo-600 to-purple-400",
  "from-red-600 via-orange-500 to-yellow-400",
];

export function mapSpotifyTrack(item: SpotifySavedTrack, index = 0): Track | null {
  const track = item.track;
  if (!track?.id) return null;

  return {
    id: track.id,
    uri: track.uri,
    title: track.name,
    artist: track.artists.map((artist) => artist.name).join(", "),
    artistIds: track.artists.map((artist) => artist.id),
    album: track.album.name,
    durationMs: track.duration_ms,
    addedAt: item.added_at,
    imageUrl: track.album.images[0]?.url,
    artGradient: ART_GRADIENTS[index % ART_GRADIENTS.length],
  };
}

export function mapSpotifyPlaylist(
  playlist: SpotifyPlaylistItem,
  currentUserId?: string,
): Playlist {
  const style = getPlaylistStyle(playlist.id);
  const ownerId = playlist.owner?.id ?? null;
  const collaborative = playlist.collaborative ?? false;
  return {
    id: playlist.id,
    name: playlist.name,
    nameTokens: tokenizeName(playlist.name),
    trackCount: playlist.tracks.total,
    emoji: style.emoji,
    color: style.color,
    ownerId,
    collaborative,
    relationship:
      collaborative || (currentUserId !== undefined && ownerId === currentUserId)
        ? "ownedOrCollaborative"
        : "saved",
  };
}

export async function fetchLikedTracks(limit = 50): Promise<{ tracks: Track[]; total: number }> {
  const data = await spotifyFetch<SpotifyPaging<SpotifySavedTrack>>(
    `/me/tracks?limit=${limit}`,
  );

  const tracks = data.items
    .map((item, index) => mapSpotifyTrack(item, index))
    .filter((track): track is Track => track !== null);

  return { tracks, total: data.total };
}

interface SpotifyPlaylistTrackItem {
  added_at: string;
  track?: SpotifyTrackObject | null;
  item?: SpotifyTrackObject | null;
}

export async function fetchPlaylistTracks(
  playlistId: string,
  limit = 50,
): Promise<{ tracks: Track[]; total: number }> {
  const data = await spotifyFetch<SpotifyPaging<SpotifyPlaylistTrackItem>>(
    `/playlists/${playlistId}/items?limit=${limit}`,
  );

  const tracks = data.items
    .map((entry, index) =>
      mapSpotifyTrack({ added_at: entry.added_at, track: entry.track ?? entry.item ?? null }, index),
    )
    .filter((track): track is Track => track !== null);

  return { tracks, total: data.total };
}

export async function fetchAllPlaylists(): Promise<Playlist[]> {
  const currentUser = await fetchCurrentUser();
  const playlists: Playlist[] = [];
  let url: string | null = "/me/playlists?limit=50";

  while (url) {
    const data: SpotifyPaging<SpotifyPlaylistItem> = await spotifyFetch(url);
    playlists.push(...data.items.map((playlist) => mapSpotifyPlaylist(playlist, currentUser.id)));
    url = data.next ? data.next.replace(SPOTIFY_API, "") : null;
  }

  return playlists;
}

export async function fetchCurrentUser(): Promise<SpotifyUser> {
  return spotifyFetch<SpotifyUser>("/me");
}

export async function createPlaylist(name: string): Promise<Playlist> {
  const [playlist, currentUser] = await Promise.all([
    spotifyFetch<SpotifyPlaylistItem>("/me/playlists", {
    method: "POST",
    body: JSON.stringify({
      name,
      public: false,
      collaborative: false,
    }),
    }),
    fetchCurrentUser(),
  ]);

  return mapSpotifyPlaylist(
    { ...playlist, owner: playlist.owner ?? { id: currentUser.id } },
    currentUser.id,
  );
}

export async function addTrackToPlaylist(playlistId: string, trackUri: string): Promise<void> {
  await spotifyFetch(`/playlists/${playlistId}/items`, {
    method: "POST",
    body: JSON.stringify({ uris: [trackUri] }),
  });
}

export async function removeTrackFromLikes(trackUri: string): Promise<void> {
  await spotifyFetch(`/me/library?uris=${encodeURIComponent(trackUri)}`, {
    method: "DELETE",
  });
}

export async function removeTrackFromPlaylist(
  playlistId: string,
  trackUri: string,
): Promise<void> {
  await spotifyFetch(`/playlists/${playlistId}/items`, {
    method: "DELETE",
    body: JSON.stringify({ items: [{ uri: trackUri }] }),
  });
}

export type PlaybackResult = { ok: true } | { ok: false; reason: "no_device" };

export async function startPlayback(trackUri?: string): Promise<PlaybackResult> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    throw new SpotifyAuthError("Not authenticated");
  }

  const response = await fetch(`${SPOTIFY_API}/me/player/play`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: trackUri ? JSON.stringify({ uris: [trackUri] }) : undefined,
  });

  if (response.status === 401) {
    await clearTokenCookies();
    throw new SpotifyAuthError("Session expired");
  }

  if (response.status === 204) {
    return { ok: true };
  }

  if (response.status === 404) {
    return { ok: false, reason: "no_device" };
  }

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Spotify playback error (${response.status}): ${error}`);
  }

  return { ok: true };
}

export async function pausePlayback(): Promise<void> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    throw new SpotifyAuthError("Not authenticated");
  }

  const response = await fetch(`${SPOTIFY_API}/me/player/pause`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (response.status === 401) {
    await clearTokenCookies();
    throw new SpotifyAuthError("Session expired");
  }

  if (response.status === 404) {
    return;
  }

  if (!response.ok && response.status !== 204) {
    const error = await response.text();
    throw new Error(`Spotify playback error (${response.status}): ${error}`);
  }
}

export async function seekPlayback(positionMs: number): Promise<void> {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    throw new SpotifyAuthError("Not authenticated");
  }

  const response = await fetch(`${SPOTIFY_API}/me/player/seek?position_ms=${positionMs}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (response.status === 401) {
    await clearTokenCookies();
    throw new SpotifyAuthError("Session expired");
  }

  if (response.status === 404) {
    throw new Error("No active Spotify device");
  }

  if (!response.ok && response.status !== 204) {
    const error = await response.text();
    throw new Error(`Spotify playback error (${response.status}): ${error}`);
  }
}

export async function fetchArtistsGenresMap(
  artistIds: string[],
): Promise<Record<string, string[]>> {
  const uniqueIds = [...new Set(artistIds.filter(Boolean))];
  const result: Record<string, string[]> = {};

  for (let i = 0; i < uniqueIds.length; i += 50) {
    const chunk = uniqueIds.slice(i, i + 50);
    const data = await spotifyFetch<{ artists: (SpotifyArtistFull | null)[] }>(
      `/artists?ids=${chunk.join(",")}`,
    );

    for (let j = 0; j < chunk.length; j++) {
      result[chunk[j]] = data.artists[j]?.genres ?? [];
    }
  }

  return result;
}
