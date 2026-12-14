# Planned

## Before any release (blocking)
- **Own name and identity**: name Rungly, slug `rungly`, id `com.morysoft.rungly` and the icon chosen 2026-12-14; the
  new app uses them. Still to do: an official trademark search (USPTO, EUIPO, WIPO) and store search; the repo and the test path were renamed on 2026-12-14 (the Firebase
  project keeps its id `rack-o`: ids never change; remove the old `/rack-o/dev/` copy when no tester uses it); the rules text in our own words is in the new app (How to play)
  and waits for the user's approval; the old React app keeps its texts until it is retired.
- **Build backend v2** (`backend.md`), which secures the API (Firebase ID token checked in PHP) and hides private
  data (deck only in MariaDB, each rack readable only by its player). Order: MariaDB tables and the rules module
  with tests (done 2026-12-13, `feature/backend-v2`) → API endpoints (done 2026-12-13, tested locally; account
  deletion waits for the Firebase admin calls) → live writes, database rules and account deletion (done 2026-12-13,
  tested locally with a fake Google; not deployed) → the new app in `app/` (MVP built 2026-12-14: sign-in, rooms, lobby,
  table, round and match end, scores, settings) and its test deploy to `/rungly/dev/` (first `/rack-o/dev/`) (waits for the test database and
  the rules, both the user's) →
  import of today's data (the user checks it) → remove the 2023 API and the old Firebase nodes.
  Open: a separate Firebase project for the test environment; where the API lives once the game has its own slug.
  Before going live (the user): create the test database in cPanel; the test Firebase project; deploy the rules
  there first; test the rules in the Firebase emulator (needs Java) or on the test project.
  Later: remove the live entries of rooms that stay open but idle (for example 30 days without a change).
- **Privacy**: remove Firebase Analytics or put it behind the studio consent; account deletion; privacy policy,
  terms, support and delete-data pages; store data-safety answers (accounts and gameplay data leave the device).
- Make the GitHub repo private.

## Moving to the studio rules (backlog)
- Web stack (`Morysoft.Studio/docs/web/`): TypeScript, Preact, hash routing, PWA (decided 2026-12-13).
- Fix the known rule issues in `game-rules.md` (winner one move late, moves after a win, "New game" for everyone,
  player limits on the server): all handled by backend v2.
- Studio basics: Settings (sound, vibration, language, privacy, support, version, 7 taps for developer options), the
  six languages, About; versions `major.minor.build` (package.json says 1.0.0).
- Design: Interface and Gameplay canvases; studio standards (zoom allowed, no `alert()`, safe areas, 48 px targets,
  reduced motion).
- Assets of our own or with a known licence: emoji pictures (hot-linked from Facebook's CDN), background images,
  self-hosted fonts and icons; QR code generated locally instead of `api.qrserver.com`.
- Site at `{slug}.mory-soft.com` and test build at `studio.mory-soft.com/{slug}/dev/`; retire `rack-o.web.app`.
- Clean up the PHP interface of 2023 (dated copies such as `index-2023-07-25-02-25.php`) once the API is replaced.
- `.gitattributes` from the studio template.

## Ideas
- New app: room menu. (Languages, About, offline and updates, developer mode: built 2026-12-14.)
- Developer mode in online rooms (today it only touches games with bots).
- Rematch in the same room; push notification on your turn.

## Dropped
- (none)
