# Design brief: the collector's photocard binder

Phase 2, design subagent. Decides look and motion. Wording comes from `culture-brief.md`; any string here not in that brief is marked *(new string)* for the culture reviewer.

---

## 1. Direction

**A. Pastel stationery (chosen).** Matte lilac PVC binder on a warm desk under one lamp. Off-white pages, frosted sleeves, silver rings, label-maker name strip, deco clustered in one cover corner. Chrome near-neutral so photos carry the colour.

**B. Clear PVC and glitter.** Translucent cover, glitter, iridescent edges. Rejected: competes with the sleeve holo, needs `backdrop-filter` (stutters on mid-range Android), tips into "sparkle GIF".

**C. Black binder, toploader gallery.** Matte black, silver label, dark pages. Rejected: contradicts the off-white stationery in the culture brief, glare reads harsh, drifts toward "gamer".

**Why A:** it is how binder tours look (warm light, pale paper, plastic catching light), it gives the holo a quiet surface, and every material is cheap in CSS: flat colours and gradients, no blur.

---

## 2. Tokens

Static values first; the `@supports` block replaces the derived ones, so changing `--accent` alone recolours everything. Without `color-mix()` (Safari < 16.2, Chrome < 111) the static lilac fallbacks stay: correct, not re-tinted.

```css
:root {
  /* the one colour to change */
  --accent: #9D8DF1;                 /* lilac */

  /* derived: static fallbacks (computed from #9D8DF1) */
  --accent-ink:   #51487B;           /* text, selected chips, focus ring */
  --accent-tint:  #EDEAFC;           /* chip hover, wishlist pocket wash */
  --accent-tint-2:#DDD7FA;           /* placeholder back, washi tape */
  --cover:        #CEC5EF;           /* binder cover */
  --cover-deep:   #B8ACF0;           /* cover edge, ribbon */

  /* neutrals */
  --desk:    #ECE8E3;
  --desk-hi: #F7F3EC;
  --page:    #FBF9F6;
  --page-2:  #F3F0EB;                /* pocket recess, image loading */
  --tape:    #26222D;                /* label-maker tape */
  --tape-ink:#F4F1EA;
  --ink:     #26222D;
  --ink-2:   #5B5563;
  --ink-3:   #6E6876;                /* only on --page or white */
  --scrim:   rgb(26 22 38 / .78);    /* open-card backdrop */
  --on-dark: #F4F1EA;
  --metal: linear-gradient(90deg,#9EA3AD,#F4F5F7 45%,#C9CCD3 70%,#8D929C);
}
@supports (color: color-mix(in srgb, red, blue)) {
  :root {
    --accent-ink:    color-mix(in srgb, var(--accent) 42%, #1A1626);
    --accent-tint:   color-mix(in srgb, var(--accent) 18%, #FFFFFF);
    --accent-tint-2: color-mix(in srgb, var(--accent) 35%, #FFFFFF);
    --cover:         color-mix(in srgb, var(--accent) 45%, #F6F3EE);
    --cover-deep:    color-mix(in srgb, var(--accent) 70%, #F6F3EE);
  }
}
```

Mixes are `in srgb` on purpose so the ratios below are predictable.

**Contrast (WCAG 2.x, checked):**

| Text / background | Ratio |
|---|---|
| `--ink` on `--page` / `--desk` / `--cover` | 14.8 / 12.8 / 9.5 |
| `--ink-2` on `--page` / `--desk` / `--accent-tint` | 6.8 / 5.9 / 6.1 |
| `--ink-3` on `--page` | 5.1 (fails on `--desk` at 4.4: never use it there) |
| `--accent-ink` on `--page` / `--accent-tint` / `--accent-tint-2` / `--cover` | 7.8 / 6.9 / 5.9 / 5.0 |
| white on `--accent-ink` (selected chip, copy button) | 8.2 |
| `--tape-ink` on `--tape` | 12.9 |
| `--on-dark` on `--scrim` over desk | > 12 |

`--ink-2` on `--cover` is 4.4: use `--ink` for all cover text. Raw `--accent` on `--page` is 2.7: never text, never a focus ring, only fills and deco.

