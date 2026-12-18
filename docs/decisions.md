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
