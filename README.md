# the binder

A small website that shows a photocard collection as a binder you flip through. Open `index.html` to see it: double-click it, no internet or installing needed.

Everything about the cards lives in one file, `cards.js`. You never need to touch the other files.

## Add a card the easy way

Open `add.html` (on the live site: the site's address with `/add.html` on the end). Fill in member, group and era, add a photo if you have one, and press "make the card". It crops and shrinks the photo, names it after the card's number, and gives you:

1. the photo files to save (keep their names),
2. a reminder to put them in the `cards` folder,
3. one line to paste at the end of the list in `cards.js`.

On GitHub you can do steps 2 and 3 in the browser, also on a phone: open the `cards` folder, then Add file → Upload files; open `cards.js`, tap the pencil, paste the line before the `];`, then Commit changes. The live site updates a minute or two later.

`add.html` saves nothing and uploads nothing. Friends opening the binder never see it: it isn't linked from the site.

## Add a card by hand (three steps)

1. Open `cards.js` in any text editor (TextEdit on a Mac: Format → Make Plain Text; Notepad on Windows).
2. Scroll to the list at the bottom, copy this line and paste it at the end of the list:
   ```
   { id: "022", member: "", group: "", era: "", status: "owned" },
   ```
   Give it the next number as its id, fill in the words between the quotes, and set `status` to `"owned"`, `"wishlist"` (still hunting) or `"trade"` (up for swaps).
3. Save, then refresh the page.

**Photos are optional.** Take a photo of the front, name it `card-022.jpg` (the card's id) and put it in the `cards` folder. Then add `photo: true` to the card's line. For the back: `card-022-back.jpg` and `back: true`. Without a photo the site draws a pastel placeholder card.

The top of `cards.js` lists the extras you can add: card type (POB, lucky draw...), version, shop, copies, condition, a short note, and `fav: true` for keep-forever cards, which get a star sleeve.

If the page shows "couldn't read cards.js", the last card you added probably has a missing comma or quote mark. Compare it with the line above it.

## The groups page

`#groups` (the "groups" link at the top) shows each group's full lineup, its label and debut year, which members you have cards of, and how far each era's set is ("7 of 9").

The lineups come from [Wikidata](https://www.wikidata.org), a free public database. This is the one thing on the site that talks to another website:

- It only asks when someone opens the groups page, and only for groups it hasn't saved yet. The answer is saved in that browser and reused, so each group is looked up once per device.
- Wikidata sees the visitor's internet address and the group names. It doesn't see this site's address, cookies or anything else.
- If Wikidata can't be reached, the page uses your cards instead and tries again next time.

Wikidata is written by volunteers and is sometimes wrong. If it picks the wrong group or lists someone who isn't in it, fix it in `cards.js` under "GROUPS PAGE". Then press "check again" at the bottom of the groups page.

## Change the name and colour

At the top of `cards.js`:

```
window.SITE = {
  name: "my",
  accent: "#9D8DF1"
};
```

- `name` is shown on the cover as "name's binder". Use a first name or a nickname, never a full name.
- `accent` is the colour of the cover and of the page behind it. Pick any colour code, for example `"#E86A92"` (pink), `"#4F9BE8"` (blue) or `"#3BB58A"` (green).

Each era has its own look: colours, a pattern on its placeholder cards, and the colour the whole site turns while you're on its pages, with the era name drifting huge in the background. The look is picked automatically. To choose one, add the era to `window.ERAS` in `cards.js` with one of `dreamy`, `chrome`, `citrus`, `bluehour`, `cherry`, `mint`, `night` or `film`.

## Put it online for free

**The easiest way: Netlify Drop.**
1. Go to app.netlify.com/drop.
2. Drag the whole binder folder onto the page.
3. You get a link. Make a free account if you want to keep the link and update it later (drag the folder again after adding cards).

**Or GitHub Pages**, if you already use GitHub: put the folder in a repository, then Settings → Pages → deploy from the main branch. The link looks like `yourname.github.io/binder`.

The site has no accounts, cookies, tracking or comments, and asks search engines not to list it.

## Sharing

Send the link to friends and family directly, for example in the group chat. Don't post it publicly: the site is meant for people who know you. The wishlist page has a "copy link" button that copies a link straight to the cards you are still hunting, which is handy before birthdays.

## Make photos load faster (optional)

Photos straight from a phone are large. If a grown-up has a Mac or Linux computer with a terminal, this makes small copies:

```
sh tools/optimise.sh
```

It needs `cwebp` (`brew install webp`) or ImageMagick. The originals are kept. The site works without it.

## Things to check on a real phone

Automated tests can't cover these, so try them once the site is online:

- On an iPhone, open a card and tap "tilt with phone". iOS asks for permission; after that, tilting the phone tilts the card. This only works on the online (https) version, not from a file.
- Swiping through pages on an older Android phone should feel smooth.

## For whoever maintains it

- Plain HTML, CSS and JavaScript. No build step, no dependencies. `app.js` is the app, `styles.css` the look, `cards.js` the data.
- Design, culture and tech decisions are in `docs/`. Deviations and why: `docs/decisions.md`.
- `tools/test/` holds dev-only Playwright scripts (`node shoot.js` writes `screenshots/` and fails on any console error or off-site request). The site never loads anything from `tools/`.
