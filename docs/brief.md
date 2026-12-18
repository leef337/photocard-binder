# Build: the collector's K-pop photocard binder

(The original brief, verbatim. Every subagent reads this whole file.)

Read this whole file before doing anything. Don't ask me questions unless you are truly blocked; make sensible choices and log them in `docs/decisions.md`. Run `git init` first and commit after each phase so we can roll back.

## Fill in first (optional; leave blank and the team chooses)

* Name or handle shown on the site:
* Groups she collects:
* Favourite members (biases):
* Colours or vibe words (e.g. "pastel, sparkly, y2k" or "clean, black and silver"):
* Site language: English (default) / Norsk

(All left blank: the team chooses.)

## What we're building

A small personal website that shows the collector's photocard collection as a digital binder. It is just for fun and for sharing with friends by link. Mobile first: most people will open it on a phone from a link someone sent them in a group chat.

### v1 (must ship)

1. Binder view. A cover page with her name and some deco, then pages of card pockets you flip through. On phones: A5-style pages with 2×2 pockets, one page at a time, swipe to flip. On tablet/desktop: an open two-page spread (pocket count per page decided in the design brief). Pages are generated from the data, so adding a card just adds a pocket.
2. Holo tilt. Tapping a card opens it large. It tilts in 3D following finger or mouse (and the phone's gyroscope where allowed), with a holographic sleeve shimmer and a moving glare. In the grid, only a light hover version on desktop; nothing in the grid on touch.
3. Flip to back. If a back photo exists, a tap or button flips the card over in 3D. If not, show a nicely designed placeholder back.
4. Filters. By group, member and era, and by status: owned / wishlist (ISO) / for trade (WTT).
5. Wishlist page. The cards she's still hunting, reachable at `#wishlist`, with a "copy link" button so she can send it to family before birthdays.

### Stretch (only after v1 passes review)

Album opening. Tap a sealed album, it shakes and opens, and a random card from her owned collection slides out with a holo flash. "Open another" button. No currency, no points, nothing that imitates paying.

Do not build anything beyond v1 and this stretch.

## Hard constraints

* Stack: plain HTML, CSS and vanilla JavaScript. No framework, no build step, no npm packages needed to run the site. Use classic `<script>` tags (not ES modules) so `index.html` works when double-clicked from the file system, and on any static host.
* Data: the whole collection lives in one file, `cards.js` (sets `window.CARDS = [...]`). Heavily commented, with a copy-paste template at the top, so someone who has never coded can add a card in under a minute.
* Images: only the collector's own photos of her own cards, in `/cards` (fronts as `card-001.jpg`, backs as `card-001-back.jpg`). Never download idol photos or any images from the web. If `/cards` is empty, generate placeholder cards in CSS/SVG (gradient plus "Member / Group / Era" text). No real people.
* Privacy: no analytics, cookies, accounts, forms, comments or requests to third-party domains.
  * **Relaxed on purpose (2026-12-18, owner's decision):** the groups page (`#groups`) fetches lineups, labels and debut years from Wikidata (www.wikidata.org). It is the only exception. It runs only when `#groups` is opened, sends no referrer, stores the result on the device and reuses it, and falls back to the card data when Wikidata can't be reached. Every other rule in this line still holds. Self-host fonts (OFL-licensed woff2) or use a system font stack; no Google Fonts CDN. Add `<meta name="robots" content="noindex">`. Never show her full name, school, location or age.
* Licensing: write the holo effect from scratch. Don't copy code from GPL-licensed projects (e.g. pokemon-cards-css); looking for inspiration is fine.
* Performance: must feel smooth on a mid-range Android phone. Animate only `transform`, `opacity` and CSS custom properties; read pointer input through `requestAnimationFrame`; lazy-load images; reserve space with a 55:85 aspect ratio so nothing jumps. Keep app JS small (aim under 30 KB unminified, excluding data).
* Accessibility: every card has alt text built from its data; tap targets at least 44 px; fully keyboard usable (arrow keys flip pages, Enter opens a card, Esc closes, focus is trapped in the open card and returned afterwards); visible focus styles; WCAG AA contrast for text; `prefers-reduced-motion` turns off tilt, holo motion and page-flip animation (a static shine is fine).

## How to work: you are the lead, and you use subagents

Use subagents for the briefs and the reviews. They start with no context, so give each one this entire file plus whatever earlier outputs it needs. Keep a task list and tick it off as you go.

### Phase 1: Culture brief (subagent: K-pop collector and culture expert)

Role: someone who has collected photocards for years, films binder tours, trades actively and knows what the scene looks and sounds like in 2026. Output `docs/culture-brief.md` covering:

* Vocabulary the site should use naturally: pc/poca, bias, OT (all members), era, album pc vs POB (pre-order benefit) vs lucky draw vs fansign/broadcast cards, pulls, ISO/WTT/WTS, sleeving, toploader, binder tour. Where English terms feel right and where Korean ones do.
* What collectors care about: card type and version, which shop a POB came from, backs, duplicates, condition. Turn this into the field list for `cards.js` (required vs optional).
* Binder conventions: A5 4-pocket vs A4 9-pocket, sleeve types (clear, holo star, glitter), cover deco, toploader deco (stickers, ribbons, beads), how a binder tour is paced and shown.
* Aesthetic, described in words: what feels authentic to collectors vs what screams "an outsider made a K-pop site" (neon Seoul skyline stock imagery, generic hearts, misused terms, try-hard copy).
* Copy tone plus 15–20 sample UI strings: buttons, filter labels, empty states, the wishlist intro.
* Do and don't: official releases only; nothing about idols' private lives; no fandom-war jokes; never rank members; don't hardcode facts about real groups. Everything about idols comes from the collector's data.

### Phase 2: two subagents in parallel, both reading the culture brief

Design subagent (senior product and visual designer, strong on mobile and motion). Output `docs/design-brief.md`:

* Two or three visual directions in a few lines each; pick one and say why. If the fill-in section has vibe words, follow them.
* Tokens: colour (including one accent that's easy to change to her bias colour), type scale, spacing, radii, shadows. Materials: binder cover, PVC sleeve sheen, page surface, rings or spine.
* Layouts at 360, 390, 768 and 1280 px. Phone first; key controls reachable with a thumb.
* Motion spec with numbers: page flip (duration, easing, swipe threshold), maximum tilt angle, holo and glare behaviour, card open/close transition, flip to back.
* Holo realism: the shine belongs to the sleeve, not the photo. Subtle when the card is flat, vivid at an angle.
* States: empty collection, image loading, missing back photo, empty wishlist, no filter results.
* Reduced-motion and contrast rules.

Code subagent (senior front-end engineer who knows CSS effects and mobile Safari/Chrome quirks). Output `docs/tech-plan.md`:

* File structure; the `cards.js` schema (based on the culture brief); how pages are built from data at each breakpoint and re-paginated on resize.
* Tilt and holo technique: pointer position to CSS variables via `requestAnimationFrame`; layered gradients with blend modes; glare; a sparkle texture without image files.
* Gyroscope: on iOS, `DeviceOrientationEvent.requestPermission()` needs a user gesture and HTTPS. Offer it from a small button inside the open card, never on page load. Fall back to touch-drag tilt everywhere.
* Swipe page flips using pointer events and `touch-action`, with no scroll jank and no accidental flips while scrolling vertically.
* Images: lazy loading, fixed aspect ratio, decoding off the main thread where possible, and an optional one-command optimiser in `tools/` that resizes photos to about 800 px WebP. The site must work without it.
* Risks and how each one will be tested.

### Phase 3: Build

Build v1 from the two briefs. Where they disagree: the design brief decides look and motion, the tech plan decides implementation, and the culture brief decides wording and data fields. Record any deviations in `docs/decisions.md`. Commit.

### Phase 4: Review by three fresh subagents in parallel (none of them wrote the code)

First render screenshots with Playwright (install it as a dev-only tool; the site itself must not depend on it) at 390×844, 360×780 and 1440×900. Capture: cover, a binder page, an opened card mid-tilt (set the CSS variables to simulate an angle), the back flip, filters in use, the wishlist, the empty state and reduced-motion mode. Give the reviewers the screenshots, the briefs and the code.

* Design reviewer: checks the screenshots against the design brief. Lists issues ranked high / medium / low.
* Culture reviewer: reads every UI string and looks at the screenshots. Test: would a real collector screenshot this and send it to the group chat, or cringe? Lists fixes.
* Code reviewer: bugs, iOS Safari and Android Chrome issues, performance (layout thrashing, oversized images, long tasks), accessibility (keyboard, focus, alt text, reduced motion), and that `file://` and `npx serve` both work with zero console errors.

Fix every high and medium issue, re-shoot the screenshots, and run one more review round if anything high remains. Commit.

### Phase 5: Stretch

Only if v1 is clean: build the album opening, then run a lighter version of the same review. Commit.

## Definition of done

* Double-clicking `index.html` works, and so does `npx serve`.
* On a 390 px-wide screen, one-handed: swipe through pages, open a card, tilt it by dragging, flip to the back, filter, open the wishlist and copy its link.
* The holo looks like a real holographic sleeve catching light, not a rainbow gradient pasted on top.
* No console errors. No network requests to other domains.
* `README.md` in plain language: how to add a card (three steps), how to change the name and accent colour, how to put the site online for free (Netlify Drop drag-and-drop, or GitHub Pages), and a note to share the link with friends rather than promote it publicly.
* Final message: what you built, where the screenshots are, known limitations, and the three best ideas for next time.
