# Culture brief: the collector's photocard binder

Written from the collector's side. This file decides wording and data fields. Where I give options I pick one; the design and tech briefs can push back on look and code, not on words.

The one test for every choice: would someone in the collector's group chat screenshot this and send it with "omg cute", or with "who made this lol"?

---

## 1. Vocabulary

Collectors talk in a compressed English with a few Korean loanwords. The site should sound like that, used lightly, never explained like a glossary.

| Term | Means | Use on the site? |
|---|---|---|
| pc / poca | photocard. "poca" is from Korean 포카 | Yes. "pc" in labels, "poca" once on the cover for warmth. Never "photo card" with a space, never "trading card" |
| bias | favourite member. "ult" is the top one, "bias wrecker" the one threatening it | Yes, but only from the collector's data (the `fav` mark). Never let the site pick or rank anyone |
| OT / OT5, OT7 | all members (number = member count). An OT card shows the whole group | Yes, as a member value: `member: "OT"`. Outsiders read OT as "overtime"; never expand it in the UI |
| era | a comeback and its concept, named after the album | Yes, everywhere. It is the main way collectors sort |
| album pc | random card inside an album | Label "album pc" |
| POB | pre-order benefit: shop-exclusive card for buying from a specific store. Korean 미공포 | Label "POB", always with the shop |
| lucky draw | extra random card from a shop event (럭드) | Label "lucky draw" |
| fansign / broadcast | cards from fansign events or music show events, usually rarer | Labels "fansign", "broadcast" |
| pulls | what you got when you opened albums | Yes, in the album stretch and as a verb |
| ISO / WTT / WTS | in search of / want to trade / want to sell | ISO and WTT yes. WTS never: this site has no selling |
| sleeving | putting a card in a fitted inner sleeve | Light use, e.g. "cards sleeved" as the count |
| toploader | rigid clear holder for the best cards | In deco and copy, not as a feature name |
| binder tour | video flipping through a binder | Yes, as the site's mood. The site is a binder tour you can hold |

**English vs Korean.** English for everything functional (buttons, filters, labels). Korean only as decoration where a collector would naturally write it: one small 포카 on a cover label sticker is fine. No Korean in buttons, no romanised Korean phrases ("saranghae", "daebak", "fighting!"). Those read as an outsider performing the culture.

**Terms to avoid or that outsiders misuse:**
- "rare", "valuable", "worth", "grail" as a price claim. (the collector can write "grail" in her own note; the UI never says it.)
- "holo card": photocards are almost never holo. The shine is the sleeve. Say "sleeve", not "holo card".
- "K-pop star", "Korean boy band", "idol photos", "stan" as a label, "fangirl" in any tone.
- "Kpop" with a capital P in the middle, "K-Pop", "KPOP". Write "k-pop" in lowercase UI copy if it appears at all, which it mostly should not.
- "collectible", "inventory", "items", "assets". It is a collection of cards.

---

## 2. Data fields for `cards.js`

Required fields are the five a collector always knows off the top of their head. Everything else is optional and has a sensible default, so a card can be added by copying one line and changing five values.

`member` and `group` are free text typed by the collector, shown exactly as she typed them (her capitalisation, her spelling, her stylised names). Never hardcode real group names, member lists, eras, colours or birthdays anywhere in the code. Filters are built from whatever values exist in the data.

### Required

| Field | Type | Allowed values | Example | Why |
|---|---|---|---|---|
| `id` | string | 3 digits, unique | `"007"` | Matches the photo filename `card-007.jpg`. Strings keep the leading zeros |
| `member` | string | free text, or `"OT"` for whole-group cards | `"Member A"` | First thing anyone looks for |
| `group` | string | free text | `"Group X"` | Second filter; also groups the binder |
| `era` | string | free text, usually the album name | `"Starfall"` | How collectors sort and talk |
| `status` | string enum | `"owned"`, `"wishlist"`, `"trade"` | `"owned"` | Drives filters and the wishlist page |

### Optional

| Field | Type | Allowed values / default | Example | Why |
|---|---|---|---|---|
| `type` | string enum | `"album"` (default), `"pob"`, `"luckydraw"`, `"fansign"`, `"broadcast"`, `"concert"`, `"season"`, `"fanclub"`, `"other"` | `"pob"` | Card type is the first thing a collector asks after member. Default to album because most cards are |
| `version` | string | free text | `"ver. B"`, `"digipack"`, `"jewel"` | Same era, different album version, different card set |
| `shop` | string | free text, only meaningful when `type` is `pob` or `luckydraw` | `"Shop name"` | POBs are identified by shop. "which shop?" is always the next question |
| `photo` | boolean | default `false` | `true` | `true` means `cards/card-007.jpg` exists. Without it, draw the placeholder. Explicit so the site never requests a missing file (no 404s in the console) |
| `back` | boolean | default `false` | `true` | `true` means `cards/card-007-back.jpg` exists. Backs often carry the version or a printed signature, so collectors want them |
| `copies` | number | whole number, default `1` | `2` | Duplicates are normal and are trade material. Show "×2" only when above 1 |
| `condition` | string enum | `"mint"`, `"good"`, `"flawed"` (no default, hidden if empty) | `"good"` | Matters for trades. Three levels is enough; collectors argue about finer grades, the site shouldn't |
| `fav` | boolean | default `false` | `true` | Collectors genuinely do mark "keep forever / not for trade" cards, often in a toploader. Render as a small star sticker on the pocket. It is the collector's mark, not a ranking |
| `note` | string | max ~80 characters | `"pulled on my birthday"` | The personal line is what makes a binder tour feel human |
| `got` | string | `"YYYY-MM"` | `"2026-11"` | Optional; lets the build sort within a group and lets a later version show "new in". Not required for v1 display |