Swap test, `--accent-ink` on `--page`: pink #E86A92 8.3, blue #4F9BE8 8.1, green #3BB58A 7.6, yellow #F2B33D 6.3, near-white #E8E8E8 4.8. Any bias colour passes.

**Type.** System stack; nothing here needs a web font.

```css
--font-ui:    ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
--font-label: ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", monospace; /* label-maker strip, page numbers */
--fs-cover: clamp(28px, 8.5vw, 44px);  /* 700, line-height 1.1 */
--fs-h:     20px;  /* 650, 1.25: sheet and wishlist headings */
--fs-body:  16px;  /* 400, 1.45 */
--fs-small: 14px;  /* 500, 1.4: chips, captions, buttons */
--fs-tag:   12px;  /* 650, 1.2, letter-spacing .06em: ISO/WTT/×2 tags, page numbers */
```

Numbers use `font-variant-numeric: tabular-nums`. All UI lowercase per culture brief; never `text-transform` the collector's data.

**Spacing** (4 px base): `--s1:4px --s2:8px --s3:12px --s4:16px --s5:20px --s6:24px --s7:32px --s8:48px`.

**Radii:** `--r-card: 5.5% / 3.56%` (real 3 mm corner on 55 mm, circular at any size), `--r-page: 4px 14px 14px 4px` (ring side tighter), `--r-cover: 6px 16px 16px 6px`, `--r-chip: 999px`, `--r-sheet: 20px 20px 0 0`, `--r-btn: 14px`.

**Shadows:**
```css
--sh-page:  0 1px 2px rgb(38 34 45 / .08), 0 10px 28px -10px rgb(38 34 45 / .22);
--sh-cover: 0 2px 3px rgb(38 34 45 / .12), 0 18px 40px -14px rgb(38 34 45 / .35),
            inset 0 1px 0 rgb(255 255 255 / .45), inset 0 -2px 0 rgb(0 0 0 / .06);
--sh-card:  0 1px 1px rgb(38 34 45 / .10);                     /* card in pocket */
--sh-open:  calc(var(--ry) * -0.6px) calc(20px + var(--rx) * 0.6px) 50px -18px rgb(20 16 30 / .55);
--sh-btn:   0 1px 0 rgb(255 255 255 / .6) inset, 0 2px 6px -2px rgb(38 34 45 / .25);
```
`--sh-open` moves opposite the tilt (`--rx`, `--ry` in degrees).

### Materials

**Desk:** `radial-gradient(120% 70% at 50% 0%, var(--desk-hi), var(--desk) 70%)`, fixed. The one warm lamp.

**Binder cover:** `--cover`, `--sh-cover`, `--r-cover`. Grain: inline SVG `feTurbulence` (baseFrequency .9) data URI, multiply, 7%. A 3 px `--cover-deep` band 18 px from the spine is the hinge. Matte: no holo.

**Label-maker strip:** `--tape` background, `--tape-ink` text in `--font-label`, 600, lowercase, `letter-spacing: .14em`, padding 6px 12px. Embossed letters: `text-shadow: 0 1px 0 rgb(0 0 0 / .5), 0 -1px 0 rgb(255 255 255 / .12)`. Ends cut with `clip-path: polygon(3px 0, calc(100% - 3px) 0, 100% 50%, calc(100% - 3px) 100%, 3px 100%, 0 50%)`. Rotated −1.5°. Text: `{name}'s binder`.

**Deco cluster** (lower-right cover corner only, ~140 px square at 390, pieces overlapping): washi tape (`--accent-tint-2` 75%, rotated 9°, zigzag clip-path ends), a die-cut ⋆ sticker (white, 3 px white border, small shadow, −8°, half over the edge), a small 포카 sticker (white rounded rect, `--ink` 12 px), and a ribbon bow on the top ring (two rounded rects in `--cover-deep` at ±25° plus a knot).

**Rings and spine:** phone pages have a 22 px left gutter with six punched holes (9 px, `--desk`, inset shadow) and three ring arcs (6 px, `--metal`) crossing the edge. Spread: 32 px spine, `--cover-deep` with `linear-gradient(90deg, rgb(0 0 0 / .10), transparent 30% 70%, rgb(0 0 0 / .10))`, three ring arcs across it.

