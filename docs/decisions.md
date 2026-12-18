# Decisions

Choices made without asking, and deviations from the briefs. Newest last.

## Setup
- **Where the project lives.** The session opened inside Lee's vault. The vault's rules keep children's names and details out of it, so the binder is its own git repo in `photocard-binder/`, excluded from the vault repo locally (`.git/info/exclude`), not committed to the vault.
- **Fill-in section left blank.** Team chooses name, vibe and language. Language: English.

## Phase 3 build
- **Spread breakpoint:** `(min-width: 720px) and (min-height: 560px)`. Design brief's 720 px width, plus the tech plan's height guard so a landscape phone never gets a spread it can't fit. Filter rail from 1024 px (design).
- **Filters are chips, not native selects.** Design decides look; the tech plan preferred selects. Chips are `<button aria-pressed>` (single choice per row), Tab-navigable. Member chips narrow to the chosen group, era chips to group and member.
- **Accent:** design brief's `#9D8DF1`, derived with `color-mix(in srgb)` and static fallbacks.
- **Holo layers move with `transform`** (tech plan), shaped by the design brief's layer table. The "colour only where the light falls" mask sits on a wrapper that is translated, so no mask or background-position repaints per frame. Opacities are `calc()` on `--t`.
- **Tilt smoothing:** design's lerp (0.18 per frame), not the tech plan's spring. The loop stops itself when settled.
- **Page turn:** a rAF tween of one leaf's `transform` with the design's bezier curves, not a CSS transition, so a swipe can hand off mid-turn with the remaining duration.
- **Binder order:** group, era, member in the order they first appear in `cards.js`, not alphabetical. Collectors file eras by release, and the collector adds them in that order; alphabetical would put a 2026 era before a 2024 one.
- **Wishlist and route links** are plain `href="#wishlist"` links (they add a history entry, so the phone's back button returns to the binder). Filter changes use `location.replace`, so they don't.
- **Placeholder tint** hashes `group + era` (design), not group only (tech plan).
- **Test photos** in `tools/test/fixtures/` are abstract ImageMagick shapes, no people, used only by the screenshot script. Shipped `cards/` is empty.

## Review round 1 (fixes)
- **Holo bug found in review:** the thin-film layers were never positioned (zero height), and `isolation` plus containment on `.fx` stopped every layer blending with the photo. Fixed: layers blend with the photo (`overlay`), offsets in card units (`cqw`/`cqh`, container on the card face), finer bands. The star sleeve is bright only where the light falls.
- **Wishlist ignores binder filters**, and "copy link" always copies a bare `#wishlist` (culture review: family must see the whole list). Captions use plain words for family ("pre-order gift from …", "event card, not sold in shops").
- **Re-pagination cancels a page turn in flight** (generation counter), fixing a corrupted page count after filtering mid-turn.
- **Dialog fallback for browsers without `<dialog>` removed** (iOS < 15.4); it could not close.
- **Gyro button label** is "phone tilt" (culture review), to fit one line at 390 px.
- **Turn engine kept as a rAF tween**, not rewritten as WAAPI. See size note.
- **Known deviation, app size:** `app.js` is about 50 KB unminified against the 30 KB aim. The code reviewer estimated 8 to 10 KB of trims, and that reaching 30 KB would need a rewrite of the page-turn engine. I chose working, reviewed behaviour over the rewrite. Gzipped it is about 14.6 KB, and no time is spent on long tasks (checked at 6× CPU throttle).
- Spread page turn "mirrored page" (design review) checked at small and large angles: the leaf shows the right faces. It was the edge-on frame. No change.

## Review round 2
- Verifier found no HIGH left. New MEDIUM (binder text readable through the open-card backdrop) fixed: backdrop .94 on phone, .95 on desktop. No `backdrop-filter` blur, which stutters on mid-range Android.

## Phase 5: album opening
- Lives in its own file, `album.js`, at `#album`, linked as "album" in the header next to "wishlist". `app.js` exposes a small `window.BINDER` object for it.
- Pool is owned and WTT cards (never wishlist). The same card never comes out twice in a row. No counters, no currency, no attempts tally.
- The card slides up and stays half inside the album, like a pc poking out of the top, rather than jumping in front. Tap it to open it large (same card view as the binder).
- Reduced motion: no shake and no slide; the card appears with the reveal line.
- Light review: no HIGH. One MEDIUM fixed: leaving `#album` mid-opening left the old sequence running against the reset stage (null error, stuck half-open state). Each opening now carries a run number and `reset()` cancels it.
- LOWs fixed: the cover has a back face and stops at -125°, so it reads as an album hanging open, not a plain square; the label sits above the shrink-wrap shine. `.album` clips sideways overflow from the open cover on narrow phones.
- Final checks: `npx serve` and double-clicked `file://` both run the full flow (binder, card, flip, wishlist, copy, album) with no console errors and no off-site requests.

## Add-a-card helper (after v1)
- `add.html` + `add.js` + `add.css`, a separate page and not linked from the binder, so visitors never see it. It saves and uploads nothing: there is still no backend.
- Photos are cropped in the browser to the card's 55:85 shape (drag, zoom, turn) and saved as 660×1020 jpg at quality .85, so about 50 to 200 KB, not 3 to 5 MB. The name is `card-<id>.jpg` / `card-<id>-back.jpg`, matching what the binder looks for.
- The next card number is the highest in `cards.js` plus one. Numbers handed out on this device are remembered in localStorage, because several cards are often made before `cards.js` is updated. A number already in `cards.js` is refused.
- The line is built with JSON string escaping, so quotes and apostrophes in names or notes cannot break `cards.js`. Checked: a made line parses, and the card opens in the binder with its photo, note and type.
- "add another card" keeps group and era, because cards usually come in batches from one album.
