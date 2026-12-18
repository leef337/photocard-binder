# Tech plan: the collector's photocard binder

Phase 2, code subagent. This file decides implementation. Look and motion numbers come from `docs/design-brief.md`; every visual value here is a placeholder written as `DESIGN:name`. Wording comes from `docs/culture-brief.md`; any new string here is marked `CULTURE?` for approval.

---

## 1. Files

```
index.html          markup shell, noindex, script tags at end of body
styles.css          all styles; tokens at top as custom properties
cards.js            window.SITE + window.CARDS, commented for non-coders
app.js              one IIFE, 'use strict', no globals except window.SITE/CARDS/CARD_FILES
cards/              card-001.jpg, card-001-back.jpg, optional .webp copies
cards/files.js      window.CARD_FILES = {}; written by the optimiser, shipped empty
fonts/              self-hosted OFL woff2, only if the design brief picks a font
tools/optimise.sh   optional image optimiser
tools/test/         Playwright scripts + package.json (dev only, never loaded by the site)
docs/               briefs, decisions, tasks
screenshots/        Playwright output
README.md
```

Script order at the end of `<body>`: `cards.js`, `cards/files.js`, `app.js`. All classic scripts, no `defer` needed at end of body. No `fetch`, no modules, no workers, no service worker. Everything runs from `file://`.

`cards/files.js` is shipped as an empty object on purpose: a `<script src>` that 404s logs a console error, so the file must always exist.

Fonts over `file://`: Chrome allows them; Firefox allows them because `fonts/` is a subdirectory of the page's folder. Use relative URLs only.

---

## 2. `cards.js` and the site config

The config lives at the top of `cards.js`, so the collector edits one file for everything.

```js
// ── 1. your binder ─────────────────────────────
window.SITE = {
  name: "my",          // shown as "name's binder". first name or handle only
  accent: "#b9a2ff"     // your bias colour. any CSS colour works
};

// ── 2. adding a card: copy this line, paste it at the end of the list, change the words
// { id: "001", member: "", group: "", era: "", status: "owned" },
//
// status is one of: "owned"  "wishlist"  "trade"
// got a photo of the front? save it as cards/card-001.jpg and add  photo: true
// got the back too?          save it as cards/card-001-back.jpg and add  back: true
// a comma at the end of every line is fine, even the last one.
// (longer list of optional extras with examples below)

window.CARDS = [
  { id: "001", member: "Member A", group: "Group X", era: "Starfall", status: "owned" },
];
```

Sample data ships with invented names only ("Member A", "Group X", "Starfall"), per the culture brief.

### Normalisation in `app.js`

`normalise(raw)` runs once at startup and returns a clean array. Rules:

| Input problem | Result |
|---|---|
| `window.CARDS` missing or not an array (usually a typo in `cards.js`) | Empty collection plus an on-page note: `couldn't read cards.js. check the last card you added for a missing comma or quote.` `CULTURE?` |
| Entry is not an object | Dropped |
| `id` missing or duplicate | Kept, given an internal key, `photo`/`back` forced `false` (no file to map to) |
| `id` given as a number (`7`) | `String(id).padStart(3, "0")` |
| `member`/`group`/`era` empty | Shown as `?`; still filterable |
| `status` unknown | `"owned"`. Typos are usually "owned"-ish; a wrong ISO gap is worse than a wrong "have" |
| `type` unknown | `"other"` |
| `copies` not a whole number ≥ 1 | `1` |
| `condition` unknown | Hidden |
| `note` longer than 80 chars | Kept, CSS clamps to two lines |
| All strings | Trimmed; rendered with `textContent` only, never `innerHTML` |

**Warnings.** The definition of done is zero console errors. `console.warn` is not an error, and a collector adding cards benefits from a hint, so the validator collects problems and calls `console.warn` **once**, as one grouped message listing card ids and fixes. Tests run against the shipped sample data and assert zero errors **and** zero warnings, so a warning only ever appears when the collector's own data has a mistake. Nothing is shown on the page for field-level problems: friends don't need to see them.