**Page surface:** `--page`, `--sh-page`, `--r-page`, grain at 3%. Pockets are `--page-2` with 1 px weld seams `rgb(38 34 45 / .10)` and a pocket mouth on top: `inset 0 2px 0 rgb(255 255 255 / .9), inset 0 3px 0 rgb(38 34 45 / .06)`. Page number at the foot in `--font-label`, `--fs-tag`, `--ink-3`.

**Clear sleeve** (every pocket and the open card): a layer above the photo, 3 px larger than the card each side. Haze `rgb(255 255 255 / .06)`, edge frost `inset 0 0 0 1px rgb(255 255 255 / .55), inset 0 0 6px rgb(255 255 255 / .35)`, 1 px top highlight. Holo in section 5.

**Toploader** (open view, `fav` only): rigid frame 8 px wider than the sleeve, 1 px `rgb(255 255 255 / .7)` border, brighter left bevel. Top edge only: three 10 px pearl beads (`radial-gradient(circle at 35% 30%, #fff, #ECE6F0 55%, #C9C0D0)`) and a tiny `--accent` bow.

---

## 3. Layouts

Card ratio 55:85 everywhere. Pocket = card + 5 px each side. Gap between pockets 10 px (12 px on spreads).

| Viewport | Binder | Page (w × h) | Card | Pocket |
|---|---|---|---|---|
| 360 × 780 | one page, 2×2 | 336 × 478 | 128 × 198 | 138 × 208 |
| 390 × 844 | one page, 2×2 | 366 × 524 | 143 × 221 | 153 × 231 |
| 768 × 1024 | spread, 2×2 per page | 344 × 524 each, 32 px spine | 144 × 223 | 154 × 233 |
| 1280 × 900 | spread, 2×2 per page | 442 × 680 each, 32 px spine | 180 × 278 | 190 × 288 |

Page padding: 14 px, plus the 22 px ring gutter on the ring side. Page height = padding + 2 pockets + gap + 38 px foot for the page number.

**Sizing rule:** card width = min((page width − gutters) / 2, (available height − chrome) / 2 × 55/85). Phone chrome = 52 px header + 64 px bar + `env(safe-area-inset-bottom)` + 16 px. Short phones shrink pockets; the page never scrolls.

**Breakpoint:** spread at `min-width: 720px` and `min-aspect-ratio: 3/4`. Filters: bottom sheet below 1024 px, left rail from 1024.

**Phone (360, 390):**
- Header 52 px: small label-strip name left, `wishlist` right (44 px target). No hamburger.
- Cover first, same size as a page.
- Bottom bar 64 px + safe area, solid `--page`: `filter` left (`filter · 2` when active), `prev`, `page 3 of 9` (`--ink-2`), `next` at the right edge under the thumb. Buttons 48 px. On the cover the bar holds only `open binder`, full width, 52 px, `--accent-ink` with white text.
- Filter sheet: max 82dvh, `--r-sheet`, grab handle, heading `filter`. `status` chips (`all` `have` `ISO` `WTT`) first, then `group`, `member`, `era` as wrapping chip rows; member chips narrow to selected groups. Sticky footer: `clear filters` (text) and `close` (filled). Results update live behind it.
- Chips: 44 px tall, `--fs-small`. Off: `--page`, 1 px `rgb(38 34 45 / .18)` border. On: `--accent-ink` fill, white text, leading ✓ (not colour alone), `aria-pressed`.

**Tablet (768):** spread centred, 24 px margins, header 56 px, bottom bar centred at max 520 px, sheet max 560 px.

**Desktop (1280):** header 64 px. Sticky 232 px filter rail on the left with `clear filters` at its foot. Spread centred in the rest. Round 56 px `prev`/`next` 24 px outside each page edge; `page 3–4 of 9` *(new format)* under the spread. 232 + 32 + 916 + margins ≈ 1220.

