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

## Groups page (#groups) and the Wikidata exception
- **The no-third-party-requests rule is relaxed on purpose, for this page only.** The owner asked for lineups, labels and debut years from Wikidata. Noted in `docs/brief.md` under Privacy. Everything else still makes no outside requests.
- **Fetch once and store.** The page asks Wikidata only when `#groups` is opened, only for groups not saved on this device yet, one request at a time. Results go to localStorage (`binder-groups-v1`) and are reused with no expiry. "check again" clears them and asks again. Three requests per group: search, the group, its members and label (about 45 KB compressed).
- **What Wikidata sees:** each visitor's IP address and the group names being looked up. No referrer (`no-referrer` meta plus `referrerPolicy` on the fetch) and no cookies (`credentials: "omit"`), so it never learns the site's address.
- **Fallback.** If a request fails, the page uses the cards: members she has cards of, era counts against those members, labelled "lineup from your cards for now". A failure stops the remaining lookups for that visit, so a blocked network costs one request, not dozens. One retry after 4 s, because a Wikidata 429 has no CORS headers and the browser can't read Retry-After.
- **Matching.** A group is picked only if its label or alias equals what she typed and its description says group, band, duo, trio or unit. Korean results are preferred when several match (TWICE also matches a Japanese band). Members are the group's "has part" (P527) items that are people (P31 = Q5), so sub-units are left out. An end date (P582) marks a former member. Debut is the work-period start (P2031), else inception (P571). Label is the first record label (P264), preferred rank first.
- **Names.** Her spelling wins for members she has cards of. Matching checks Wikidata labels and aliases, then a single word of a name if only one member fits ("Mina" for "Mina Myoi"). For members she has no card of, a one-word alias that is part of a full name is shown ("Im Nayeon" shows as "Nayeon"). Card members that match no one are kept, marked "not in the Wikidata lineup".
- **Era counts ("7 of 9").** The current lineup, plus any former member she has a card of in that era. A member counts once she has at least one card of theirs (not wishlist) in that era. Missing members she has on the ISO list are marked "(ISO)". OT cards are counted separately ("plus 1 OT").
- **Wikidata is sometimes wrong.** Checked live on 2026-12-18: Stray Kids lists an unrelated person as a current member, and "Bang Chan" comes out as "Chan" by the alias rule. `window.GROUPS` in `cards.js` fixes either: `hide` a name, pin the `wikidata` item, or set `wikidata: false` to skip a group.
- **Testing.** This container's address is rate-limited by Wikidata (429s), so the live check replayed real responses captured for TWICE and Stray Kids (correct lineups, label, debut, former member, zero requests on the second visit). `tools/test/shoot.js` uses a made-up Wikidata reply for Group X and an unreachable one for the fallback shot. It never calls the real API.
- **Header** gets a third link, "groups". Link padding tightens under 400 px and again under 340 px so the three links stay on one line down to 320 px.

## Visual redesign: K-pop pass (2026-12-18)
- **Research takeaways.** K-pop albums are sold as objects: each comeback has a concept that re-skins everything (album, photocards, sites, socials), packaging uses foil, holo, stickers and printed codes, and collectors decorate (toploader deco, washi, stickers). Sources: AIGA Eye on Design, It's Nice That, Korea Times, Korea Herald, Rappler, Elle India, Neon Seoul.
- **Era concepts.** Eight looks (`CONCEPTS` in `app.js`): two light colours that carry dark text, one strong accent, one pattern. Picked by hashing group + era, or chosen in `window.ERAS`. Used by placeholder cards, page edge, era index tabs, ISO outlines, groups-page bars and the sealed album.
- **Cover** is an album object: holo foil with a slow sheen, sticker title, stickers, a barcode strip and a clear window pocket showing a favourite card.
- **Display type:** Bagel Fat One by JAMO, OFL, self-hosted in `fonts/` (16 KB latin subset). No font request leaves the site.
- **The site wears the era (shell pass).** First version restyled the book and left the shell beige; the owner called the site itself boring. The rule now: the page background takes the colour of the era on screen and changes as pages turn (registered `--sa/--sb/--sc` colour properties, eased 0.8 s), with the era name set huge in drifting rows behind everything, alternately filled and outlined, the way a comeback teaser fills a page with the title. The cover uses the accent colour and the word "binder", since the cover is hers, not an era's.
- **Two materials, kept apart.** Things in the binder are objects: soft light, real shadows. Everything that is interface is a sticker: ink outline, flat fill, hard shadow in the era colour. Ink header with a holo name sticker and pill links, ink buttons, sticker filter panel, poster-size page titles, intros and labels on white stickers.
- **Accessibility kept.** Text never sits on the moving type without a white or ink ground, except the page title (white outline). Ink on the darkest era colour is 7:1. The drift stops under reduced motion; the field is hidden in forced colours and print. Header fits on one line at 320 px with 44 px targets.