`window.onerror` is set before `cards.js` loads (tiny inline script in `<head>`) to record that `cards.js` failed to parse. Over `file://` Chrome reports only "Script error.", so the message is generic; the SyntaxError itself still appears in the console and cannot be avoided. README says so.

### Accent colour

```js
var probe = document.createElement("i");
probe.style.color = SITE.accent;               // invalid colour leaves it ""
if (!probe.style.color) SITE.accent = DEFAULT_ACCENT;
root.style.setProperty("--accent", SITE.accent);
// luminance of the computed rgb() decides ink on accent: --on-accent black or white (AA)
```

Tints come from `color-mix(in oklab, var(--accent) N%, white)` in CSS, with a plain fallback colour declared first for older Safari.

---

## 3. Images, flags and the optimiser

**Flags prevent 404s.** A front image is requested only when the card has `photo: true` or `CARD_FILES[id]` lists it. Same for backs. No guessing, no probing, so no network errors in the console.

**Extension.** `cards.js` never says the extension. `cards/files.js`, written by the optimiser, says which `.webp` files exist:

```js
window.CARD_FILES = { "001": { front: "webp", back: "webp" }, "002": { front: "webp" } };
```

`src = CARD_FILES[id] && CARD_FILES[id].front ? "cards/card-"+id+".webp" : "cards/card-"+id+".jpg"`.

Why not `<picture>`: the browser picks the first `<source>` whose `type` it supports and never falls back if that file 404s. A WebP source for a card that was added after the optimiser last ran would be a broken image plus a console error. The manifest only lists files that exist, so it cannot lie. A card listed in `CARD_FILES` also counts as `photo: true`, so running the optimiser fixes a forgotten flag. WebP is supported by every target browser (Safari 14+), so no format negotiation is needed.

**Markup per image.**

```html
<img src="cards/card-007.jpg" alt="Member A, Group X, Starfall album pc, ver. B. In the collection."
     width="550" height="850" loading="lazy" decoding="async" class="card-img">
```

`width`/`height` give the 55:85 ratio before load; CSS also sets `aspect-ratio: 55 / 85` on the pocket so nothing jumps, even for placeholders. Fade-in: `load` listener adds `.is-loaded` (opacity transition, `DESIGN:img-fade`); if `img.complete && img.naturalWidth` is already true at insert time, add it immediately. `onerror` swaps in the placeholder card. That path still logs the browser's own network error; it only happens when the flag is wrong, and README explains the fix.

Lazy loading: only the visible page and its neighbours exist in the DOM (section 5), so `loading="lazy"` mainly matters for the wishlist grid. Neighbour pages sit under the current page and are inside the viewport, so they load eagerly, which is the preload we want.

The open card reuses the same URL (cached), so no second download.

**Placeholder card** (no photo): a `<div>` with gradient plus three lines of text, `Member / Group / Era`. The hue is derived from a string hash of `group` so a group's cards share a tint without the code knowing anything about real groups. Alt pattern from the culture brief, prefixed `placeholder card: `.

**Optimiser: `tools/optimise.sh`.** One command, optional, POSIX shell (macOS and Linux; Windows users skip it).

- Uses `cwebp` if present, else ImageMagick (`magick` or `convert`). If neither, prints the one-line install command (`brew install webp` / `sudo apt install webp`) and exits 0.
- For every `cards/card-*.jpg|jpeg|png`: writes `cards/card-*.webp`, 800 px wide, quality 82, keeps originals untouched (they stay the fallback and the master copy).
- Skips files whose `.webp` is newer than the source.
- Rewrites `cards/files.js` from the `.webp` files that exist.
- Never touches `cards.js`.

---

## 4. Routing, filters and copy link

### Hash scheme

```
(empty) | #binder                     binder, cover
#binder?group=G&member=M&era=E&status=wishlist   binder, filtered, opens at page 1
#wishlist                             wishlist page (the link family gets)
#wishlist?group=G                     wishlist, narrowed
```

`status` values are the data values (`owned`, `wishlist`, `trade`), not the chip labels. Values use `encodeURIComponent`, parsed with `URLSearchParams` on the part after `?`. Values not present in the data are dropped silently. Page number and open card are not in the hash for v1.

