# Docs

| File | Holds |
|---|---|
| [game-rules.md](game-rules.md) | The rules as the server runs them, scoring, and known rule issues |
| [architecture.md](architecture.md) | React app, PHP game API, Firebase data, actions, known technical issues |
| [backend.md](backend.md) | Approved backend v2 (not built): MariaDB tables, Firebase live layout and rules, API, move flow |
| [push.md](push.md) | Push notifications with FCM: design (approved), server and app on the test site, not yet tried on a device |
| [design.md](design.md) | Look as built: theme tokens, fonts, screens, components |
| [decisions.md](decisions.md) | Dated decisions with reasons |
| [planned.md](planned.md) | Not built yet: moving to the studio rules, fixes, ideas |
| [store-listing.md](store-listing.md) | Store texts and forms (none yet: the game has no store listing) |
| [credits.md](credits.md) | Third-party assets and libraries, with source and licence |

## Keeping them true
- A change to a rule, the scoring, an API action or the data shape updates `game-rules.md` or `architecture.md` in the
  same commit. Scoring lives twice (PHP `score()` in `functions.php`, `src/utils/scoring.js`): change both.
- A decision goes to `decisions.md` with its date and reason; `AGENTS.md` keeps one line for it.
- A new asset, font, icon set or library goes to `credits.md`.
