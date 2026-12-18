# Tech plan: the collector's photocard binder

Phase 2, code subagent. This file decides implementation. Look and motion numbers come from `docs/design-brief.md` and appear here as `DESIGN:name` placeholders. Wording comes from `docs/culture-brief.md`; new strings are marked `CULTURE?`.

## 1. Files

```
index.html          shell, noindex, scripts at end of body
styles.css          tokens at top as custom properties
cards.js            window.SITE + window.CARDS, commented for non-coders
app.js              one IIFE, 'use strict'
cards/              card-001.jpg, card-001-back.jpg, optional .webp copies
cards/files.js      window.CARD_FILES = {}; written by the optimiser, shipped empty
fonts/              self-hosted OFL woff2, only if the design brief picks a font
tools/optimise.sh   optional image optimiser
tools/test/         Playwright scripts + own package.json (dev only)
docs/  screenshots/  README.md
```

Script order: `cards.js`, `cards/files.js`, `app.js`, all classic. No `fetch`, modules, workers or service worker. `cards/files.js` always exists because a missing `<script src>` logs a console error. Fonts load over `file://` in Chrome and Firefox as long as they sit in a subfolder; relative URLs only.

## 2. `cards.js`, config and validation

Config sits at the top of `cards.js` so the collector edits one file:

```js
// 1. your binder
window.SITE = {
  name: "my",        // shown as "name's binder". first name or handle only
  accent: "#b9a2ff"   // your bias colour. any CSS colour works
};
// 2. add a card: copy this line, paste it at the end of the list, change the words
// { id: "001", member: "", group: "", era: "", status: "owned" },
// status: "owned" "wishlist" "trade". front photo: cards/card-001.jpg + photo: true
// back photo: cards/card-001-back.jpg + back: true. a comma after every line is fine.
window.CARDS = [
  { id: "001", member: "Member A", group: "Group X", era: "Starfall", status: "owned" },
];
```

Fields exactly as the culture brief lists them; sample data uses invented names only.

`normalise()` runs once at startup:

| Problem | Result |
|---|---|
| `CARDS` missing or not an array (a typo in `cards.js`) | Empty binder plus note: `couldn't read cards.js. check the last card you added for a missing comma or quote.` `CULTURE?` |
| `id` numeric | `String(id).padStart(3,"0")` |
| `id` missing or duplicate | Kept with an internal key; `photo`/`back` forced false |
| `member`/`group`/`era` empty | Shown as `?` |
| Unknown `status` | `"owned"` (a false "have" is less misleading than a false ISO gap) |
| Unknown `type` / bad `copies` / unknown `condition` | `"other"` / `1` / hidden |
| All strings | Trimmed; rendered with `textContent`, never `innerHTML` |

**Warnings are allowed, errors are not.** The validator collects problems and calls `console.warn` once, as one grouped message naming card ids and fixes. Nothing appears on the page for field problems. Tests assert zero errors and zero warnings on the shipped sample data, so a warning only ever reflects the collector's own typo. A tiny inline `window.onerror` in `<head>` records a `cards.js` parse failure; over `file://` Chrome reports only "Script error.", so the on-page note is generic. The SyntaxError itself still logs; README says so.

**Accent.** Assign `SITE.accent` to a probe element's `style.color`; if it stays empty the colour is invalid and the default is used. Set `--accent` on `:root` once. Compute luminance from the computed `rgb()` and set `--on-accent` to black or white for AA. Tints via `color-mix()` with a plain fallback declared first.

## 3. Images, flags and the optimiser

**Flags prevent 404s.** A front is requested only if `photo: true` or `CARD_FILES[id].front` exists; same for backs. No probing.

**Extension.** `cards.js` never names it. The optimiser writes a manifest of the WebP files that actually exist:

```js
window.CARD_FILES = { "001": { front: "webp", back: "webp" } };
```

`src` is `.webp` if listed, else `.jpg`. No `<picture>`: the browser takes the first supported `<source>` and never falls back if that file 404s, so a card added after the last optimiser run would break. The manifest cannot lie. A card listed in it also counts as `photo: true`, so running the optimiser fixes a forgotten flag. Every target browser decodes WebP.