Writes use `location.replace(base + newHash)`, not `history.pushState`: no history spam, works on `file://` (pushState can throw a SecurityError on opaque `file://` origins in some browsers), and iOS edge-swipe "back" leaves the site cleanly instead of stepping through filter states. A `hashchange` listener re-renders when the hash changes from outside (typed URL, back button), with a guard so our own `replace` doesn't render twice.

### Filters

Built from the normalised data, never from hardcoded lists.

- **group**: native `<select>`, options are distinct groups in binder sort order, plus `all`.
- **member**: options narrowed to members present in the chosen group. If the current member is not in the new list, reset to `all`.
- **era**: narrowed by group and member the same way.
- **status**: four chips (`all · have · ISO · WTT`), implemented as a radio group (`<input type="radio">` styled as chips) so arrow keys work for free.
- `clear filters` resets all four and writes `#binder`.

Native selects on purpose: the OS picker on phones is thumb friendly, accessible and long-list safe.

Pipeline on any change: `filtered = sorted.filter(match)` → `paginate()` → render → write hash. On the wishlist page, the status filter is hidden and fixed to `wishlist`.

### Copy link

Copies `base + "#wishlist"` plus the wishlist's current narrowing, if any.

```js
function copy(text) {
  if (navigator.clipboard && window.isSecureContext)
    return navigator.clipboard.writeText(text).catch(function () { return legacy(text); });
  return Promise.resolve().then(function () { return legacy(text); });
}
function legacy(text) {               // execCommand path, iOS-safe
  var t = document.createElement("textarea");
  t.value = text; t.readOnly = true; t.className = "visually-hidden";
  document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
  var ok = document.execCommand("copy"); t.remove();
  if (!ok) throw new Error("copy");
}
```

States: the button's own label swaps to the culture brief's confirmation for `DESIGN:copied-duration`, mirrored into an `aria-live="polite"` region. On failure, show `couldn't copy. long-press the address bar instead.`

Over `file://`, the copied link is a path on the collector's computer that nobody else can open. When `location.protocol === "file:"`, show a small note under the button: `this copies a link to the file on this computer. put the site online to share it.` `CULTURE?` The copy still works so she can test it.

---

## 5. Pagination and the binder

**Model.** Every page holds 4 pockets (A5, 2×2), at every size. Breakpoint changes only how many pages are visible.

```js
var SPREAD = matchMedia("(min-width: 768px) and (min-height: 560px)"); // DESIGN:bp-spread
// pages: [[card,card,card,card], ...]  from the filtered, sorted list
// view index 0 = cover; phone: view n = page n; spread: view n = pages 2n-1 and 2n
```

The media query string mirrors the CSS breakpoint and has a comment pointing at it. The min-height stops a landscape phone (844×390) from getting a spread it can't fit.

**Sort.** group, era, member, id (culture brief), using `localeCompare` with `{ numeric: true, sensitivity: "base" }`.

**Wishlist cards in the binder** are pockets like any other, in sort order, rendered as the faded template (`Member / Era` outline, small ISO tag). They are buttons and open the detail view, where flip is disabled. Last page is padded with empty sleeves (`aria-hidden`, not focusable) so the grid never collapses.

**Cover.** View 0. In spread mode the cover is shown alone as a closed binder; the first flip opens to the spread of pages 1 and 2. Applying a filter jumps to view 1; the cover's count line always shows the unfiltered totals.

**Re-pagination.** Triggered by filter changes and by `SPREAD`'s `change` event only. No `resize` listener anywhere. (`mq.addEventListener` with `mq.addListener` fallback for Safari before 14.) Orientation changes fire the same media query.

**Keeping the place.** Before re-paginating, store an anchor: the id of the focused pocket if focus is in the binder, else the first card on the current view. After, `view = viewOf(indexOf(anchor))`. If the anchor was filtered out, go to view 1. If focus was on a pocket, re-focus the same id with `{ preventScroll: true }`.

