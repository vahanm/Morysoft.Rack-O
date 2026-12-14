# Decisions

Newest first. Status: **active**, **replaced**, **open**. Entries before 2026-12-13 were reconstructed from the
commit history; reasons marked *(inferred)* are guesses to confirm.

| Date | Decision | Status | Reason |
|---|---|---|---|
| 2026-12-14 | Play with bots: games against 1–3 bots (Easy, Normal, Hard) run on the device with a copy of the server rules, need no account, send nothing and are saved in the browser (one game at a time) | active | Play offline and alone; no server cost; no personal data |
| 2026-12-14 | A player may join while a round is in play: the seat gets a rack from the next round; a room's match may be one round (target 0) | active | Friends arrive late; quick games (Interface canvas, Join and New room) |
| 2026-12-13 | Live channel and deletion: every publish sends the room's whole live state; a failed write is repaired by the next publish or by `room.php`; closed rooms leave `live/`; the rules deploy has its own config (`firebase.database.json`) so the hosting deploy cannot change them; account deletion is refused during a round in play and keeps others' history under a placeholder | active (not deployed) | Simple recovery without a queue; the new rules would stop the 2023 game if deployed by accident; no round loses a player; other players' totals stay right |
| 2026-12-13 | API v2 behaviour: the player after the last round's winner starts the next round (as the 2023 game in effect did); every rack and score is shown once a round is over; a player who leaves and rejoins keeps their seat; the organizer role passes to the lowest seat when the organizer leaves; only the organizer deals and stops rounds | active (not built into the live game) | Fair rotation; a clear result screen; no seat shuffling; a room never loses its organizer; stops the "New game for everyone" problem |
| 2026-12-13 | Rules v2 (`rules.php`): the winning swap ends the round in the same move; no move after a win; no "pass" without drawing (the 2023 API took `selected_card=-1` before a draw as a pass); a stopped round puts a drawn card back on the discards; seeded shuffle | active (not built into the live game) | Fixes the known rule issues; the app never offered a pass |
| 2026-12-13 | Backend v2: MariaDB + PHP on the studio host is the master copy (players, rooms, matches, rounds, moves, history); Firebase Realtime Database only carries live views of games in play, written by PHP, read by players (`backend.md`) | active (not built) | Server-side rules and hidden racks and deck; data on our own host; live updates without building them; no Firebase paid plan |
| 2026-12-13 | Login stays Firebase Auth (email and password); PHP checks the ID token, the Firebase uid is the player id; the email is not copied to MariaDB | active (not built) | Existing accounts keep working; least work. Own accounts (with Firebase custom tokens) stay possible later without changing the data split |
| 2026-12-13 | Rules only on the server (PHP rules module, tested); the app gets scores in the live view | active (not built) | One implementation instead of PHP + JS copies |
| 2026-12-13 | Client to move to the studio web stack (TypeScript, Preact, hash routing, PWA, self-hosted fonts) | active (not built) | Same tooling and standards as the other studio web games |
| 2026-12-13 | Joined the Morysoft studio; registered with working slug `rack-o` and id `com.morysoft.racko` | active | Bring the game under the studio rules |
| 2026-12-13 | "Rack-O" is a working name only; name, rules text and wording become our own before any release | open | The name and rules belong to another publisher's card game; studio GenAI/identity rules forbid imitating them |
| 2026-12-13 | Touch Safe Mode: rack swaps need a confirming second tap, on by default on touch screens | active | Stray taps on phones swapped cards by mistake *(inferred)* |
| 2026-05-09 | New open table design: vertical cards, turn indicator, room created date | active | Readability on phones *(inferred)* |
| 2026-03-08 | Rooms by invite link and QR code; routes per screen; login as a modal | active | Joining from a phone at the table *(inferred)* |
| 2026-03-01 | React + Vite client on Firebase Hosting, keeping the PHP API as game server | active | Modern interface without rewriting the server *(inferred)* |
| 2023 | PHP version (pages rendered in PHP) on `rack-o.mory-soft.com`, data in Firebase | replaced (2026-03-01) | First version; kept on branch `master` |
