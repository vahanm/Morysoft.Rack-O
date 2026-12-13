# Planned

## Before any release (blocking)
- **Own name and identity**: a new name, slug, id and repo name (studio registry first); rewrite `RulesView.jsx`,
  `home.php`, `manifest.json`, titles and share texts in our own words; decide which rules to change.
- **Secure the API**: send the Firebase ID token with every action and verify it in PHP; stop trusting `player`.
- **Hide private data**: other racks and the deck order must not reach other clients (server-side views or database
  rules), so the room settings mean something.
- **Privacy**: remove Firebase Analytics or put it behind the studio consent; account deletion; privacy policy,
  terms, support and delete-data pages; store data-safety answers (accounts and gameplay data leave the device).
- Make the GitHub repo private.

## Moving to the studio rules (backlog)
- Web stack (`Morysoft.Studio/docs/web/`): TypeScript, PWA; decide whether to keep Firebase or move to the studio
  backend; move the game server off `extract($_GET)` PHP.
- Rules on the server only, pure and tested; one scoring implementation shared by server and client.
- Fix the known rule issues in `game-rules.md` (winner one move late, moves after a win, "New game" for everyone,
  player limits on the server).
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
- Play against the computer; rematch in the same room; push notification on your turn.

## Dropped
- (none)