**DOM.** Only the current view and its neighbours exist. A `Map(viewIndex → element)` caches built views; anything beyond ±2 is removed. Building uses a `DocumentFragment` and one `append`. Neighbour views get `inert` and `aria-hidden="true"`, so they are never tabbable. Page feet show `page x of y`; an `aria-live="polite"` region announces it after each flip.

---

## 6. Page flipping and swipe

### Structure

```html
<div class="binder" style="touch-action: pan-y">      <!-- gesture surface, perspective here -->
  <section class="view is-under">  next view (static)  </section>
  <div class="leaf">                                     <!-- the turning sheet -->
    <section class="leaf-face front"> current right page (or whole page on phone) </section>
    <section class="leaf-face back">  next left page (spread) or page reverse (phone) </section>
  </div>
  <section class="view is-current"> current view, minus the turning page </section>
</div>
```

The leaf rotates around the spine (`transform-origin: left center` going forward, mirrored going back), driven by one custom property: `transform: rotateY(calc(var(--turn) * -180deg))` with `--turn` in 0..1. Only `transform` and `opacity` animate (a shade layer on the page underneath fades with `--turn`). If the design brief prefers a slide instead of a turn, the same `--turn` drives a `translateX`; the gesture code does not change.

`will-change: transform` is added to `.leaf` at gesture start and removed on `transitionend` (with a timeout fallback of duration + 50 ms, since `transitionend` doesn't fire if the transition is interrupted or skipped).

### Gesture

```js
var LOCK_PX = 10, COMMIT_FRACTION = 0.33, COMMIT_VELOCITY = 0.45, CLICK_SLOP = 6; // DESIGN can tune
```

1. `pointerdown` (primary button only, not inside a select or button that opens something): record `x0, y0, t0`, read the binder rect once.
2. `pointermove` until `max(|dx|,|dy|) > LOCK_PX`: if `|dx| > |dy| * 1.2` lock horizontal and `setPointerCapture`; otherwise lock vertical and ignore the rest of this pointer. `touch-action: pan-y` lets the browser own vertical scroll natively; when it takes over it sends `pointercancel`, which resets everything without a flip.
3. Horizontal: store `dx`, keep the last ~100 ms of samples for velocity. A rAF callback writes `--turn = clamp(-dx / width)`. No DOM writes in the event handler.
4. `pointerup`: commit if `|dx| > width * COMMIT_FRACTION` or `|v| > COMMIT_VELOCITY` px/ms in the drag direction, and a page exists that way. Otherwise animate back. Commit sets a class with a CSS transition to `--turn: 1` via transform (`DESIGN:flip-duration`, `DESIGN:flip-ease`); duration scales with the remaining distance.
5. At the ends (cover going back, last page forward), the leaf follows with resistance (`dx * 0.25`) and always snaps back.

**Click suppression.** If the pointer moved more than `CLICK_SLOP`, set `suppressClick = true`; a capture-phase `click` listener on `.binder` calls `preventDefault` and `stopPropagation` once, then clears the flag on the next tick. Swiping across a pocket never opens it.

Mouse drag works the same way on desktop. Swiping is disabled while the dialog is open.

**Buttons and keys.** `prev` / `next` buttons (44 px min) call the same `goTo(view)`. `ArrowLeft/ArrowRight`, `PageUp/PageDown`, `Home/End` on `document`, ignored when focus is in a `select`, `input` or the radio chip group (arrows belong to them there) or when the dialog is open. Rapid presses queue at most one pending flip; a flip requested mid-animation completes the current one instantly first.

**iOS edge swipe.** Safari's back gesture starts within ~20 px of the left edge and cannot be blocked. The binder has side padding (`DESIGN:page-margin`), and since hash writes use `replace`, an accidental back leaves the site rather than corrupting state. Accepted risk.

---

## 7. Card detail dialog

```html
<dialog class="card-dialog" aria-labelledby="card-title">
  <h2 id="card-title" class="visually-hidden">…alt text…</h2>
  <div class="card-stage">                       touch-action: none; perspective
    <div class="tilt">                           rotateX(--rx) rotateY(--ry); preserve-3d
      <div class="flip">                         rotateY(--flip); preserve-3d; transition
        <div class="face front"> img | placeholder, .sleeve > .holo .sparkle .glare </div>
        <div class="face back">  img | placeholder back, .sleeve > … </div>
      </div>
    </div>
  </div>
  <dl class="card-meta">…</dl>
  <button class="btn-flip">flip</button> <button class="btn-gyro" hidden>tilt with phone</button>
  <button class="btn-close">close</button>
</dialog>
```

- **Open:** remember `opener = document.activeElement`, fill the dialog, `showModal()`. `showModal` makes the rest of the page inert and gives Esc. The opening motion is a FLIP from the pocket: one `getBoundingClientRect` on the pocket and one on the stage, set an inverse `transform` on `.card-stage`, then transition to none next frame (`DESIGN:open-duration`).
- **Focus trap:** `showModal` keeps focus inside the page, but Tab from the last control moves into the browser chrome (Chrome, Safari) instead of wrapping. The brief asks for a real trap, so a `keydown` handler on the dialog wraps Tab and Shift+Tab between the first and last focusable elements. Initial focus: `autofocus` on the flip button (or close when there's no back).
- **Esc:** handle `cancel` to run the close animation, then `close()`. Chrome's close-watcher rule ignores `preventDefault` on a second Esc without user activation, so all cleanup lives in the `close` event, which always fires.
- **Close cleanup:** stop the rAF loop, remove gyro listeners, reset `--flip`, remove `will-change`, unlock scroll, restore focus: `opener` if it is still connected, else the pocket with the same card id after a re-render, with `preventScroll: true`.
- **Scroll lock on iOS:** `overflow: hidden` on `body` is not enough in older iOS. Lock by setting `body { position: fixed; top: -scrollY; width: 100% }` and restore `scrollTo(0, y)` on close. The dialog itself gets `overscroll-behavior: contain`.
- **Backdrop tap closes:** `click` on the dialog element whose target is the dialog itself (the backdrop area). Taps on the stage don't close.
- **Fallback:** if `HTMLDialogElement.prototype.showModal` is missing (Safari before 15.4), set the `open` attribute, `role="dialog"`, `aria-modal="true"`, and add `aria-hidden` to `main`. The manual trap and Esc handler already exist, so the fallback is small.
- **Tap on the card flips it** (if a back exists); a drag tilts it. Tap = moved under `CLICK_SLOP` and under 300 ms.

---

## 8. Tilt, holo and glare

### Input to variables

Five custom properties on `.tilt` only (never `:root`, which would restyle the whole page each frame):

| Var | Meaning | Range |
|---|---|---|
| `--rx`, `--ry` | rotation | ±`DESIGN:tilt-max` deg |
| `--mx`, `--my` | light position on the card | 0..100 (unitless %) |
| `--intensity` | distance from flat | 0..1 |

```js
var target = {rx:0, ry:0}, cur = {rx:0, ry:0}, vel = {rx:0, ry:0}, raf = 0;
function onMove(e) { target = mapPointer(e); if (!raf) raf = requestAnimationFrame(step); } // no DOM writes
function step() {
  raf = 0;
  ["rx","ry"].forEach(function (k) {                 // damped spring: lerp feel while
    vel[k] += (target[k] - cur[k]) * STIFF;          // following, overshoot-free return
    vel[k] *= DAMP; cur[k] += vel[k];
  });
  var s = tiltEl.style;
  s.setProperty("--rx", cur.rx.toFixed(2) + "deg");
  s.setProperty("--ry", cur.ry.toFixed(2) + "deg");
  s.setProperty("--mx", (50 + cur.ry / MAX * 50).toFixed(1));
  s.setProperty("--my", (50 - cur.rx / MAX * 50).toFixed(1));
  s.setProperty("--intensity", Math.min(1, Math.hypot(cur.rx, cur.ry) / MAX).toFixed(3));
  if (!settled()) raf = requestAnimationFrame(step);  // loop stops itself when idle
}
```

`STIFF`/`DAMP` are tuned against the design brief's feel. The loop runs only while there is motion, so a static card costs nothing, and tests can set the variables directly without the loop overwriting them.

**Mapping.** The stage rect is read on open, on pointerdown and on the `SPREAD` change, never inside the loop.

- Mouse: absolute position over the card. `pointerleave` sets the target to 0 and the spring returns.
- Touch and pen: relative drag from the pointerdown point, `ry = clamp(dx / (w/2)) * MAX`, so the finger doesn't have to sit on the card edge. `pointerup`/`pointercancel` sets the target to 0. `.card-stage` has `touch-action: none` so the page never scrolls under the drag. `setPointerCapture` keeps the drag alive past the card's edge.

### Layers (all inside each `.face`, so they ride the flip)

The design brief decides colours and opacities; the technique is fixed:

1. `.sleeve`: a faint, static frosted-PVC sheen (linear gradient, low opacity). Present when flat.
2. `.holo`: an oversized (250%) child with a static `repeating-linear-gradient` of soft spectral bands at an angle. It is **moved with `transform: translate3d()`** computed from `--mx/--my`, not with `background-position`. Transforms composite on the GPU; animating `background-position` repaints the layer every frame, which is the main jank source on mid-range Android. `mix-blend-mode: color-dodge` for vivid, but `opacity: calc(var(--holo-base) + var(--intensity) * var(--holo-gain))`, so it is quiet flat and bright at an angle (the sleeve behaviour the brief wants). `soft-light` is the fallback mode if color-dodge blows out dark photos; the design brief picks.
3. `.sparkle`: two stacked `radial-gradient` dot grids at co-prime tile sizes (e.g. 7 px and 11 px) so the pattern never visibly repeats, moved by a smaller translate than `.holo` (parallax), `mix-blend-mode: screen`, opacity tied to `--intensity`. No image files. No SVG `feTurbulence`: it rasterises slowly in WebKit and re-rasterises when the layer scales, which is exactly what a tilting card does.
4. `.glare`: an oversized radial-gradient (white centre, transparent edge) translated to the light point, `mix-blend-mode: overlay` (or `soft-light`), opacity `0.1 + 0.5 * intensity` as a placeholder.
5. `fav` cards add a star-holo outer sleeve: `.holo` masked by `mask-image` (and `-webkit-mask-image`) of a tiny inline star SVG data URI, tiled. A data URI is not a network request.

On the back face the light position is mirrored: `--mx-back: calc(100 - var(--mx))`.

### `@property`

```css
@property --rx { syntax: "<angle>"; inherits: true; initial-value: 0deg; }
@property --intensity { syntax: "<number>"; inherits: true; initial-value: 0; }
/* same for --ry, --mx, --my, --flip */
```

Registered properties are typed, so CSS can transition them. JS drives the open card; registration lets the **grid hover** and the reduced-motion static state use plain CSS transitions with no rAF. Without support (older browsers) values snap instead of easing: acceptable. Every `var()` has a fallback value.

### Safari 3D rules

These keep `preserve-3d` intact in WebKit and Blink:

- `.tilt` and `.flip` carry only `transform`, `transform-style: preserve-3d` and `will-change`. **Never** `overflow`, `opacity < 1`, `filter`, `mix-blend-mode`, `isolation`, `clip-path` or `mask` on them: each is a grouping property that flattens 3D, and Safari obeys it strictly.
- Rounded corners and clipping live on `.face` (`overflow: hidden; border-radius; isolation: isolate`), which is a leaf of the 3D tree, so flattening there is harmless and keeps blend modes from bleeding onto the dialog.
- `backface-visibility: hidden` and `-webkit-backface-visibility: hidden` on each `.face`. Safari can show a face's composited children (blend layers, `will-change` layers) through a hidden backface, so the same two declarations also go on `.face > *`. Belt and braces: after a flip ends, the hidden face gets `visibility: hidden`; just before the next flip starts, both are visible again.
- Back face: `transform: rotateY(180deg)`. Both faces get `translateZ(0.1px)` on their own side to avoid z-fighting flicker in Safari.
- `perspective` sits on `.card-stage`, not on `.tilt`, so it doesn't rotate with the card.

### Flip to back

`.flip` has `transform: rotateY(var(--flip))` and a transition (`DESIGN:back-flip-duration`). Clicking flip toggles `--flip` between `0deg` and `180deg` and the button label between `flip` and `flip back`. Tilt keeps working during and after the flip because it is the outer wrapper. With no back photo, the back face shows the designed placeholder back with `back not photographed yet`. Wishlist template cards hide the flip button.

### Grid hover

Enabled only when `matchMedia("(hover: hover) and (pointer: fine)")` matches and reduced motion is off; both are re-checked on their `change` events. One delegated `pointermove` on the binder; only the hovered pocket gets the vars (max `DESIGN:grid-tilt-max`, small) and `will-change: transform`, both removed on `pointerleave`, where a CSS transition on the registered properties settles it. On touch devices the grid has no tilt code attached at all.

### `will-change` discipline

Only on: the turning leaf during a gesture, the hovered pocket, and `.tilt`/`.holo`/`.sparkle`/`.glare` while the dialog is open. Removed on close. Never set on all pockets: dozens of promoted layers exhaust GPU memory on iOS and crash the tab.

---

## 9. Gyroscope

```js
var gyroCapable = "DeviceOrientationEvent" in window && window.isSecureContext
                  && matchMedia("(pointer: coarse)").matches && !reduced();
```

- The `tilt with phone` button is `hidden` unless `gyroCapable`. Never prompted on load.
- Click: if `typeof DeviceOrientationEvent.requestPermission === "function"` (iOS 13+), call it inside the click handler (it must be in the user gesture). `"granted"` starts listening; anything else shows `drag to tilt instead` and hides the button. Android has no permission API; listen directly.
- If no event with non-null `beta`/`gamma` arrives within 1 s (laptops with no sensor, Firefox Android quirks), treat as unsupported: show `drag to tilt instead`.
- **Calibration:** the first valid event after enabling sets `beta0`, `gamma0`. Tilt is relative to how she was holding the phone when she tapped.
- **Screen orientation:** read `screen.orientation ? screen.orientation.angle : window.orientation` (old iOS). Rotate the `(dGamma, dBeta)` vector by that angle so "tilt right" stays right in landscape.
- **Mapping:** `ry = clamp(dGamma / 25) * MAX`, `rx = clamp(-dBeta / 25) * MAX`, clamp to ±1 before scaling. Writes only `target`; the same spring loop smooths sensor noise.
- A touch drag overrides the gyro while the finger is down.
- Permission is remembered for the page session, so the next opened card resumes the gyro without a second tap (button shows as active).
- On dialog close: `removeEventListener("deviceorientation", …)`.
- Requires HTTPS. Over `file://` Android Chrome counts as a secure context; over `npx serve` on a LAN IP it does not and the button stays hidden. Real-device testing happens on the Netlify Drop URL.

---

## 10. Reduced motion

`var RM = matchMedia("(prefers-reduced-motion: reduce)")`, read live via its `change` event.

| Feature | Reduced motion |
|---|---|
| Page flip | Instant view swap, no leaf animation. Swipe still works (commit on threshold), but the leaf does not follow the finger |
| Card open/close | No FLIP zoom; dialog appears in place |
| Tilt (pointer, touch, gyro) | Off. No rAF loop starts, no tilt listeners, gyro button hidden |
| Holo, sparkle, glare | Static: fixed `--mx: 35; --my: 30; --intensity: 0.35` set in CSS. A still shine, as the brief allows |
| Flip to back | Instant face swap (`--flip` set with no transition) |
| Image fade-in | Off |
| Grid hover | Off |

CSS: `@media (prefers-reduced-motion: reduce)` zeroes the relevant `transition`/`animation` durations. JS: every motion entry point checks `RM.matches` first. If the setting changes while a card is open, the loop stops and the static values apply.

---

## 11. Size budget

App JS under 30 KB unminified, excluding `cards.js`. Rough allocation: normalise and alt text 3 KB, routing and filters 5 KB, pagination and rendering 6 KB, gesture and flip 4.5 KB, dialog 3 KB, tilt and gyro 5 KB, copy and misc 1.5 KB. About 28 KB with comments kept short. A test fails the build above 30,720 bytes. Album stretch code, if built, counts toward the same budget.

---

## 12. Risks and tests

Tests live in `tools/test/` with their own `package.json` (Playwright as a devDependency). They run against both `file://` and `npx serve`, in **Chromium and WebKit** (WebKit is the closest stand-in for iOS Safari 3D bugs), at 390×844, 360×780 and 1440×900. Phone viewports use `isMobile: true, hasTouch: true`.

**Global listeners in every test:** `console` messages of type `error` or `warning` fail the test; `pageerror` fails; `requestfailed` fails; any `request` whose URL is not `file:`, `data:` or the local server origin fails.

| Risk | Test |
|---|---|
| Console errors over `file://` (missing script, image 404) | Global listener, both protocols, all three sizes, every route |
| Third-party requests (fonts, anything) | Request listener allowlist |
| Safari flattens 3D or bleeds the backface | WebKit screenshots of the open card at `--rx: 12deg; --ry: -15deg` and of the back mid-flip (`--flip: 90deg` and `180deg`); visual check that only one face shows |
| Holo looks like a pasted rainbow | Screenshots flat (`--intensity: 0`) vs angled (`1`) side by side for the design reviewer |
| Layout thrash or jank in tilt | Chromium trace while dispatching 120 pointer moves over the open card: assert no forced layout in the move handler and no long task over 50 ms; assert the loop stops (no rAF callbacks 1 s after release) |
| Accidental flips while scrolling | CDP `Input.dispatchTouchEvent` vertical drag of 200 px with 15 px horizontal wobble: assert the view index is unchanged |
| Swipe thresholds | Mouse drag of 20% width slow (no flip), 40% (flip), 15% fast (flip via velocity) |
| Swipe opens a card | Drag starting on a pocket: assert the dialog is not open |
| Re-pagination loses place | At 1440 go to the spread holding card N, resize to 390, assert the visible page contains card N; and back again |
| Keyboard-only path | Tab to `open binder`, Enter, ArrowRight twice, Tab to a pocket, Enter: dialog open, focus inside; Tab 15 times: focus never leaves the dialog; Esc: dialog closed, focus on the same pocket |
| Reduced motion | `emulateMedia({ reducedMotion: "reduce" })`: after flipping a page and opening a card, `document.getAnimations().length === 0`; pointer moves leave `--rx` unset; gyro button hidden |
| Hover tilt on touch | Mobile context: hover a pocket, assert no inline `--rx` |
| Gyro mapping | Dispatch synthetic `DeviceOrientationEvent`s after stubbing `isSecureContext`: assert baseline subtraction and clamping; orientation angle 90 swaps axes. Real iOS permission flow is a manual check on the HTTPS deploy |
| Hash scheme | Load `#wishlist`, `#binder?group=…&status=trade`, a hash with an unknown group: correct view, unknown values dropped, no errors |
| Copy link | Chromium with clipboard permission: clipboard text ends in `#wishlist`; with `navigator.clipboard` deleted: legacy path shows the confirmation; over `file://` the note is visible |
| Bad data | Served route swaps in fixture `cards.js` files: empty array (empty state), unknown status and duplicate id (one grouped `console.warn`, which this test allows), syntax error (friendly message; this test allows the one SyntaxError) |
| Empty `cards/` | Fixture with no `photo` flags: placeholders render, zero image requests |
| Images jump on load | Screenshot before and after images load; pocket rects identical |
| JS size | `fs.statSync("app.js").size < 30720` |
| iOS scroll lock and edge swipe | Manual on a real iPhone via the Netlify URL, listed in README's checklist for Lee |

Screenshots for review are produced by `tools/test/shoot.js` into `screenshots/<size>-<state>.png`: cover, binder page, open card mid-tilt (vars set directly, which works because the loop is idle), back flip, filters in use, wishlist, empty state, reduced motion.

Manual checks that automation can't cover: gyro on a real iPhone and Android over HTTPS, swipe feel on a mid-range Android, memory with a full spread of real photos on an older iPhone.