```html
<img src="cards/card-007.jpg" alt="…from data…" width="550" height="850"
     loading="lazy" decoding="async" class="card-img">
```

The pocket also has `aspect-ratio: 55 / 85`, so placeholders and photos reserve identical space. Fade-in: `load` adds `.is-loaded`; if `img.complete && img.naturalWidth` at insert time, add it at once. `onerror` swaps in the placeholder; that only happens when a flag is wrong, and the browser's own network error will still log, which README explains. The open card reuses the cached URL.

**Placeholder card:** gradient plus `Member / Group / Era`, hue from a string hash of `group`, so a group's cards share a tint with no knowledge of real groups. Alt prefixed `placeholder card: `.

**Optimiser: `tools/optimise.sh`**, one command, POSIX shell, optional. Uses `cwebp`, else ImageMagick (`magick`/`convert`); if neither exists it prints the install line and exits 0. Writes `card-*.webp` at 800 px wide, quality 82, next to the originals (kept as fallback and master), skips up-to-date files, rewrites `cards/files.js`. Never touches `cards.js`. Windows users skip it; the site works without it.

## 4. Routing, filters, copy link

```
(empty) | #binder                                   binder, cover
#binder?group=G&member=M&era=E&status=trade         filtered binder at page 1
#wishlist                                           the link family gets
#wishlist?group=G                                   narrowed wishlist
```

`status` uses data values (`owned`, `wishlist`, `trade`). Parsed with `URLSearchParams` on the text after `?`; values absent from the data are dropped. Page and open card are not in the hash in v1. Writes use `location.replace(base + hash)`, not `pushState`: no history spam, no SecurityError risk on `file://`, and the iOS back swipe leaves the site cleanly. `hashchange` re-renders, guarded against our own writes.

**Filters** are built from the data only. Group, member and era are native `<select>`s (thumb-friendly OS pickers, long-list safe). Member options narrow to the chosen group, era to group and member; a selection that no longer exists resets to `all`. Status is a radio group styled as chips (`all · have · ISO · WTT`), so arrow keys work for free. `clear filters` writes `#binder`. Pipeline: filter sorted list, paginate, render, write hash. On `#wishlist` the status filter is hidden and fixed.

**Copy link** copies `base + "#wishlist"` plus any narrowing:

```js
function copy(t) {
  if (navigator.clipboard && isSecureContext)
    return navigator.clipboard.writeText(t).catch(function () { legacy(t); });
  return Promise.resolve().then(function () { legacy(t); });
}
// legacy: readonly off-screen textarea, select() + setSelectionRange (iOS),
// execCommand("copy"), throw if false so the caller shows the fallback string
```

The button label swaps to the culture brief's confirmation for `DESIGN:copied-duration`, mirrored in an `aria-live` region; failure shows `couldn't copy. long-press the address bar instead.` Over `file://` the link is a local path nobody else can open, so a note shows under the button: `this copies a link to the file on this computer. put the site online to share it.` `CULTURE?`

## 5. Pagination

Every page holds 4 pockets (2×2) at every size; the breakpoint only changes how many pages show.

```js
var SPREAD = matchMedia("(min-width: 768px) and (min-height: 560px)"); // mirrors DESIGN:bp-spread
// pages = chunks of 4 from the filtered, sorted list
// view 0 = cover; phone: view n = page n; spread: view n = pages 2n-1 and 2n
```

Min-height keeps a landscape phone single-page. Sort: group, era, member, id via `localeCompare(…, { numeric: true, sensitivity: "base" })`.

