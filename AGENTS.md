# Agent notes

## UI conventions

### Naming a player

Always in this order: **faction emblem · player name · faction name**.

- **One line** (default, use almost everywhere): `[emblem] Ann · Winnu`.
  Player name in the normal text colour, faction short name in the faction
  colour. When space runs out the faction name ellipsizes first (CSS
  `text-overflow: ellipsis` with `min-width: 0`); the player name keeps its
  width, capped at about 70% of the row so a very long name still leaves room
  for some of the faction. Use the `FactionName` / `FactionLabel` components
  and `useFactionDisplayNameObject` (`shortName`) rather than truncating
  strings in JS.
- **Two lines** (where the faction is the headline and there is room: the big
  current-player `ActiveFrame` and the TV Speaker Order column): faction name
  large in the faction colour on the first line, player name smaller
  underneath. The emblem sits to the left of both lines.
- With no player name, show the faction short name alone.
- Never show a faction name without its emblem.

### General

- High contrast; buttons must look like buttons (filled, with a ledge shadow).
- Restrained gold/amber: only for things that need doing.
- No explanatory sentences in the UI.
- Fonts: Finlandica (body), Saira (headings), Cinzel (victory points).
- Never put `clip-path` on a container that holds menus or popovers.
- Keep information density high: shrink before adding padding.
- Use the tokens in `public/site.css` (`--panel-1..4`, `--ivory`,
  `--interactive-bg`, `--ledge-color`, `--muted-text`, `--passed-text`, …).
