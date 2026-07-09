# Decisions

## D1 — Responsive web app

**Decision:** Build a responsive web app for phone, laptop, and desktop.

**Why:** One codebase; OAuth is well-documented; works cross-device without native apps.

**Tradeoff:** Mobile in-browser playback is limited; use Spotify app fallback on mobile.

---

## D2 — Liked Songs as inbox

**Decision:** Treat Liked Songs as a staging area. After sorting, optionally remove the track from likes.

**Why:** Matches the user's mental model — likes = "not yet filed."

**Tradeoff:** User must enable "remove from likes" or inbox never shrinks.

---

## D3 — Manual sort only

**Decision:** User picks the destination for every song.

**Why:** Playlist meaning is personal; ML adds complexity without clear MVP value.

**Tradeoff:** Slower than auto-sort, but accurate and trustworthy.

---

## D4 — All playlists, search + click

**Decision:** Show all user playlists with search; no setup or configuration step.

**Why:** User doesn't want to pre-select targets; playlist count stays manageable.

**Tradeoff:** UI needs search/filter for users with many playlists.

---

## D5 — No database

**Decision:** No database, no localStorage for queue state. Spotify is the source of truth.

**Why:** Simplest architecture; cross-device works naturally by refetching from Spotify.

**Tradeoff:** Skip state is session-only; page refresh resets skips.

---

## D6 — Always newest liked first

**Decision:** Always surface the most recently liked song; refetch after each sort.

**Why:** User preference; no queue management needed.

**Tradeoff:** Cannot sort oldest-first without a future toggle.

---

## D7 — Optimistic UI on playlist click

**Decision:** Show loading state on sort; refetch on success.

**Why:** Clear feedback; Spotify refetch is fast enough.

**Tradeoff:** Brief wait after click before next song appears.

---

## D9 — Preview before sort

**Decision:** User can preview/listen before choosing a playlist.

**Why:** User may not recognize a song by title alone.

**Tradeoff:** Adds Web Playback SDK complexity; mobile needs fallback.

---

## D10 — Next.js with API route proxy

**Decision:** Proxy Spotify API calls through Next.js API routes.

**Why:** Keeps tokens server-side; avoids CORS issues.

**Tradeoff:** Requires a running server (local or Vercel).
