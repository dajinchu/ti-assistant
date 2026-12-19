# Neon HUD design guidelines

Read this before changing anything visual on the `neon` branch. It covers what
the look is pretending to be, the rules that follow from that, and the code that
implements them. Example screenshots are in `docs/design/`.

![TV action phase](docs/design/tv-overview.webp)

## 1. The premise: a vector display

The app is drawn on an imaginary **vector monitor**. That's the kind of screen
in early-80s vector arcade cabinets, oscilloscopes and Vectrex-style consoles.
An electron beam draws lines directly onto a dark phosphor field. There are no
pixels, no scan lines and no filled areas. Everything that's lit is a line the
beam traced, and lines glow and bloom because phosphor does.

Use this test for every decision: **could a beam have drawn this?**

| A beam can draw… | A beam can't draw… |
|---|---|
| Outlines, frames, line-art icons | Solid panels, filled buttons, gradients as fills |
| Glow and bloom around lit lines | Drop shadows, inner shadows, blur that isn't light |
| Straight segments and 45° chamfers | Rounded corners, soft pill shapes |
| Shading made of parallel strokes (hatching) | Flat tints, dithering, pixel patterns |
| Lines tracing themselves in, then fading (persistence) | Scan-line wipes, raster flicker, CRT curvature |
| Text as glowing strokes | Text on coloured boxes |

The look is "a spaceship console in a 1980s film", rendered crisply on a 4K
TV. It's retro in vocabulary, not in quality. Lines stay sharp, text stays
readable, and nothing is smeared or noisy to fake age.

### Inspiration (for vocabulary only; never copy)

- **Vector arcade cabinets and wireframe space games of 1979–84.** Glowing
  outlines on black, a handful of saturated phosphor colours, and shapes made of
  straight segments.
- **Oscilloscopes and lab instruments.** Graticule lines, a numeric readout next
  to the trace, hairline ticks, and labels in small caps.
- **Film computer graphics of the early 80s.** Wireframe terrain, glowing grid
  lines, and frames that draw themselves on screen.
- **Synthwave neon signage.** Tube-light colour and the double line of a neon
  tube in its channel. That's where our outer-line-plus-faint-inner-line frame
  comes from.
- **Modern sci-fi game HUDs.** Chamfered windows with a labelled tab, and
  numbered list rows.

All designs must be original. Don't recreate any specific game's screens,
logos, characters or layouts.

## 2. Colour: phosphors on a black field

The field is near-black violet (`--background-color: #07060d`). Panels are
almost the same colour. **The frame carries the shape, not the fill.**

| Token | Hex | Role |
|---|---|---|
| `--neon-cyan` | `#3fe6d6` | **Selected, primary, confirm.** The one thing to press, the current row, "on". |
| `--neon-pink` | `#ff4f7a` | Session/system windows, the turn timer, the attacker in combat, over-time alerts. |
| `--neon-orange` | `#ff8a52` | The Actions window, Give and trades, update shortcuts. |
| `--neon-violet` | `#b48cff` | Neutral windows (initiative, steps), objectives, section headings. |
| `--neon-blue` | `#5a86ff` | Time and history (player-time chart), the defender in combat. |
| `--neon-gold` | `#ffd166` | Speaker, and things that need doing. Use sparingly. |
| `--neon-red` | `#ff5a6a` | Destructive or guarded actions (Advance Phase, remove). |
| `--neon-ink` | `#c4eaff` | Main text: blue-white phosphor. |
| `--dimmed-text` / `--between-text` / `--muted-text` / `--passed-text` | `#aad8f7` / `#93c6ec` / `#7db3dc` / `#4a7da0` | Secondary text: the same phosphor at lower beam. Floors chosen to read on a TV across the room and a daylight projector. |
| `--neon-dim` | `#a49fd2` | Secondary text and labels. |
| `--hue-frame` / `--hue-act` | violet / cyan | **Window roles.** Panels use only these two: structure (lists, headers, info) and interaction (things you press). The active player's window takes their faction colour. Other hues are for factions and alerts. |
| `--neon-line` | `#423c74` | Dividers and grid lines only — never a control's edge. |
| `--neon-faint` | `#2a2552` | The faintest rules and graticule lines. |

