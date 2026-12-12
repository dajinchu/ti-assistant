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

**Visual design: read `DESIGN.md` before any UI change.** It is the source of
truth for the neon HUD look (a vector display: glowing strokes, no fills, no
rounded corners, no raster effects), colours, type, states, motion and the
implementation toolkit, with example screenshots in `docs/design/`. When
briefing a subagent on UI work, tell it to read `DESIGN.md` first. Run
`npm run lint:neon` before finishing any UI change; it enforces the beam widths,
two font weights, zero radii and SVG-only icons.

- No explanatory sentences in the UI.
- Never put `clip-path` on a container that holds menus or popovers.
- Keep information density high: shrink before adding padding.
- Use the tokens in `public/neon.css` (`--neon-*`, `--wc`) and the mixins in
  `src/styles/_neon.scss`.
