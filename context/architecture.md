# Architecture

## System overview

```
┌──────────────┐     OAuth      ┌─────────────────┐
│   Browser    │◄──────────────►│  Spotify Auth   │
│  (React app) │                └─────────────────┘
└──────┬───────┘
       │ HTTPS
       ▼
┌──────────────┐     REST       ┌─────────────────┐
│  Next.js API │◄──────────────►│  Spotify Web    │
│   routes     │                │  API            │
└──────────────┘                └─────────────────┘
```

Single-user personal app. **No database** — Spotify liked songs is the queue. Session state is in-memory only (skipped IDs, sorted count).

---

## Tech stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Framework | Next.js (App Router) | API routes for OAuth; responsive React UI |
| Language | TypeScript | Type safety for Spotify API shapes |
| Styling | Tailwind CSS | Rapid UI iteration |
| Auth | Spotify Authorization Code + PKCE | No client secret in browser |
| Playback | Web Playback SDK (desktop); deep link (mobile) | Full preview with Premium |
| State | In-memory React state only | Spotify is source of truth |

---

## Spotify API usage

### Scopes

- `user-library-read` — fetch liked songs
- `user-library-modify` — remove from liked songs
- `playlist-read-private` — list user's playlists
- `playlist-modify-private` — add tracks to playlists
- `user-modify-playback-state` — Web Playback SDK

### Key endpoints

| Operation | Endpoint |
|-----------|----------|
| Get liked songs | `GET /me/tracks?limit=50` (newest first) |
| Get playlists | `GET /me/playlists` (paginate all) |
| Add to playlist | `POST /playlists/{id}/tracks` |
| Unlike track | `DELETE /me/tracks` |

---

## App structure

```
app/
  page.tsx                    # Landing / login
  sort/page.tsx               # Main sort UI
  api/
    auth/login/route.ts       # Start OAuth
    auth/callback/route.ts    # OAuth callback
    auth/logout/route.ts      # Clear session
    spotify/liked/route.ts    # Fetch newest liked songs
    spotify/playlists/route.ts
    spotify/sort/route.ts     # Add to playlist + optional unlike
    spotify/token/route.ts    # Access token for Web Playback SDK
lib/
  spotify.ts                  # API helpers, token refresh
  types.ts                    # Spotify types
components/
  TrackCard.tsx
  PlaylistList.tsx
  SpotifyPlayer.tsx
```

---

## Data flow — sort action

1. User clicks a playlist
2. Client calls `POST /api/spotify/sort` with `{ trackId, playlistId, removeFromLikes }`
3. API route uses stored access token to add track and optionally unlike
4. Client refetches liked songs — next newest like appears

---

## Auth & secrets

- `SPOTIFY_CLIENT_ID` — env var
- `SPOTIFY_REDIRECT_URI` — env var
- Access + refresh tokens stored in httpOnly cookies
- No database

---

## Performance targets

- First song visible within 3s of login
- Playlists loaded once per session
- Background refetch after sort should feel instant