Display labels for `type`: album pc, POB, lucky draw, fansign, broadcast, concert, season's greetings, fan club, other.
Display labels for `status`: have, ISO, WTT (short tags on cards and filter chips). The wishlist page uses plain words for family.
Display labels for `condition`: mint, good, has flaws.

Template line for the top of `cards.js` (tech plan may reformat):

```
{ id: "001", member: "", group: "", era: "", status: "owned" },
```

**Binder order.** Sort by group, then era, then member, then id. That is how real binders are arranged, and it keeps OT cards with their era.

---

## 3. Binder conventions

**Formats.**
- **A5, 6-ring, 4-pocket refills (2×2)** is the standard photocard binder. Pockets fit a 55×85 card snugly. This is what collectors film and what the site should be.
- **A4, 9-pocket (3×3)** pages are trading-card pages; photocards sit loose in them. Used for bulk and trade stock, not for the "nice" binder.
- **Recommendation:** A5 2×2 at every size. On tablet and desktop show an open spread of two A5 pages (8 pockets). Do not switch to 9-pocket on desktop: it changes the object and reads like a trade stock binder.

**Sleeves.** Every card sits in a clear inner sleeve (perfect-fit, slightly cloudy PVC with a faint sheen), and favourites get an outer deco sleeve: holo star pattern, glitter, heart-dot or ribbon-edge. The digital version: every pocket has a plain clear sleeve sheen; `fav` cards get a star-holo sleeve. Holo lives on the sleeve and is quiet until the card tilts.

**Cover deco.** Binders are personalised: a plain pastel or clear PVC cover with an insert card, polco-style stickers, a label-maker strip with the name, a small ribbon on the ring, sometimes a keyring charm on the spine. Deco is clustered in one corner or along one edge, not scattered evenly.

**Toploader deco.** Stickers around the edge of a toploader, a tiny bow, pearl or star beads glued along the top, never covering the face. If the site shows one toploader treatment, it belongs on the open card view of `fav` cards.

**Binder tours.** Filmed from above or at a slight angle, under one warm light, page turned slowly by hand, a pause of two or three seconds per page, the best card pulled out and tilted so the sleeve catches light, then slid back. Soft music, minimal captions (usually just the era name). Empty pockets are shown, often with a printed template or a note card for the missing pc: that is part of the charm.

**What the digital binder should borrow:**
1. One page at a time, with a felt pause; no infinite scroll.
2. Pull out and tilt is the hero moment (the open card view).
3. Wishlist cards appear in the binder as an empty pocket with a faded template ("Member / Era" in outline, small ISO tag), exactly like a real binder's gap. They are not hidden.
4. Page numbers in small type at the page foot, like refill pages.
5. Corner-clustered cover deco and a label-maker name strip.

---

## 4. Aesthetic in words

**Authentic feels like:**
- Stationery, not a nightclub. Soft paper, matte PVC, slightly frosted sleeves, light catching on plastic.
- Materials: matte pastel binder cover with a fine grain; inner page in off-white or very light grey card; sleeves that soften the photo a touch at the edges; one hard toploader edge where it matters.
- Deco: small, layered, slightly imperfect. Washi tape at an angle, a star sticker half on the edge, a ribbon bow, a strip of label-maker tape with letters stamped in. Things look placed by hand.
- Typography: a clean rounded or neutral sans for interface; small, tracked lowercase labels like a label maker or a sticker sheet; at most one cute display face for the cover name. Numbers in tabular figures. No script fonts for body text.
- Colour: one accent (her bias colour, swappable) used for chips, focus rings and the cover; everything else near-neutral so the photos carry the colour.
- Small symbols collectors actually use: ♡, ⋆, ✧, a ribbon. One per area, max.

