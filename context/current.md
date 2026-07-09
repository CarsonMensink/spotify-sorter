# Current

## Status

**UI prototype in progress.** Next.js scaffolded; mock sort screen with 3 toggleable layout variations.

---

## What's done

- [x] Product goal and scope defined ([plan.md](plan.md))
- [x] UX flows and sort screen layout ([design.md](design.md))
- [x] System design and tech stack ([architecture.md](architecture.md))
- [x] Key tradeoffs documented ([decisions.md](decisions.md))
- [x] Next.js + TypeScript + Tailwind initialized
- [x] MVP UI prototype with realistic mock data (`/sort`)
- [x] Split panel layout (sole UI)
- [x] Create playlist option in playlist panel (mock)
- [x] Source selector: Liked Songs vs any playlist (mock)
- [x] Remove-from-source toggle (likes or playlist, mock)

---

## Implementation phases

### Phase 1 — Project setup
- [x] Initialize Next.js + TypeScript + Tailwind
- [ ] Add `.env.example` for Spotify credentials
- [ ] Register app in Spotify Developer Dashboard

### Phase 2 — Authentication
- [ ] Spotify OAuth with PKCE
- [ ] Tokens in httpOnly cookies + refresh

### Phase 3 — Sort screen
- [ ] Fetch newest liked song + total count
- [ ] Preview playback (Web Playback SDK + mobile fallback)
- [ ] Searchable all-playlists panel
- [ ] Sort action + optional unlike + refetch

### Phase 4 — Polish
- [ ] Session sorted counter, skip behavior
- [ ] Empty inbox state
- [ ] Error states (token expired, rate limit)
- [ ] Mobile responsive layout

---

## Blockers (before implementation)

- Spotify Developer app credentials (`SPOTIFY_CLIENT_ID`, `SPOTIFY_REDIRECT_URI`)