**Faction colours** are a second palette for player identity only: the player
name, the ambient edge glow, a faction's own chart bar. Never use them for
window chrome.

Rules:

- Each window has **one hue**, set with `--wc`. Don't mix two window hues in one
  frame.
- Cyan means "selected / go". Don't use it as decoration. If everything glows
  cyan, nothing is selected.
- Brightness is a hierarchy. Dividers are dim lines (`--neon-line`); idle
  controls are a standard beam at half intensity in their window's hue.
  Interactive elements get a visible edge. Selected elements glow. Only one
  thing per screen gets the full primary treatment.

**No neutral white or grey.** A vector screen has no grey phosphor: dim is a
weaker beam of the same colour, and "white" on a monochrome tube is tinted.
Text uses the blue-white tones above. Never a neutral hex (`#fff`, `#aaa`,
`rgba(255,255,255,…)`); pick the text token of the right brightness.

## 3. Geometry

- **No rounded rectangles.** `border-radius: 0` on boxes, buttons and inputs.
  **Circles are fine.** A beam draws them easily (emblem rings, dots, radar
  rings), so `50%`/`100%` radii stay.
- **Chamfers** are 45° cuts, about `0.75rem` on windows and smaller on tiles.
- **The window frame** is an outer glowing line, plus a faint inner line about
  `0.25rem` inside, plus a step notch at the top right. The window's name sits
  on a tab that breaks the top edge at the left.
- **Closing a window.** A window that can close cuts its notch deep
  (`.nf[data-close]`) and its ✕ sits in that socket (`@include
  neon.frame-close`), so the notch shape says whether it closes. Never a boxed
  ✕ hung off the corner. Tap outside and Esc close too. Frameless layers
  (full-screen views) keep a bare ✕ glyph in the corner; phone pages use ‹.
- **Three beam widths.** Our imaginary display can drive the beam at three
  intensities, so a line comes in exactly three widths. Use the tokens and
  never a raw pixel value:

  | Token | Width | Use |
  |---|---|---|
  | `--beam-hair` | 1px | Dividers, inner frame lines, graph grids. Never a control's edge. |
  | `--beam` | 2px | Standard: window frames, tiles, line art, emblems |
  | `--beam-heavy` | 3.5px | What matters right now: the turn window, END TURN / the primary action, the selected option |

  - **Heavy is rare.** One or two heavy things per screen, the same budget as
    the one primary action. If everything is heavy, nothing is.
  - **Window frames** take `--beam` by default. A window draws heavy by setting
    `--frame-beam: var(--beam-heavy)` (works for both `.nf` and
    `@include neon.frame`).
  - **Selected and primary** use `neon.selected` / `neon.primary`, which draw a
    heavy line as a 1px border plus an inset line, so the box doesn't resize.
    Toggles that are merely *on* use `neon.on` (standard beam).
  - **Nothing in between.** No 1.5px, 3px or 0.25rem accent bars. Inset accent
    bars use `--beam` (or `--beam-heavy` for the current row).
  - **Brightness still matters.** Glow and colour do most of the emphasis;
    width is the second lever, not the first.