- **Wishlist cards in the binder** are pockets in sort order, drawn as the faded template with an ISO tag. They open the detail view with flip hidden. On `#wishlist` the same cards render in a simple unpaged grid with plain-word labels for family; the binder gets `hidden`.
- **Last page** is padded with empty sleeves (`aria-hidden`, not focusable).
- **Cover** is view 0; in spread mode it shows alone as a closed binder. Applying a filter jumps to view 1. The cover count uses unfiltered totals.
- **Re-pagination** runs on filter change and on `SPREAD`'s `change` event (`addListener` fallback for Safari before 14). No `resize` listener anywhere; orientation changes fire the same query.
- **Keeping the place:** before re-paginating, anchor on the focused pocket's id, else the first card of the current view. After, jump to the view containing it (view 1 if filtered out) and re-focus with `preventScroll: true`.
- **DOM:** only the current view and its neighbours exist, cached in a `Map`, anything beyond ±2 removed, built with a `DocumentFragment`. Neighbours get `inert` and `aria-hidden`. Page feet show `page x of y`; an `aria-live="polite"` region announces it after each flip.

## 6. Page flipping and swipe

```html
<div class="binder" style="touch-action: pan-y">  <!-- gesture surface; perspective -->
  <section class="view is-under">next view</section>
  <div class="leaf"> <section class="leaf-face front"/> <section class="leaf-face back"/> </div>
  <section class="view is-current">current view minus the turning page</section>
</div>
```