**Open card:**
- Phone: scrim. Card height min(100dvh − 300px, 470px), upper area. Below: member (`--fs-h`), `group · era · type`, then version, `from`, copies, condition, note as a compact list in `--on-dark`. Action row at the bottom: `tilt with phone` (only where supported), `flip`, `close`, 48 px, `rgb(255 255 255 / .12)` fill. Also a 44 px ✕ top-right.
- Desktop: card min(72vh, 600px) left, details right (max 320 px), buttons under details.

**Wishlist (`#wishlist`):** same desk and header; `back to binder` *(new string)* replaces `wishlist`.
- `wishlist` title, then the intro in `--ink-2`, max 34ch.
- Grouped by group then era (`{group} · {era}` subheads). Cards in clear sleeves with photo or placeholder front, never the faded template: family needs to see the card. Columns: 2 at phone (gap 12), 3 at 768, 5 at 1280 (max 1040).
- Caption: member (600), then type, version and shop in plain words, e.g. `POB from Shop name`. No ISO tags here.
- `copy link`: phone, sticky bottom, full width − 32 px, 52 px, `--accent-ink`, white. Desktop: inline under the intro. Toast 8 px above it (`--ink` fill, `--page` text), 2400 ms, `aria-live="polite"`, with the confirmation or fallback copy.

---

## 4. Motion

Only `transform`, `opacity` and custom properties. Pointer input sampled in `requestAnimationFrame`.

**Page flip, phone.** The page turns around its ring edge, like a refill.
- Drag follows the finger: `rotateY = clamp(dx / pageWidth × 180°, −180°, 0)`, mirrored for prev. `perspective: 1400px`, `transform-origin: left center`, `backface-visibility: hidden`, next page revealed beneath.
- Direction lock after 10 px: if |dy| > |dx| × 1.2 it is a scroll, no flip. Under 10 px of travel is a tap.
- Commit at |dx| ≥ 30% of page width, or release velocity ≥ 0.45 px/ms with |dx| ≥ 24 px.
- Commit: finish in 480 ms `cubic-bezier(.22,.75,.25,1)`, scaled by remaining angle (min 200 ms). Cancel: back in 260 ms `cubic-bezier(.2,.8,.2,1)`.
- Also animating: shade on the turning page, opacity 0 → .18 at 90° → .06 at 180°; shadow on the page beneath, .25 → 0; `translateZ(8px)` lift at mid-turn.
- Buttons and arrow keys run the same turn. At most one extra turn queues.

**Page flip, spread.** Right page turns over the spine, 600 ms, same curve and thresholds. Cover opens with the same turn, 640 ms.

**Tilt (open card).** Pointer position over the card → −1..1; `--ry = x × 14°`, `--rx = −y × 14°`. Max 14°. Smoothing per frame: `current += (target − current) × 0.18`. Release: back to flat in 450 ms `cubic-bezier(.2,.8,.2,1)`. `scale(1.02)` while touched. Gyro: `gamma` and `beta − baseline` (captured at permission), ±20° → ±1, same clamp.

**Grid hover** (`hover: hover` and `pointer: fine` only): max 6°, `translateY(−3px)`, holo at 40%, ease back 300 ms. Nothing on touch.

**Open/close: FLIP from the pocket.** Measure the pocket card, invert from the final position with translate and scale, play to identity in 420 ms `cubic-bezier(.2,.8,.2,1)` with `rotateX(8°) → 0`, so it reads as pulled out. Scrim 0 → 1 in 280 ms. The pocket shows an empty sleeve meanwhile. Details fade in 180 ms after 200 ms. Close: reverse, 340 ms `cubic-bezier(.4,0,.2,1)`, back into its pocket; if that pocket is gone, 200 ms fade to scale .96.

**Flip to back.** `rotateY` 0 → 180°, 600 ms `cubic-bezier(.45,.05,.25,1)`, tilt kept on a parent so they combine. The sleeve and its holo stay; only the card inside turns. Label swaps at 300 ms.

**Bottom sheet:** in 280 ms `cubic-bezier(.2,.8,.2,1)`, out 200 ms `cubic-bezier(.4,0,1,1)`; dismiss by dragging 25% or 0.5 px/ms.

**Image load:** opacity 0 → 1, 240 ms. No shimmer.

---

## 5. Holo: the sleeve, not the photo

