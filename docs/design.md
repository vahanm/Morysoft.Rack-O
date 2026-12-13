# Design (as built)

No design canvases yet (studio standard: an Interface and a Gameplay canvas, `Morysoft.Studio/docs/design-standards.md`).
Any visible change is shown first and waits for the user's approval.

## Direction
Dark "glass" look: deep navy background, translucent panels with a light border and blur, violet and cyan glows.
Cards are tall tiles in a vertical rack; consecutive runs get alternating colours; cards in order are marked correct.

## Tokens (`src/index.css`, `:root`)
| Token | Value | Role |
|---|---|---|
| `--bg-dark` | `#0d0d1a` | page background |
| `--bg-deep` | `#1a1a2e` | deeper panels |
| `--primary-glow` | `#6c5ce7` | primary actions, deck count |
| `--secondary-glow` | `#00d2d3` | the drawn ("NEW") card, info |
| `--accent-pink` | `#ff9ff3` | accents |
| `--accent-orange` | `#feca57` | accents |
| `--glass-bg` / `--glass-border` | white 5% / 12% | glass panels |
| `--card-gradient` | `#6c5ce7 → #341f97` | card faces |
| `--radius-sm/md/lg` | 8 / 16 / 24 px | corners |

Fonts: Outfit (headings, numbers) and Inter (text), from Google Fonts. Icons: Bootstrap Icons (CDN).

## Screens
- Login modal (email, password, register) over every page until signed in; `/rules` is open without login.
- Rooms (`/rooms`): the player's rooms, new room with its settings, join by id.
- Lobby (`/game/:id` before the first deal): players, settings badges, invite link, copy/share, QR, Start (organizer).
- Table (`/game/:id`): turn indicator, deck / discard / drawn card, the rack with slot scores (5…50), Touch Safe Mode
  switch, players with totals and mini racks; round-winner and match-champion overlays.
- Profile (`/profile`), Settings (`/settings`, placeholder), Rules (`/rules`). Top bar and bottom navigation.

## Gaps against the studio standards
- `index.html` disables zoom (`maximum-scale=1, user-scalable=no`).
- `alert()` for "link copied" (studio: no native dialogs).
- Settings has none of the studio rows (sound, language, privacy, support, version).
- All strings are hard-coded English; no languages.
- Safe-area insets, 48 px touch targets and reduced motion not checked yet.
