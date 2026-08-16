# radioboxd

Rate albums, build a shelf. Local-only MVP — a native desktop app today,
structured so the same code becomes a mobile app later.

## Running it

```bash
npm start
```

Builds and opens the desktop app. For development with hot reload:

```bash
npm run dev
```

## Album data source

**Apple iTunes Search API** — the default, and it needs no API key.

We evaluated MusicBrainz (which you'd mentioned) and it is the better *database* —
open, canonical, community-run. But its cover art lives in the separate Cover Art
Archive, which is slow, frequently 404s, and is rate-limited to one request per
second. For a shelf app where the artwork *is* the interface, that's the wrong
trade. iTunes returns results in ~100ms with near-complete, high-resolution art,
including for obscure releases.

MusicBrainz is still available — switch to it on the Settings screen — and it
also needs no key.

### Adding a key

Settings has a provider picker. Choosing **Discogs**, **Last.fm**, or **Spotify**
reveals the key fields for that provider; keys are stored in the local database
and only ever sent to that provider. Search for these three is not implemented
yet — the fields and provider metadata are wired up so it's a small addition
in `src/services/musicApi.ts` (add a `search*` function and a `case` in the
router).

## Where your data lives

A SQLite database at `%APPDATA%/radioboxd/radioboxd.db`, via Node's built-in
`node:sqlite` — no native modules to compile. Ratings and settings only.

## Making this a mobile app

The code is split so this is a small job, not a rewrite:

- **`src/`** is 100% portable. No screen or component imports Electron, Node,
  or `fetch` directly.
- **`src/platform/`** is the seam. `types.ts` defines `PlatformAdapter`
  (storage + an HTTP primitive); `index.ts` picks an implementation at runtime.
  Two exist today: Electron (IPC → SQLite) and web (localStorage → fetch).
- **`electron/`** is the only desktop-specific code.

To ship on iOS/Android, add Capacitor and write one file —
`src/platform/storage.capacitor.ts` implementing `PlatformAdapter` with
Capacitor's SQLite and `CapacitorHttp` — then add a branch in
`src/platform/index.ts`. Capacitor wraps the exact same Vite build, so
nothing else changes.

The UI is already built for it: mobile-first layout, a phone-width column,
44px minimum touch targets, `safe-area-inset` padding for notched screens,
and a bottom sheet + tab bar rather than desktop-only patterns. The desktop
window opens at phone dimensions so you're always previewing the mobile design.

## Layout

```
electron/          desktop shell — window, IPC handlers, SQLite
  main.js          BrowserWindow + IPC
  preload.cjs      contextBridge (the only renderer↔Node channel)
  db.js            node:sqlite storage
src/
  platform/        the portability seam — swap adapters per platform
  services/        album providers (pure logic, shared everywhere)
  screens/         Profile (shelf), Search, Settings
  components/      StarRating, RatingSheet, AlbumArt, Icons
  styles/          theme.css (design tokens) + app.css
```