The leaf (phone: the whole page; spread: the right page, whose back is the next spread's left page) rotates on the spine with one variable: `transform: rotateY(calc(var(--turn) * -180deg))`, `--turn` 0..1. A shade layer on the page underneath fades with `--turn`. Only transform and opacity animate. If the design brief wants a slide instead, `--turn` drives `translateX` and the gesture code is unchanged. `will-change: transform` goes on `.leaf` at gesture start and comes off on `transitionend`, with a timeout of duration + 50 ms because `transitionend` doesn't fire on interrupted transitions.

```js
var LOCK_PX = 10, COMMIT_FRACTION = 0.33, COMMIT_VELOCITY = 0.45 /* px/ms */, CLICK_SLOP = 6;
```

1. `pointerdown` (primary only): record start point and time; read the binder rect once.
2. Until movement exceeds `LOCK_PX`, decide the axis: horizontal if `|dx| > |dy| * 1.2`, then `setPointerCapture`; otherwise ignore this pointer. `touch-action: pan-y` lets the browser own vertical scroll; when it does, it sends `pointercancel`, which resets with no flip.
3. Horizontal moves store `dx` and the last ~100 ms of samples. A rAF writes `--turn`; handlers never touch the DOM.
4. `pointerup`: commit if `|dx| > width * COMMIT_FRACTION` or velocity beyond `COMMIT_VELOCITY` in the drag direction, else spring back. Remaining duration scales with remaining distance (`DESIGN:flip-duration`, `DESIGN:flip-ease`).
5. At either end the leaf follows at `dx * 0.25` and always snaps back.

**Click suppression:** a move beyond `CLICK_SLOP` sets a flag; a capture-phase `click` listener on `.binder` swallows the next click and clears the flag next tick, so swiping across a pocket never opens it. Mouse drag works the same on desktop. Swipe is off while the dialog is open.

**Buttons and keys:** `prev`/`next` (44 px min) and `ArrowLeft/Right`, `PageUp/Down`, `Home/End` call one `goTo(view)`. Keys are ignored inside selects, inputs and the chip group, and while the dialog is open. A flip requested mid-animation finishes the current one instantly first.

**iOS edge swipe** (back navigation from the left ~20 px) can't be blocked. Side padding reduces it, and `location.replace` means an accidental back leaves cleanly. Accepted.

## 7. Card dialog

```html
<dialog class="card-dialog" aria-labelledby="card-title">
  <h2 id="card-title" class="visually-hidden">…alt text…</h2>
  <div class="card-stage">               <!-- perspective; touch-action: none -->
    <div class="tilt">                   <!-- rotateX(--rx) rotateY(--ry); preserve-3d -->
      <div class="flip">                 <!-- rotateY(--flip); preserve-3d; transition -->
        <div class="face front">img | placeholder, .sleeve > .holo .sparkle .glare</div>
        <div class="face back">img | placeholder back, .sleeve > …</div>
  </div></div></div>
  <dl class="card-meta">…</dl>
  <button class="btn-flip">flip</button> <button class="btn-gyro" hidden>tilt with phone</button>
  <button class="btn-close">close</button>
</dialog>
```

- **Open:** store `opener = document.activeElement`, fill, `showModal()` (inert background and Esc for free). Motion is a FLIP from the pocket: one rect read each for pocket and stage, inverse transform on `.card-stage`, transition to none next frame (`DESIGN:open-duration`).
- **Focus trap:** `showModal` lets Tab past the last control escape into browser chrome in Chrome and Safari. A `keydown` handler on the dialog wraps Tab and Shift+Tab between first and last focusables. `autofocus` on flip (close when there is no back).
- **Esc:** `cancel` runs the close animation, then `close()`. Chrome ignores `preventDefault` on a repeated Esc without user activation, so all cleanup lives in the `close` event, which always fires.
- **Cleanup:** stop the rAF loop, drop gyro listeners, reset `--flip`, remove `will-change`, unlock scroll, focus `opener` if still connected, else the pocket with the same id, `preventScroll: true`.
- **iOS scroll lock:** `overflow: hidden` on body isn't enough on older iOS. Use `body { position: fixed; top: -scrollY; width: 100% }`, restore `scrollTo` on close; `overscroll-behavior: contain` on the dialog.
- **Backdrop tap** (click whose target is the dialog itself) closes. A tap on the card (under `CLICK_SLOP`, under 300 ms) flips it if a back exists; a drag tilts it.
- **No `showModal`** (Safari before 15.4): set `open`, `aria-modal="true"`, `aria-hidden` on `main`. The manual trap and Esc already exist.

## 8. Tilt, holo, glare

Five custom properties, set on `.tilt` only. Setting them on `:root` would restyle the whole page every frame.

| Var | Meaning | Range |
|---|---|---|
| `--rx`, `--ry` | rotation | ±`DESIGN:tilt-max` deg |
| `--mx`, `--my` | light position | 0..100 |
| `--intensity` | distance from flat | 0..1 |

```js
function onMove(e) { target = map(e); if (!raf) raf = requestAnimationFrame(step); } // no DOM writes
function step() {
  raf = 0;
  for (var k in cur) { vel[k] = (vel[k] + (target[k] - cur[k]) * STIFF) * DAMP; cur[k] += vel[k]; }
  var s = tiltEl.style;
  s.setProperty("--rx", cur.rx.toFixed(2) + "deg");  s.setProperty("--ry", cur.ry.toFixed(2) + "deg");
  s.setProperty("--mx", (50 + cur.ry / MAX * 50).toFixed(1));
  s.setProperty("--my", (50 - cur.rx / MAX * 50).toFixed(1));
  s.setProperty("--intensity", Math.min(1, Math.hypot(cur.rx, cur.ry) / MAX).toFixed(3));
  if (!settled()) raf = requestAnimationFrame(step);       // idle card = no loop
}
```

A damped spring gives the lerp feel while following and the spring-back on release. The loop stops itself when settled, so tests can set the variables directly. The stage rect is read on open and on pointerdown, never in the loop.

- **Mouse:** absolute position over the card; `pointerleave` sets the target to 0.
- **Touch/pen:** relative drag from pointerdown, `ry = clamp(dx / (w/2)) * MAX`, so the finger needn't sit on the card edge. Release or `pointercancel` sets target 0. `touch-action: none` on `.card-stage` plus `setPointerCapture`.

**Layers**, inside each `.face` so they ride the flip (colours and opacities from the design brief):

1. `.sleeve`: faint static frosted-PVC sheen, visible when flat.
2. `.holo`: an oversized (250%) child with a static `repeating-linear-gradient` of soft spectral bands, **moved by `transform: translate3d()`** from `--mx/--my`, never by `background-position`. Transforms composite on the GPU; animating `background-position` repaints every frame, the main jank risk on mid-range Android. `mix-blend-mode: color-dodge` (or `soft-light` if dodge blows out dark photos; design picks), `opacity: calc(var(--holo-base) + var(--intensity) * var(--holo-gain))`: quiet flat, vivid at an angle.
3. `.sparkle`: two stacked `radial-gradient` dot grids at co-prime tile sizes (7 px, 11 px) so repetition doesn't show, translated less than `.holo` for parallax, `screen` blend, opacity from `--intensity`. No image files and no SVG `feTurbulence`, which rasterises slowly in WebKit and again whenever the layer scales.
4. `.glare`: oversized radial gradient translated to the light point, `overlay` blend, opacity rising with intensity.
5. `fav` cards: `.holo` masked with `mask-image` and `-webkit-mask-image` using a tiny inline star SVG data URI, tiled. Data URIs are not network requests.

Back-face layers use `calc(100 - var(--mx))` because the face is mirrored.

**`@property`** registers all six variables (`--rx`, `--ry` as `<angle>`; `--mx`, `--my`, `--intensity` as `<number>`; `--flip` as `<angle>`; `inherits: true`). Typed values let CSS transition them, used by grid hover and the flip. Without support values snap: acceptable. Every `var()` has a fallback.

**Safari 3D rules:**
- `.tilt` and `.flip` carry only `transform`, `transform-style: preserve-3d` and `will-change`. Never `overflow`, `opacity < 1`, `filter`, `mix-blend-mode`, `isolation`, `clip-path` or `mask`: each flattens 3D, and Safari is strict.
- Clipping and radius live on `.face` (`overflow: hidden; isolation: isolate`), a leaf of the 3D tree, which also contains the blend modes.
- `backface-visibility: hidden` plus `-webkit-backface-visibility: hidden` on each `.face` and on `.face > *`, because Safari can show composited children through a hidden backface. After a flip ends, the hidden face also gets `visibility: hidden`; both become visible just before the next flip.
- Back face `rotateY(180deg)`; `perspective` on `.card-stage` so it doesn't rotate with the card.

**Flip to back:** toggling `--flip` between `0deg` and `180deg` with a transition (`DESIGN:back-flip-duration`); label swaps `flip` / `flip back`. Tilt is the outer wrapper, so it keeps working through the flip. No back photo: the designed placeholder back with `back not photographed yet`.

**Grid hover** only when `(hover: hover) and (pointer: fine)` matches and reduced motion is off, both re-checked on `change`. One delegated `pointermove`; only the hovered pocket gets the vars (`DESIGN:grid-tilt-max`) and `will-change`, removed on leave, where a CSS transition on the registered properties settles it. Touch devices get no grid tilt code.

**`will-change`** only on the turning leaf during a gesture, the hovered pocket, and the dialog's tilt and holo layers while open. Never on all pockets: dozens of promoted layers exhaust GPU memory and can crash an iOS tab.

## 9. Gyroscope

```js
var gyroOK = "DeviceOrientationEvent" in window && isSecureContext
             && matchMedia("(pointer: coarse)").matches && !RM.matches;
```

- `tilt with phone` stays `hidden` unless `gyroOK`. Never prompted on load.
- On click: if `typeof DeviceOrientationEvent.requestPermission === "function"` (iOS), call it inside the handler. `"granted"` starts listening; anything else shows `drag to tilt instead` and hides the button. Android has no permission step.
- No non-null `beta`/`gamma` within 1 s (laptops, odd browsers): same fallback message.
- **Calibration:** the first valid event sets `beta0`, `gamma0`, so tilt is relative to how she held the phone when she tapped.
- **Orientation:** rotate the `(dGamma, dBeta)` vector by `screen.orientation ? screen.orientation.angle : window.orientation`.
- **Mapping:** `ry = clamp(dGamma / 25) * MAX`, `rx = clamp(-dBeta / 25) * MAX`, written to `target` only; the spring smooths sensor noise. A touch drag overrides it while the finger is down.
- Permission is remembered for the page session, so the next card resumes without a second tap. Listener removed on dialog close.
- Needs a secure context: HTTPS deploys and `file://` qualify, `npx serve` on a LAN IP does not (button hidden). Real-device testing uses the Netlify Drop URL.

## 10. Reduced motion

`var RM = matchMedia("(prefers-reduced-motion: reduce)")`, live via `change`. CSS zeroes the matching transitions; every JS motion entry point checks `RM.matches` first.

| Feature | Under reduced motion |
|---|---|
| Page flip | Instant swap; swipe still commits, leaf doesn't follow the finger |
| Card open/close | No zoom |
| Tilt (pointer, touch, gyro), grid hover | Off; no rAF loop, no listeners, gyro button hidden |
| Holo, sparkle, glare | Static shine: `--mx: 35; --my: 30; --intensity: 0.35` in CSS |
| Flip to back, image fade | Instant |

If the setting changes while a card is open, the loop stops and the static values apply.

## 11. Size budget

App JS under 30,720 bytes unminified, excluding `cards.js`. Rough split: data and alt text 3 KB, routing and filters 5, pagination 6, swipe and flip 4.5, dialog 3, tilt and gyro 5, copy and misc 1.5. A test enforces it; the album stretch counts toward it.

## 12. Risks and tests

Tests in `tools/test/` (Playwright devDependency), run over `file://` and `npx serve`, in Chromium and WebKit (closest stand-in for iOS 3D bugs), at 390×844, 360×780 and 1440×900; phone sizes use `isMobile` and `hasTouch`.

Every test attaches: `console` of type `error` or `warning` fails; `pageerror` fails; `requestfailed` fails; any request not `file:`, `data:` or the local origin fails.

| Risk | Test |
|---|---|
| Console errors, third-party requests | Global listeners on every route, size and protocol |
| Safari flattens 3D or bleeds the backface | WebKit shots of the open card at `--rx: 12deg; --ry: -15deg` and at `--flip: 90deg` / `180deg`: only one face visible |
| Holo reads as pasted rainbow | Shots at `--intensity: 0` and `1` side by side for the design reviewer |
| Tilt jank | Chromium trace over 120 pointer moves: no forced layout in handlers, no task over 50 ms, no rAF callbacks 1 s after release |
| Flip while scrolling | CDP `Input.dispatchTouchEvent` vertical 200 px drag with 15 px wobble: view unchanged |
| Swipe thresholds | Mouse drags: 20% slow no flip, 40% flips, 15% fast flips |
| Swipe opens a card | Drag starting on a pocket: dialog stays closed |
| Re-pagination loses place | At 1440 go to card N's spread, resize to 390: card N visible; and back |
| Keyboard path | Tab to `open binder`, Enter, ArrowRight ×2, Tab to a pocket, Enter: dialog open; Tab ×15 stays inside; Esc closes; focus on the same pocket |
| Reduced motion | `emulateMedia({ reducedMotion: "reduce" })`: after a flip and an open, `document.getAnimations().length === 0`; pointer moves leave `--rx` unset; gyro button hidden |
| Hover tilt on touch | Mobile context hover: no inline `--rx` |
| Gyro mapping | Synthetic `DeviceOrientationEvent`s: baseline subtracted, clamped, axes swap at angle 90. iOS permission flow is manual on HTTPS |
| Hash scheme | `#wishlist`, filtered `#binder?…`, unknown group: right view, unknown dropped |
| Copy link | Clipboard read ends in `#wishlist`; with `navigator.clipboard` deleted the legacy path confirms; `file://` note visible |
| Bad data | Served route swaps fixture `cards.js`: empty array (empty state); bad status plus duplicate id (exactly one warn, allowed here); syntax error (friendly note, the one SyntaxError allowed) |
| No photos | All flags off: placeholders, zero image requests |
| Layout jump | Pocket rects identical before and after image load |
| JS size | `statSync("app.js").size < 30720` |

`tools/test/shoot.js` writes `screenshots/<size>-<state>.png`: cover, binder page, open card mid-tilt (vars set directly; the loop is idle), back flip, filters in use, wishlist, empty state, reduced motion.

Manual only: gyro on a real iPhone and Android over HTTPS, iOS scroll lock and edge swipe, swipe feel on a mid-range Android, memory with a full spread of real photos on an older iPhone.