- **All line art is SVG.** Every icon, emblem and glyph we draw is an SVG with
  `fill="none"`, `stroke="currentColor"`, `stroke-width` set from a beam token
  and `vector-effect: non-scaling-stroke`, so its lines are the same width at
  24px and at 120px. Raster images (PNG/WebP) and filled SVG shapes can't obey
  the beam rule and don't belong in the UI.
  - When an icon gets small, **drop detail**; don't thicken it. Emblems ship a
    base group (`#b`) and a detail group (`#d`) that only draws at larger
    sizes.
  - **Points flare.** Dots and line ends may glow brighter than the line, as a
    beam that pauses would.
  - Exempt: text (it uses the font's own weights, below). Even the map is
    line art: system tiles draw as vector schematics
    (`src/components/Map/VectorSystemTile.tsx`: hex outlines by system type,
    planets as trait-coloured rings with resource/influence, wormhole letters,
    anomaly marks over a raster fill). The tile artwork remains as a device
    setting (Settings → Map tiles), and flags are the only other raster.
- **Tick marks** (the short dashes on window edges) and **corner brackets** (the
  current-row marker) are the decoration vocabulary. Don't invent new ornament
  types without a reason.

![Window frame, tab, numbered rows, corner-bracket selection](docs/design/window-initiative.webp)

## 4. Type

One family: **Jura**, a monoline face whose strokes read as beam lines. It has
Latin, Latin Extended, Cyrillic and Greek. Two weights only, mirroring the beam
widths:

| Weight | Use |
|---|---|
| 500 | Body text, data, numbers, labels |
| 700 | Names, headings, buttons, window tabs and status labels |

| Variable | Use |
|---|---|
| `--main-font` | Headings, buttons, names. Uppercase plus letter-spacing for buttons. |
| `--primary-font` | Body text. |
| `--numeral-font` | Timers, counts, VP and indices. Same family; use `tabular-nums` where digits tick. |
| `--tab-font` | Window tabs and tiny status labels (NOW, NEXT, SPEAKER): 700, small, spaced `0.2em`. |

- **Hero text is heavy beam.** The turn timer and END TURN add
  `-webkit-text-stroke: 1px currentColor` on top of 700, the type equivalent of
  `--beam-heavy`. Nothing else does.
- **One bloom for everything.** Bloom size is a property of the screen, not of
  the thing drawn: text, frames, lines, icons and emblems all bloom with the
  same 4.8px blur. Text uses `--glow-1` (4.8px, 50%); everything else uses
  `filter: url(#phosphor)` (the SVG filter in the root layout, tuned to the
  same blur and strength). No `drop-shadow` glows; the lint
  (`icon-glow-level`) rejects them.
- **Emphasis is a brighter beam, not a bigger halo.** `--glow-2` is the same
  4.8px blur at 75% for selections and live state (Now, the active row, a
  selected tab). `--glow-3` (wide halo) is only for hero numerals and titles.
  Use `@include neon.glow(level, $c)` for another colour.
- **Bloom once.** Never put the filter on something inside an element that
  already blooms (a lit control, an emblem inside a button); it doubles.
  Disabled controls don't bloom. Divider lines (`--neon-line`) stay unlit.
- **Don't clip a glow.** An `overflow: hidden` box (ellipsis text) cuts its
  own glow into a visible rectangle. Give it `padding: 0.4rem; margin: -0.4rem`.
- Labels and data only. **No instructional text** ("tap to…", "select a…").

## 5. States

| State | Treatment | Code |
|---|---|---|
| Idle control | Transparent, `--beam` edge in the window hue at 50% (`color-mix(in srgb, var(--wc) 50%, transparent)`), ink text. No grey hairlines. | default `button` in `neon.css` |
| Hover / focus (control) | Edge goes to the full window hue and glows (outer + faint inner glow). No hatching (controls carry labels) and never a tint fill. | `@include neon.hover-hatch` |
| Hover / focus (row in a list of choices: picker sheets, pick lists) | Cyan corner brackets and cyan type; the edge dims so the brackets read | `@include neon.list-hover` |

| Pressed (touch) | **Flare and afterglow**: while pressed the control flares to `--flare` with a glow in its hue (`--flare-hue` to override), instantly; on release it decays over `--afterglow` (220ms). Colour, text-shadow, box-shadow and border-color only. The press uses `!important` (marked `neon-ok`) so it beats module colours and inline styles. | `public/states.css` |
| Selected (the one choice picked from a set: mode tabs, radio chips, nav) | Cyan heavy-beam outline, glowing text, optional `▸` marker | `@include neon.selected` |
| On (independent toggles / checkboxes; many can be on at once) | Cyan standard-beam outline, glowing text | `@include neon.on` |
| Primary (one per screen) | Big bold spaced uppercase in a heavy-beam frame | `@include neon.primary` |
| Filled in / scored | Text-free areas (track cells, icon grids, map tiles): outline plus **hatched** tint. Anything with text: full-hue outline and glow, plus a lamp if needed | `@include neon.lit($c)` / `neon.lamp($c)` |
| Done / passed | Dimmed to `--passed-text`, no glow | — |
| Disabled | `--disabled-fg`, no edge glow | — |

Hover looks (edge glow, corner brackets) only apply under `@media (hover: hover)`: on touch screens `:hover` sticks to the last thing tapped. The mixins and `public/states.css` already wrap themselves; a hand-written hover fill must do the same.

**Score tracks are beam-edged cells.** One cell per point, `--beam` edge in the
owner's colour — scored cells full colour with `neon.raster` hatching and a
glow, unscored cells the same hue at ~55%. Never thin grey boxes. Lay tracks
out on a CSS grid with fixed columns so every row's cells and numeral line up,
and keep the score numeral (with a small `VP` unit) away from other numbers.

**Game art is redrawn as line art.** Faction emblems, map tiles and game icons
are stroked SVG (§3); the original artwork survives only behind the Map tiles
setting. Empty map slots are outlined hexes. Fades of the
page colour itself (the band under the fixed header, the phone's footer fade)
are fine too: they read as darkness, not as fills.

**Raster fill is an option, not the default.** A beam can shade an area by
sweeping close parallel lines (`@include neon.raster($c, $strength)`, lines at
`--beam` spacing). Reach for it when an outline alone doesn't say "this is on
/ filled in": scored objectives (`neon.lit` uses it), a claimed planet, a
committed vote. Keep it to things whose *state* is filled, never as panel
decoration, and don't stack it with a heavy beam on the same element unless
it's the single most important thing on screen.

**Raster never sits behind text.** Hatching fights letterforms. A filled-in
thing that carries text (a scored row, a chosen outcome, a SCORED button) gets
its outline at full hue plus glow. If that isn't enough, add a **lamp**: a
small hatched square at the element's left edge (it may hold a line-art glyph
or ✓), with the text on clear background beside it (`@include
neon.lamp($c)`, drawn on `::before` of a flex row). Hatching across a whole
area is for text-free things only: VP track cells, the objective score grid of
faction icons, map tiles.

The only solid fills allowed are **tiny stamps** (the SPEAKER tag) and full
**takeovers** (the phone's YOUR TURN screen), where the beam has painted the
area densely. They're rare on purpose.

![Tiles, mode tabs, the primary END TURN and the guarded Advance](docs/design/tiles-and-primary.webp)

## 6. Motion: how a beam behaves

- **Things draw in.** New windows, frames and the combat VS should *trace* their
  lines (`stroke-dashoffset`, a growing `clip-path` on a pseudo-element, or
  `scaleX` on a line) rather than fade or slide in.
- **Things fade with persistence.** Leaving elements dim over ~200–400ms, like
  phosphor decay. No hard cuts and no slide-outs.
- **Brightness pulses, shapes don't bounce.** Use `opacity`/`filter:
  brightness()` for emphasis. Don't use elastic or overshoot easing.
- **Ambient, not alarming.** The edge glow breathes in the active player's
  colour and speeds up as the turn runs long. There are no pop-ups or sounds for
  pacing.
- **No raster effects.** No full-screen scan-line wipes or textures, rolling bars, CRT
  curvature, static noise or blur (overlays dim the screen with page colour). (Raster *fill* in §5 is different: a local shading
  of one element, not a screen effect.)
- **Phase change** (`main/phase/PhaseBoot.tsx`, TV only): the screen goes dark,
  the beam traces every window frame of the new phase in its own colour (top to
  bottom, staggered), then the content fades up as the traces decay. Reuse this
  pattern for other "the screen changes" moments.
- Always honour `prefers-reduced-motion`. Drop the animation and keep the end
  state.
- Animations never block input (`pointer-events: none` on overlays).

![Ambient edge glow in the active player's colour](docs/design/ambient-glow.webp)

## 7. Layout

- **TV** (≥ `68.76rem`, the `useIsTV()` query) is a 1920×1080 dashboard that
  must fit **one screen without scrolling**. Check every TV change at 1920×1080.
- **Phone** is a single column that also fits one screen on the turn tab
  (checked at 390×664, 740 and 844). Choices open a **PickerSheet**
  (`PhonePickerProvider` / `usePhonePicker()`), not hover menus. On the
  phone every sheet is a full **page** (a lit title line with a ‹ back key),
  short or long: one grammar for every picker.
- **Phone grammar: a menu page with one commit.** Every element is a window,
  a row or text. Steps are rows on hairlines (label, count, `›`); the chosen
  mode gets corner brackets, not a box; nothing is framed inside a window.
  Each screen has **one** lit commit (End Turn); its companions are quiet.
- **The game calls you without a banner.** When something needs you on
  another tab, the screen's edge glows and a caret points at the Turn key,
  both in the alert colour and breathing (faction for your turn, the card for
  a secondary, red for combat, gold for influence or scoring). The edge glow
  is the **one sanctioned exception** to "everything is a beam line",
  because it isn't *in* the display: it's light leaking from behind and
  around the glass, like a warning lamp in the bezel or backlight bleed, so
  it is diffuse with no drawn edge (which also means it never has to fit a
  phone's rounded corners, whose curve the browser can't report). Anything
  drawn *on* the display still follows the beam rules; don't reuse the glow
  for anything else. Turn order is a **dot track plotted along the
  header's rule** (filled = now, ringed = you), with how far away your turn
  is ("On deck", "3 turns away", "Your turn") at its right end.
- Density is high: shrink before adding padding.
- **One gutter per device.** Every window, strip, button row, header item and
  nav item starts and ends on the same line: 1rem from the screen edge on
  phone, 1.25rem on TV (header band and body alike). Window tick marks and
  tabs may sit outside it. Check with a left/right edge dump, not by eye.
- **Naming a player:** emblem · player name · faction name (see `AGENTS.md`).
  On a one-line result (a finished combat) the player name alone stands for
  the side.

### Fit by construction, not by tuning

Pages don't fit because each state was measured; they fit because the boxes
are built to. Follow these rules and a new state fits without new CSS.

1. **The screen is a fixed column.** The phone turn tab is `position: fixed`
   between the header and the bottom edge: header, panel (`flex: 1 1 0;
   min-height: 0; overflow-y: auto`), dock, nav. The TV is one grid row of
   height `calc(100dvh - 9.8rem)`; each column is `min-height: 0`.
2. **One flexible region per column.** Fixed-height parts (banner, mode tabs,
   Confirm, the bottom buttons, the Give strip) are `flex: none`. Exactly one
   region (the Actions content, the tile grid) is `flex: 1 1 0; min-height: 0`
   and takes what's left.
3. **Shrink, then scroll inside, never the page.** The flexible region first
   shrinks its parts (tiles lose height, big type steps down with `dvh`
   clamps). Only when that runs out does it scroll inside its own window.
4. **Nothing collapses to zero.** A grid row is never smaller than its items'
   minimum (`minmax(auto, 1fr)`, not `minmax(0, 1fr)`), and every item has a
   readable minimum. Things with results (a running combat, planets taken)
   size to their content and are never `overflow: hidden`.
5. **Components read their own box, not the screen.** Use container queries
   (`container-type: size` on the tile, `@container tile (max-height: …)`)
   to switch a tile's layout, not viewport media queries. Turn containment
   off (`container-type: normal`) on anything that must size to its content.
6. **Phone and TV share components and rules.** A rule that makes the phone
   fit (tile grid, Give strip) is written once, ungated, and the TV uses the
   same markup. TV-only CSS is for sizing the TV columns, not for restyling a
   shared component.

![Phone: tactical tiles, objectives tab, picker sheet](docs/design/phone-action-tactical.webp)
![](docs/design/phone-tab-obj.webp)
![](docs/design/phone-picker-sheet.webp)


## 8. Components (from the action screen)

Reuse these before inventing a new shape. Each is a framed window (`.nf`)
unless noted.

| Component | Where | Rules |
| --- | --- | --- |
| **Window** | `.nf` + `.nfTab`, `--wc` | One hue per window; the tab names it in small caps. Its content is a flex column. |
| **Banner** | `Turn.module.scss` `.Banner` | The turn clock: big numerals, total on the right. Steps down (`clamp(…dvh…)`) when the mode below needs room. |
| **Mode tabs** | `FactionActionButtons` | Unused strategy cards, Tactical, Component, Pass. One is `neon.selected`. Wraps on narrow phones. |
| **Tile grid** | `Turn.module.scss` `.Tiles` | Three steps: two tiles side by side, the third wide under them; extra rows full-width after; Give strip last. Rows `minmax(auto, 1fr)`, `grid-auto-flow: row dense`. |
| **Tile** | a tactical step | Icon over label when tall, icon beside label when short (container query). Minimum 3.25rem. |
| **Tile with results** | combat, planets taken | Takes the wide slot; the other two tiles pair up. Sizes to its content. Its own button becomes a compact outlined button. |
| **Running combat** | `CombatSection .Active` | Type and clock on top; attacker over defender on the left; Combat Helper (selected) and End Combat stacked on the right. |
| **Finished combat** | `CombatSection .Finished` | One line: type tab, the two players, duration on the right. |
| **Extra row** | `__Plain` rows (relics, frontier, Nekro, Muaat, Martyr) | Full width, icon left, outlined buttons; never squeezed. |
| **Give** | `GiveNotes` | TV: one line in every mode, label then one outlined button per note. Phone: a GIVE key in the dock that opens a sheet of recipients per note. |
| **Strategy card** | `StrategyPanels` | Primary body, then a Done (`neon.primary`). The body folds once done (Politics waits for a new speaker). |
| **Secondary rows** | `SecondaryRows` | Three cells across, one per player: emblem, name, state. |
| **Picker sheet** | `PickerSheet` | Slide-up list of outlined rows (`--beam`), hover lights the row, picked row `neon.selected`. |
| **Dock** | `Strip.module.scss` `.Dock` | GIVE + Another Action + End Turn, all in End Turn's frame; only End Turn is lit. Before an action is picked GIVE is a slim full-width bar. In flow above the nav, not fixed. |
| **Confirm** | TV `.Confirm` | The one heavy-beam primary on the TV. |

**Modal or dropdown (every screen).** Choosing from a list opens a
`PickerSheet`: more than about five options, options with descriptions, or
anything that might want search. The generic `Selector` and the objective
pickers always do. A dropdown (`HoverMenu`) is only for a short inline menu of
about two to four short labels where staying beside the trigger matters (the
"Start of Agenda Phase" ability menu). An open `HoverMenu` panel is portalled
to the body, so no ancestor's overflow can clip it.

**Per-player controls in secondary cells (TV):** a card whose secondary has
a control of its own (Technology's Research Tech) passes it to Secondary rows
as `extra`; each cell then holds the player's row and their control side by
side, two cells across. A strategy card's body on the TV carries
`data-ctx="card"`, where faction chips and secondary cells draw compact so the
card fits the Actions window.

## 9. Behaviour (unchanged by the reskin)

- The redesign is a reskin. App behaviour is correct, so keep it. Mockups are
  directional.
- **One tap, no confirms.** Undo exists. Only Advance Phase is guarded (the lock).
- Respect existing wrap behaviour on narrow screens, e.g. the action picker's
  mode tabs wrap on phone.
- **Derived first, override quietly.** Totals such as VPs come from their
  sources (scored objectives, cards, etc.). The app is an accounting aid, so a
  manual override must exist, but it is subtle: no frames, dim glyphs, tucked
  behind a tap. The VP override lives only on the main screen's Objectives
  page, never on a player's phone.

## 10. Implementation toolkit

- **Global sheets** (see "CSS architecture" below): `public/tokens.css` holds
  every token; `public/neon.css` the base button/input look, the `.nf` frame
  span, `.nfTab` tab and `.neonTab` label; `public/states.css` hover, press and
  focus.
- **Window frame:** add `<span className="nf" aria-hidden><i /></span>` as the
  first child and `<div className="nfTab …">Title</div>`, and set `--wc` for the
  hue. Where a child span isn't possible, use `@include neon.frame($c)` (it uses
  `::before`/`::after`).
- **Beam tokens:** `--beam-hair`, `--beam`, `--beam-heavy` in `neon.css`;
  `--frame-beam` on a window to change its frame width.
- **Mixins:** `@use "…/src/styles/neon";` then `neon.selected`, `neon.primary`,
  `neon.on`, `neon.lit`, `neon.raster($c, $strength)` (optional shading, see §5),
  `neon.tab`, `neon.frame`, and `neon.title` (screen and modal titles: glowing
  spaced capitals, no box).
- **Never put `clip-path` on a container that holds menus or popovers.** Clip
  pseudo-elements only.
- **Icons** are stroked SVG line art (§3) with the shared bloom (`filter:
  url(#phosphor)`). Never add a PNG/WebP icon or a filled SVG.
- **No "i" buttons on lists of players.** The player's emblem opens their
  faction panel.

### CSS architecture

Most layout bugs in this app came from the cascade, not from the design:
rules in one file restyling another component's insides, specificity
contests (`.X.X.X`, `!important`), and the same token defined twice. The
rules below keep each look in one place.

1. **Layers.** Global CSS is layered, `@layer tokens, base;` (declared in
   `public/tokens.css`). Component modules are unlayered, so **a component
   always beats a global rule** without extra specificity. `public/site.css`
   (pre-neon utilities) and `public/neon.css` share the `base` layer.
   `public/states.css` (hover, press, focus) is deliberately unlayered so a
   control still lights up on hover even when its module sets a border or
   background; a component that wants a different hover writes its own
   `:hover` rule.
2. **One token source.** A custom property that's shared is defined once, in
   `tokens.css`. Components may set local knobs only (`--wc`, `--tc`,
   `--row-pl`, `--frame-beam`).
3. **A module styles only its own classes.** Never select another module's
   classes (`[class*="__Name"]`, `[class$="__Name"]`); `npm run lint:neon`
   fails on it. A component that should look different in some place offers
   that look itself:
   - **Context flows down as data attributes.** The container declares what it
     is (`data-layout="tiles"`, `data-embed="row"`) and the child's own module
     styles itself for that context:
     `:global([data-layout="tiles"]) .Trigger { … }`.
   - **State flows up as data attributes.** A child that changes what its
     parent should do marks itself (`data-results` on a combat or planet
     section with results) and the parent's module reads it with
     `:has([data-results])`.
   - **Generic pieces expose named parts.** A reusable leaf marks its
     elements with `data-part` (`trigger`, `chevron`, `card`, `card-body`,
     `label-player`, `left-column`…), and a container that must restyle it in
     place selects `[data-part="…"]`, never the child's classes. Same
     specificity as a class, and it survives renames.
   - A prop or variant class works too when the parent renders the child
     directly.
4. **No specificity hacks.** No `!important` and no doubled classes. If a
   rule loses, it's in the wrong file or the wrong layer. The exceptions are
   marked `neon-ok` with the reason: an `!important` that beats an inline
   style set in TSX, and a doubled class that must outrank the shared hover
   rule in `states.css`. Prefer removing the inline style at its source; don't
   add new exceptions without one of those reasons.
5. **Layout values live once.** A padding shared by a row and its active state
   is a local var (`--row-pl`) set once, not two literals.

**Refactor safety net:** `DUMP=/tmp/before node run.js` in
`pw/states/` records the computed style of every element (and its hover
look) on every scenario screen (action phase, each strategy card, and the
strategy, status and agenda phases); after a change, `DUMP=/tmp/after node
run.js` then `node diff.js /tmp/before /tmp/after` lists every element whose
look moved. A pure refactor must diff to zero.

## 11. Auditing

**Static check (run before every UI change is done):** `npm run lint:neon`
(`scripts/lint-neon.mjs`) reads every stylesheet and TSX inline style and fails
on rounded rectangles, border widths that aren't beam tokens, off-beam inset
bars, font weights other than 500/700, raw font families, raster UI images and
scan-line gradients. A line that genuinely needs an exception (a CSS triangle
glyph, say) ends with a `neon-ok: reason` comment. `--changed` checks only files
that differ from HEAD.

**Rendered check:** `/Users/dajinchu/code/ti-assistant-redesigns/pw/audit.js` walks every visible
element (and its `::before`/`::after`) on a rendered page and lists rounded
rectangles, off-beam widths (OFFBEAM), raster images (RASTERIMG), filled SVG
shapes (FILLEDSVG), solid fills, gradient fills, offset drop shadows and scan-line
textures, grouped by component:

```sh
cd /Users/dajinchu/code/ti-assistant-redesigns/pw
node audit.js tv http://localhost:3002/en/game/NeonLab/main          # TV
node audit.js phone "http://localhost:3002/en/game/NeonLab/Yin%20Brotherhood" 390 844
```

Expected, allowed hits: `Circle`/`Dot` radii, the SPEAKER stamp, the header
band and phone footer fades, and the current row's corner brackets (drawn with
gradients). The audit only catches CSS. Still eyeball every screen for
unframed panels, wrong hues and how-to text.

**State scenarios:** `/Users/dajinchu/code/ti-assistant-redesigns/pw/states/`
rebuilds a clean action-phase sandbox game (`build.py`), then plays scripted
states (`scenarios.js`: tactical, combat running, combat ended, each picker
sheet, every strategy card before and after Done) on the active phone, an
off-turn phone and the TV. `node run.js [id-substring]` saves screenshots to
`shots/states/` and reports page scroll, unlit controls, thin edges (border
plus inset shadow under 1.9px) and clipped text for each. Every state should
report scroll 0 and empty lists.

## 12. Checklist before you call it done

1. Could a beam have drawn it? No fills, no rounded corners, no raster effects.
   Lines are beam tokens only; icons are stroked SVG. `npm run lint:neon` passes.
2. One hue per window, cyan only for selected/primary, at most one primary per
   screen.
3. TV fits 1920×1080 and the phone turn tab fits 390×664, with no page
   scroll; built by the rules in §7, checked with the state scenarios.
4. Phone checked at ~390px wide, with choices in the PickerSheet.
5. No instructional copy. Labels and data only.
6. Reduced motion respected, and overlays don't block clicks.
7. Behaviour unchanged, with no new confirm steps.
8. Screenshot TV and phone and compare against these examples.

More reference screenshots: `docs/design/tv-combat-helper.webp`,
`tv-picker-sheet.webp`, `tv-politics-chips-secondaries.webp`,
`header-strip.webp`.
