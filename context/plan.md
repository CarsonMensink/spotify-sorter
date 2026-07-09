# Plan

## What we're building

A responsive web app that helps you sort songs from your Spotify **Liked Songs** or any **playlist** into destination playlists. Liked Songs can stay your inbox — a temporary holding area for tracks you haven't categorized yet — or you can pick any playlist as the source queue.

## Who it's for

You — a single user with 2,000+ liked songs who wants a comfortable workflow to empty the inbox over time.

## Problem it solves

Liked Songs has become an unmanageable pile. Adding a song is easy; deciding where it belongs is hard and slow in the native Spotify UI. This app surfaces one song at a time, lets you preview it, and file it into any playlist.

---

## Queue model — no database

**Spotify is the source of truth.** No queue state, no sync backend, no localStorage for progress.

On every load and after every sort action:

1. Fetch tracks from the selected source (liked songs or a chosen playlist), newest first
2. Show the **most recently added** track from that source
3. User previews, picks a destination playlist, optionally removes from source
4. Refetch — the next track appears automatically

Cross-device works naturally: open the app on any device and you always see your current newest like.

**Skip (session-only):** Defer a song without sorting by showing the next-most-recent like. Tracked in-memory for the session only; page refresh resets skips.

**Defaults:** Remove from source is **on** by default so the inbox/playlist shrinks as you sort.

**Source options:**
- **Liked Songs** — default inbox; toggle removes from likes after sorting
- **Any playlist** — pick a playlist as the source queue; toggle removes from that playlist after sorting (destination list excludes the source playlist)

---

## MVP — Core features

1. **Spotify login** — OAuth so the app can read liked songs and manage playlists.
2. **Source selection** — Sort from Liked Songs (default) or any user playlist.
3. **Single-track inbox** — Always show the most recently added track from the selected source.
4. **Preview before sort** — Play button; full in-app playback on desktop via Web Playback SDK; Spotify app fallback on mobile.
5. **All playlists as targets** — Fetch all user playlists; searchable scrollable list; click to sort.
6. **One-action sort** — Click playlist → add track → optionally remove from source → refetch next.
7. **Create playlist** — Create a new destination playlist inline while sorting.
8. **Progress tracking** — Remaining count from source (Spotify) + session sorted count (in-memory only).

## Non-goals (MVP)

- Multi-user accounts or hosting for others
- Auto-sorting by genre, mood, or ML
- Database or cross-device queue sync
- Keyboard shortcuts
- Playlist target configuration step
- Native mobile apps
- Offline mode
- Batch auto-sort rules

## Success criteria

- [ ] User can log in with Spotify and see the most recently liked song
- [ ] User can preview a track before choosing a playlist
- [ ] User can see and search all playlists without configuration
- [ ] User can sort via mouse/tap; next newest like appears after sort
- [ ] Liked count decreases when "remove from likes" is enabled