Custom properties set per frame: `--mx`, `--my` (pointer position over the card, 0–100%), `--t` (tilt magnitude, 0–1 = √(rx² + ry²) / 14°). Every layer is a pseudo-element or child of `.sleeve`, which sits above the photo. The photo element itself is never filtered or recoloured.

| # | Layer | Paint | Blend | Opacity = f(t) |
|---|---|---|---|---|
| 1 | Haze and edge frost | section 2 sleeve | normal | constant |
| 2 | Specular sheen | `linear-gradient(115deg, transparent 30%, rgb(255 255 255 / .55) 48%, transparent 62%)`, `background-size: 250% 250%`, position = `--mx` `--my` | `soft-light` | .08 + .22t |
| 3 | Thin-film bands | `repeating-linear-gradient(125deg, …)` with stops in low-chroma pastels (pale cyan #CFEFF2, lilac #E2D6F6, peach #F6DCCB, mint #D6F2DF, back to cyan), period 9% of card width; position moves at 3× the pointer delta so bands slide faster than the glare | `overlay` | .03 + .42t |
| 4 | Interference cross-bands | same palette at 55°, period 13%, moves at −2× pointer | `overlay` | .25t |
| 5 | Fresnel edge | `radial-gradient(farthest-corner at (100 − mx)% (100 − my)%, transparent 55%, rgb(255 255 255 / .35))` | `soft-light` | .05 + .3t |
| 6 | Glare hotspot | `radial-gradient(circle at var(--mx) var(--my), rgb(255 255 255 / .75) 0, rgb(255 255 255 / .2) 18%, transparent 42%)` | `overlay` | .12 + .5t |

Layers 3 and 4 are masked with `mask-image: radial-gradient(circle at var(--mx) var(--my), #000 0, #000 15%, transparent 55%)`, so colour only appears in the region the light is hitting and travels with it.

**Avoiding "rainbow pasted on top":**
- Pale hues (OKLCH chroma under ~0.08) in `overlay`/`soft-light` shift the photo's lightness instead of painting over it. Photo blacks stay black.
- Colour only under the moving mask; most of the card is always plain photo through haze.
- Narrow repeating bands, like thin-film interference, never one wide spectrum.
- Bands, glare and edge move at different rates and directions: that reads as depth.
- At `t = 0` coloured opacity totals under .05: a clean sleeve with a soft lamp reflection.
- The sleeve's frosted edge sits 3 px outside the card, so it reads as an object in front.

**Grid:** desktop hover uses all layers × .4. Touch at rest: layer 1 plus layer 6 fixed at `--mx: 30% --my: 18%`, opacity .12, nothing else.

**`fav` star-holo sleeve:** layer 3 is masked by an inline SVG data URI of four-point stars (16 px and 9 px, scattered in a 64 px tile), intersected with the pointer mask (`mask-composite: intersect`; `-webkit-mask-composite: source-in`). Opacity .12 flat (stars faintly visible, like a real deco sleeve) to .7 at full tilt. Plus sparkle: two white `radial-gradient` dot grids (1 px dots on 7 px and 11 px tiles), `screen`, pointer-masked, opacity .5t. In the grid, `fav` pockets get a star sticker half over the top-right sleeve corner.

---

## 6. Placeholder cards

**Front (no photo).** `linear-gradient(160deg, a, b)` from one of six pastel pairs, picked by hashing `group + era` so an era matches: `#F6D6E0→#E7C3D3`, `#D9E6F7→#BFD3EE`, `#DDEFE4→#BEDDCB`, `#F8E7C9→#EDCFA3`, `#E6DDF6→#CDBFEC`, `#EAE6E1→#D3CCC4`. Grain 5%, one soft white diagonal light band at 25%. `--ink` text, 9.1:1 or better on all. Bottom-left, padding 8% of card width: member 700 at 11% of card width, then group and era at 6.5%, 500. Type tag top-right as a white 70% pill. No figures, silhouettes or hearts.

**Wishlist gap in the binder.** An empty sleeve with a printed template: dashed 1.5 px `rgb(38 34 45 / .25)` card outline, `--accent-tint` wash at 50%, member and era centred in `--ink-3`, `ISO` tag top-left. Tapping opens the card view with the placeholder front.

**Back (no back photo).** `--accent-tint-2` with a 45° pinstripe (1 px `rgb(255 255 255 / .5)` every 6 px). Centred: a 40 px white circle with ⋆ in `--accent-ink`; group, era and version in `--ink` 600. Foot: `back not photographed yet` in `--ink-2` 14 px on a solid `--accent-tint` band (6.1:1). Real pc back layout, no logo.

---

## 7. States

| State | What shows | Copy |
|---|---|---|
| Empty collection | Cover as normal with count line hidden. Page 1 has four empty sleeves; pocket one holds a note card (white, faint ruled lines every 18 px, rotated −2°, `--ink`, 14 px) | `no cards sleeved yet. the first pull goes in pocket one.` |
| Image loading | Pocket shows `--page-2` under the sleeve at the reserved 55:85 size; photo fades in. Load error falls back to the placeholder front | none |
| Missing back photo | Placeholder back above; `flip` still works | `back not photographed yet` |
| Empty wishlist | Note card centred where the grid would be; copy link button hidden | `the ISO list is empty. all caught up, for now.` |
| No filter results | One page with a note card in pocket one, plus a 48 px `clear filters` button under it; filter button keeps its count | `nothing in this combo. try another member or era.` |

Other copy placed by this brief: cover `poca, sleeved and sorted ♡` then `{n} cards sleeved · {m} on the ISO list`; wishlist intro `the cards i'm still hunting. if you see one, you know who to tell ♡`; toast `link copied. send it to the group chat.` or `couldn't copy. long-press the address bar instead.`; gyro denied `drag to tilt instead`.

---

## 8. Accessibility, reduced motion, contrast

**Focus:** `outline: 3px solid var(--accent-ink); outline-offset: 3px;` on `:focus-visible`. On the scrim and dark surfaces, `outline-color: var(--on-dark)`. Both exceed 3:1 against their surroundings. Pockets show the ring around the sleeve, following `--r-card`. Never `outline: none` without this replacement.

**Targets:** every control at least 44 × 44 px; primary bar and open-card buttons 48 px; chips 44 px tall with 8 px gaps.

**`prefers-reduced-motion: reduce`:** no tilt, no gyro button, no hover tilt, no FLIP. Holo static: `--mx: 30%; --my: 18%; --t: .3`, so the sleeve still shows a still shine. Page change is instant. Flip to back and open/close are 120 ms opacity crossfades. Sheet appears without sliding.

**`prefers-contrast: more`:** sleeve layers 2–6 at half opacity, `--ink-2` and `--ink-3` replaced by `--ink`, chip and pocket borders 1.5 px `--ink`, note cards get a 1 px `--ink` border.

**`forced-colors: active`:** drop all holo, grain and deco layers (`display: none`), let system colours draw borders and text.

---

## 9. Screenshot checklist for the design reviewer

1. Cover at 390: matte cover, label-strip name, deco in one corner only, `open binder` under the thumb.
2. Page at 360 and 390: 2×2 at section 3 sizes, ring gutter, page number, no vertical scroll.
3. Bottom bar `filter · prev · page x of y · next`, 48 px, safe-area padding.
4. 1440 × 900: 8-pocket spread, ringed spine, filter rail, round prev/next.
5. Wishlist gaps show as template sleeves with ISO tags.
6. Mid-tilt: colour only near the glare, photo blacks intact, sleeve edge outside the card, shadow opposite the tilt.
7. Same card at `--t: 0`: plain clear sleeve, no rainbow.
8. `fav`: star sleeve, beaded toploader, star sticker on the pocket.
9. Back: real photo, or pinstripe placeholder with the exact copy.
10. Filter sheet: status first, selected chips filled with ✓, footer buttons.
11. Wishlist: intro, grouped captions in plain words, sticky `copy link`, correct toast.
12. Empty and no-results: note card in pocket one, exact copy.
13. Reduced motion: static shine, no tilt; focus ring visible on a pocket and a chip.
14. `--accent` set to pink: cover, chips, focus, button, placeholder back all follow.
15. None of: skylines, red hearts, emoji walls, glitch, prices, "rare", silhouettes.