**Screams outsider:**
- Neon Seoul skylines, Namsan tower, flags, hanbok patterns, cherry blossom stock imagery.
- Generic red hearts, emoji walls (✨💖🔥), sparkle GIF cursors.
- Black and neon "gamer" palettes, glitch effects, chrome 3D text.
- A rainbow gradient stretched over the photo and called holo.
- Idol photos or silhouettes in deco. No faces anywhere except the collector's own card photos.
- Try-hard copy: "Welcome to my K-pop world!!", "stan culture", forced Korean phrases, "slay", exclamation marks on every line.
- Prices, value badges, "rare!" ribbons, rankings, leaderboards, member popularity anything.

---

## 5. Copy tone and UI strings

**Tone.** Like the collector captioning her own binder tour: warm, dry, a bit self-aware about the hobby, never shouting. Short lines. Few exclamation marks (one per screen at most). No emoji in UI chrome; a single ♡ or ⋆ is allowed on the cover and in empty states.

**Case.** Lowercase for all UI text: buttons, labels, chips, headings, empty states. This is how the scene writes and it reads friendly. Exceptions: acronyms stay capitals (ISO, WTT, POB, OT, pc stays lowercase), and anything from the collector's data is shown exactly as she typed it. Aria labels can be sentence case; they are read aloud, not seen.

**Sample strings** (`{}` = from data):

| Where | String |
|---|---|
| cover title | `{name}'s binder` |
| cover subtitle | `poca, sleeved and sorted ♡` |
| cover button | `open binder` |
| cover count | `{n} cards sleeved · {m} on the ISO list` |
| page nav | `prev` / `next` / `page {x} of {y}` |
| filter heading | `filter` |
| filter labels | `group` · `member` · `era` · `status` |
| status chips | `all` · `have` · `ISO` · `WTT` |
| clear button | `clear filters` |
| nav link | `wishlist` |
| empty collection | `no cards sleeved yet. the first pull goes in pocket one.` |
| no filter results | `nothing in this combo. try another member or era.` (+ `clear filters`) |
| wishlist intro | `the cards i'm still hunting. if you see one, you know who to tell ♡` |
| empty wishlist | `the ISO list is empty. all caught up, for now.` |
| copy link button | `copy link` |
| copy confirmation | `link copied. send it to the group chat.` |
| copy fallback | `couldn't copy. long-press the address bar instead.` |
| missing back photo | `back not photographed yet` |
| card detail labels | `member` · `group` · `era` · `type` · `version` · `from` (shop) · `copies` · `condition` · `note` |
| flip button | `flip` (when back is showing: `flip back`) |
| gyro button | `tilt with phone` |
| gyro denied | `drag to tilt instead` |
| close | `close` |
| fav marker (aria) | `marked as favourite` |
| album: sealed label | `sealed album` |
| album: button | `open album` |
| album: reveal | `out slides {member} · {era}` |
| album: again | `open another` |

**Album stretch wording.** The pull is a random card she already owns, so keep it a fun replay, never a chance mechanic. Avoid: "try your luck", "spin", "roll", "draw", "free", "win", "odds", "coins", "points", "unlock", "buy", "pay", any price or counter of attempts.

---

## 6. Alt text pattern

Built from data, in collector order, skipping empty fields. No description of the person's appearance.

```
{member}, {group}, {era} {typeLabel}[, {version}][, {shop} POB]. {statusPhrase}.
```

- statusPhrase: owned → "in the collection", wishlist → "on the wishlist", trade → "up for trade".
- Placeholder cards (no photo): prefix with "placeholder card: ".
- Backs: prefix with "back of ". Missing back: "back not photographed yet".
- `member: "OT"` reads as "whole group".

Example: `Member A, Group X, Starfall album pc, ver. B. In the collection.`
Example: `Placeholder card: whole group, Group X, Starfall POB, Shop name. On the wishlist.`

---

## 7. Do and don't

**Do**
- Official releases only: album, POB, lucky draw, fansign, broadcast, concert, season's greetings, fan club. No fanmade or unofficial cards in the type list.
- Take every idol fact from the collector's data: names, groups, eras. The code knows nothing about real people.
- Show wishlist gaps as empty pockets in the binder.
- Let the photos carry the colour; keep chrome quiet.
- Treat duplicates and WTT as normal, friendly parts of the hobby.

**Don't**
- Never rank members, show "most collected" stats per member, or sort by anyone's popularity. Per-member counts in filters are fine only if every member gets one equally; simpler to leave them out.
- Nothing about idols' private lives, dating, scandals, health, ages or birthdays.
- No fandom-war jokes, no comparing groups, no "real fans" language.
- Never imply monetary value: no prices, no "rare", no "worth", no WTS, no value totals. Trade is swapping, not selling.
- No idol imagery downloaded from anywhere; no silhouettes or illustrated idols in deco.
- Don't explain the vocabulary on screen. If a word needs a tooltip, it is the wrong word for a chip.
- Don't show the collector's full name, school, city or age, even in example data or alt text.
- No gambling feel anywhere, including the album stretch.
- No sound by default. Binder tours have music; a website opened in a group chat must not.
