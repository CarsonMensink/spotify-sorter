# Design

## Primary user flow

```
Login → Sort screen → Preview → Pick playlist → Next song
```

### 1. Login

- Landing page with a single CTA: **Connect Spotify**
- After OAuth, redirect to the sort screen

### 2. Sort screen (main experience)

**Layout — listen then file**

```
┌─────────────────────────────────────────┐
│  Liked songs: 2,147  ·  Sorted: 23      │
├──────────────────┬──────────────────────┤
│  Album art       │  🔍 Search playlists │
│  Title / Artist  │  ┌─────────────────┐ │
│  [ ▶ Play ]      │  │ Chill           │ │
│                  │  │ Workout         │ │
│  [Skip]          │  │ Focus           │ │
│  ☑ Remove like   │  │ ... scroll ...  │ │
└──────────────────┴──────────────────────┘
```

**Per-song actions**

| Action | Behavior |
|--------|----------|
| Play | Preview track in-app (desktop) or open in Spotify (mobile fallback) |
| Click playlist | Add song to playlist; optionally unlike; refetch next newest like |
| Skip | Show next-most-recent like for this session only (in-memory) |
| Remove like toggle | When on, unlike track after adding to playlist |

**Queue behavior**

- Spotify is the source of truth — always newest liked song first
- After sort, refetch from Spotify; next most recent like appears
- Skip uses session-only skipped-ID set; page refresh resets skips
- Play does not auto-advance

### 3. Empty inbox

- Celebration state when no liked songs remain
- CTA to re-check liked songs

---

## UI principles

1. **Preview before filing** — User should be able to hear the song before deciding
2. **Mouse/tap first** — Large clickable playlist targets; no keyboard required
3. **Minimal chrome** — No setup step; login goes straight to sort
4. **Visible progress** — Liked count always visible
5. **Responsive** — Stack vertically on mobile (track card on top, playlists below)

## Visual tone

- Dark theme (matches Spotify, easy on eyes for long sessions)
- Spotify green accent for primary actions
- High contrast text on album art fallback

## Error states

| State | UX |
|-------|-----|
| Token expired | Inline banner + re-auth button |
| Rate limited | Pause with message; retry automatically |
| Playlist add failed | Toast + stay on current song; allow retry |
| No liked songs | Empty inbox celebration state |
