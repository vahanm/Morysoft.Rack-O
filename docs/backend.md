# Backend design (v2)

Status: **design approved 2026-12-13; being built on `feature/backend-v2`.** Done: the tables
(`server/api/private/schema.php`) and the rules module (`server/api/private/rules.php`), with tests (`npm run
test:server`). Not built: the API, the live writes, the app. The running game still uses the 2023 API
(`architecture.md`).
Decisions behind it: `decisions.md` (2026-12-13).

## Principle
- **MariaDB (PHP on the studio host) is the master copy** of everything: players, rooms, members, matches, rounds,
  racks, the deck, moves and history. The rules run only there.
- **Firebase Realtime Database is a live channel only** for games in play: PHP writes what each player may see after
  every change, players' apps only read it. It holds nothing that cannot be rebuilt from MariaDB, and never the deck order
  or another player's rack (unless the room shows racks).
- **Firebase Auth stays for login** (email and password, existing accounts keep working). PHP checks the Firebase ID
  token on every request; the Firebase uid is the player id in MariaDB.
- No Cloud Functions, so Firebase's free (Spark) plan is enough.

```
app ──POST /api/v1/move.php (Bearer ID token)──► PHP ──transaction──► MariaDB (master copy)
 ▲                                                  │
 │ live reads (own room table, own rack)            └─one multi-path PATCH──► Firebase RTDB  live/…
 └──────────────────────────────────────────────────────────────────────────────┘
```

## MariaDB tables
InnoDB, `utf8mb4`, times in UTC (`DATETIME`). PHP 7.4 compatible, as the studio backend. Cards are numbers 1–60;
lists of cards are JSON arrays in `TEXT` columns (small, always read whole). Schema style as in the studio backend
(`Morysoft.Studio/site/server/api/private/schema.php`): add columns, never rename or drop. The code is
`server/api/private/schema.php`; `ensure_schema()` (`db.php`) creates what is missing and is safe to run again.
Auto-increment ids are `BIGINT UNSIGNED`, as are the columns that point to them.

### `players`: one row per Firebase account that has used the game
| Column | Type | Notes |
|---|---|---|
| `uid` | `VARCHAR(128) NOT NULL PRIMARY KEY` | Firebase uid (`sub` of the ID token) |
| `name` | `VARCHAR(40) NOT NULL` | display name; default "Player" + 4 digits |
| `emoji` | `VARCHAR(16) NULL` | avatar emoji code |
| `created_at` | `DATETIME NOT NULL` | |
| `last_seen_at` | `DATETIME NOT NULL` | updated at most once an hour |

The email stays in Firebase Auth only; MariaDB never stores it.

### `rooms`
| Column | Type | Notes |
|---|---|---|
| `id` | `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY` | internal |
| `code` | `CHAR(12) NOT NULL UNIQUE` | random (`random_bytes`, base32): invite link `?join={code}` and the Firebase key |
| `name` | `VARCHAR(60) NOT NULL` | |
| `organizer_uid` | `VARCHAR(128) NOT NULL` | |
| `max_players` | `TINYINT UNSIGNED NOT NULL DEFAULT 4` | 2–4 |
| `show_deck` | `TINYINT(1) NOT NULL DEFAULT 0` | room settings (were `show_closed_cards` …) |
| `show_drawn` | `TINYINT(1) NOT NULL DEFAULT 1` | others see the drawn card |
| `show_discards` | `TINYINT(1) NOT NULL DEFAULT 1` | the whole discard pile, not only its top |
| `show_racks` | `TINYINT(1) NOT NULL DEFAULT 0` | others' racks |
| `show_scores` | `TINYINT(1) NOT NULL DEFAULT 1` | others' round scores |
| `target_score` | `SMALLINT UNSIGNED NOT NULL DEFAULT 500` | match target |
| `current_round_id` | `INT UNSIGNED NULL` | the round in play, NULL in the lobby or between matches |
| `created_at` | `DATETIME NOT NULL` | |
| `closed_at` | `DATETIME NULL` | the organizer closed it; no new rounds |

Index: `organizer_uid`.

### `room_players`: members, in seat (turn) order
| Column | Type | Notes |
|---|---|---|
| `room_id` | `INT UNSIGNED NOT NULL` | |
| `uid` | `VARCHAR(128) NOT NULL` | |
| `seat` | `TINYINT UNSIGNED NOT NULL` | 0…3, join order; turn order follows it |
| `joined_at` | `DATETIME NOT NULL` | |
| `left_at` | `DATETIME NULL` | left the room; kept for the history |

Primary key `(room_id, uid)`; unique `(room_id, seat)`; index `uid` (a player's rooms).

### `matches`: rounds played to the target score
| Column | Type | Notes |
|---|---|---|
| `id` | `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY` | |
| `room_id` | `INT UNSIGNED NOT NULL` | |
| `number` | `SMALLINT UNSIGNED NOT NULL` | 1, 2, … in the room |
| `started_at` | `DATETIME NOT NULL` | |
| `ended_at` | `DATETIME NULL` | |
| `winner_uid` | `VARCHAR(128) NULL` | highest total at or above the target |

Unique `(room_id, number)`.

### `rounds`: one deal
| Column | Type | Notes |
|---|---|---|
| `id` | `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY` | |
| `match_id` | `INT UNSIGNED NOT NULL` | |
| `room_id` | `INT UNSIGNED NOT NULL` | |
| `number` | `SMALLINT UNSIGNED NOT NULL` | in the match |
| `players` | `TINYINT UNSIGNED NOT NULL` | 2–4 at the deal |
| `deck_size` | `TINYINT UNSIGNED NOT NULL` | `20 + 10 × players` |
| `seed` | `INT UNSIGNED NOT NULL` | shuffle seed (`random_int`); with `moves` it replays the round |
| `status` | `VARCHAR(10) NOT NULL` | `playing`, `won`, `ended` (stopped without a winner) |
| `turn_uid` | `VARCHAR(128) NULL` | NULL once over |
| `move_no` | `INT UNSIGNED NOT NULL DEFAULT 0` | moves so far; the app sends the number it saw, a stale or repeated request is refused |
| `deck` | `TEXT NOT NULL` | JSON, the face-down pile, top first. **Never leaves MariaDB** (unless `show_deck`) |
| `discards` | `TEXT NOT NULL` | JSON, top first |
| `drawn` | `TINYINT UNSIGNED NULL` | the card drawn this turn, not placed yet |
| `winner_uid` | `VARCHAR(128) NULL` | |
| `live_move_no` | `INT UNSIGNED NOT NULL DEFAULT 0` | last move written to Firebase; lower than `move_no` means a live write failed and is redone |
| `started_at` | `DATETIME NOT NULL` | |
| `ended_at` | `DATETIME NULL` | |

Unique `(match_id, number)`; index `(room_id, status)`.

### `round_hands`: each player's rack in a round
| Column | Type | Notes |
|---|---|---|
| `round_id` | `INT UNSIGNED NOT NULL` | |
| `uid` | `VARCHAR(128) NOT NULL` | |
| `seat` | `TINYINT UNSIGNED NOT NULL` | |
| `cards` | `TEXT NOT NULL` | JSON, 10 cards left to right: current while playing, final after |
| `score` | `SMALLINT UNSIGNED NULL` | set when the round ends (the history and totals) |

Primary key `(round_id, uid)`. Match totals: `SUM(score)` over the match's rounds.

### `moves`: every move, for history, replays and disputes
| Column | Type | Notes |
|---|---|---|
| `round_id` | `INT UNSIGNED NOT NULL` | |
| `move_no` | `INT UNSIGNED NOT NULL` | 1, 2, … |
| `uid` | `VARCHAR(128) NOT NULL` | |
| `type` | `VARCHAR(8) NOT NULL` | `draw`, `swap`, `discard` |
| `source` | `VARCHAR(8) NULL` | for `swap`: `drawn` or `discard`; for `draw`: `deck` or `bottom` (deck empty) |
| `slot` | `TINYINT UNSIGNED NULL` | rack position 0–9 for `swap` |
| `card_in` | `TINYINT UNSIGNED NULL` | card placed in the rack / drawn |
| `card_out` | `TINYINT UNSIGNED NULL` | card put on the discards |
| `at` | `DATETIME NOT NULL` | |

Primary key `(round_id, move_no)`.

### `meta`: small values the code keeps (schema version, last cleanup). Same shape as the studio backend.

## Firebase Realtime Database (live channel)
Only PHP writes (admin key; it bypasses the rules). Everything for one change is sent in one multi-path `PATCH` on the
root, so players never see half a move.

```
live/
  rooms/{code}/
    members/{uid}: true                 who may read this room
    table/                              what everyone in the room sees
      room: {name, organizer, max_players, settings…}
      round: {id, number, status, move_no, turn, winner}
      seats: [{uid, name, emoji, cards: 10, total, round_score?, rack?}]   rack/round_score only when the room shows them
      discard_top, discards?            discards only with show_discards
      deck_count, deck?                 deck only with show_deck
      drawn?                            only with show_drawn (the player who drew gets it in hands/)
      match: {number, target, winner?}
  hands/{code}/{uid}: {cards: [10], drawn: n|null}       one player's own rack
  users/{uid}/rooms/{code}: {name, my_turn, updated}     the room list and "your turn" markers
```

- Lobby: `members` and `table/room` exist, no `round`.
- When a match ends, or a room has been idle for 30 days, PHP deletes `live/rooms/{code}` and `live/hands/{code}`.
  The history is read from the API.

### Database rules
```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "live": {
      "rooms": { "$code": { ".read": "auth != null && data.child('members').child(auth.uid).val() === true" } },
      "hands": { "$code": { "$uid": { ".read": "auth != null && auth.uid === $uid" } } },
      "users": { "$uid": { ".read": "auth != null && auth.uid === $uid" } }
    }
  }
}
```
Kept in the repo as `database.rules.json` and deployed with `firebase deploy --only database` (the user deploys).
The old top-level `rooms`, `players`, `emoji` nodes are removed after the import.

## API (PHP, `server/api/v1/`, one file per endpoint as in the studio backend)
Every request: `Authorization: Bearer {Firebase ID token}`. PHP checks the RS256 signature against Google's public keys
(`securetoken@system.gserviceaccount.com`, cached as their `Cache-Control` says), `aud` = `rack-o`,
`iss` = `https://securetoken.google.com/rack-o`, `exp`, `auth_time`, and takes `sub` as the uid. JSON in and out; CORS only for the game's own origins.

| Endpoint | Does |
|---|---|
| `GET me.php` | the player's profile (made on first call) |
| `POST profile.php` `{name, emoji}` | change name or emoji; rewrites the live seats it appears in |
| `GET rooms.php` | the player's rooms (also live in `users/{uid}/rooms`) |
| `POST room-create.php` `{name, max_players, settings}` | new room; the caller is organizer, seat 0 |
| `POST room-join.php` `{code}` | join by invite code; refused when full or a round is in play |
| `POST room-leave.php` `{code}` | leave (not during a round) |
| `GET room.php?code=` | room, members, matches and rounds with scores (the history) |
| `POST round-start.php` `{code}` | organizer: deal a round (2+ players); starts a match if none is open |
| `POST move.php` `{code, move_no, type, source?, slot?}` | one move (`draw`, `swap`, `discard`) |
| `POST round-end.php` `{code}` | organizer: stop a round without a winner (`status = ended`, racks scored) |
| `POST account-delete.php` | delete the player (see Privacy) |

### A move
1. Check the token → uid. Begin a transaction; `SELECT … FROM rounds WHERE … FOR UPDATE`.
2. Refuse unless `status = playing`, `turn_uid = uid`, `move_no` equals the one sent, and the move is legal
   (`game-rules.md`: draw only without a drawn card, swap from `discard` only without one, `discard` only with one).
3. Apply it with the rules module, write `rounds`, `round_hands`, `moves`; if the rack is now complete
   (score over 50, `game-rules.md`) set the winner and the scores **in the same move** (fixes the one-move-late winner).
   If a total reaches the target, end the match. Commit.
4. Write the live view (one `PATCH`), then set `live_move_no`. If the write fails the move still stands; the next
   request for that room (or a retry) writes the view again.

### Rules module
`server/api/private/rules.php` (namespace `RackO\Rules`): pure functions, no database, HTTP or clock.
- `deal(players, seed, first)`: shuffle with the seed, 10 cards each in seat order, one discard, the rest the deck.
- `apply_move(round, uid, move)` → `[round, move record]`: `draw`, `swap` (`source` `drawn` or `discard`, `slot`
  0–9), `discard`. Refusals throw `RuleError` with a short `reason` (`not_your_turn`, `already_drawn`,
  `nothing_drawn`, `bad_slot`, `no_discard`, `nothing_to_draw`, `round_over`, `not_in_round`, `bad_move`), which the
  API returns and the app translates.
- `end_round`, `score`, `round_scores`, `match_winner` (highest total at or above the target; a tie goes to the
  earlier seat, as the 2023 app did).
- The shuffle is xorshift32 + Fisher-Yates, made of integer steps only, so a seed gives the same deck on every PHP
  version (PHP's `shuffle()` has changed between versions). A test pins the order for one seed: never change it,
  or stored rounds no longer replay.

Tests: `server/tests/` (`npm run test:server`; plain PHP, no Composer; SQLite in memory for the schema). They check
the scores against the 2023 numbers, every refusal, the win in the same move, and 1,200 random rounds that never lose
or copy a card. The app has no rules code: scores come in the live view (`round_score`, `total`).

## Hosting and environments
- API on the studio host (cPanel, PHP 8.x, MariaDB), in the game's site folder under `api/`. Databases
  `parapam_racko` (production) and `parapam_racko_test` (test); config in `server/api/private/config.php` (copy
`config.example.php`), never committed. The database names are proposals until the user creates them in cPanel.
- Test never shares production data: the test API uses the test database and a separate Firebase project (to create).
- Deploy by its own script, like the studio backend; production by the user only.

## Privacy
- Stored: Firebase uid, name, emoji, rooms, moves and scores (MariaDB); email and password hash (Firebase Auth);
  short-lived live views (Firebase). No analytics.
- Account deletion: delete the Firebase Auth user (Admin API), delete `players`, replace the uid in the history with
  a placeholder (`deleted-{n}`) so other players' totals stay, remove the live nodes. Within 30 days of a request
  (studio rule); in-app button calls `account-delete.php`.

## Moving from today's data
A one-off import script reads the current Firebase `rooms` and `players`: profiles → `players`; rooms → `rooms`,
`room_players` (seats in key order); each `history` entry → a `rounds` row (`status = won` or `ended`) with
`round_hands` and scores, no `moves`; `sets` → closed `matches`. Rounds in play are imported as `playing` and
their live view is written. The old nodes are deleted only after the user checks the result.
