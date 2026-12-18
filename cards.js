/* =====================================================================
   THE BINDER'S DATA
   This is the only file you need to edit. Save it, then refresh the page.
   =====================================================================

   ---------------------------------------------------------------------
   1. YOUR BINDER
   ---------------------------------------------------------------------
   name    shown on the cover as "name's binder". first name or a handle
           only. never a full name.
   accent  your bias colour. any colour works, for example "#E86A92"
           (pink) or "#4F9BE8" (blue). the cover, buttons and filter
           chips all follow it.
*/
window.SITE = {
  name: "my",
  accent: "#9D8DF1"
};

/* ---------------------------------------------------------------------
   2. ADDING A CARD (under a minute)
   ---------------------------------------------------------------------
   easiest: open add.html. it writes the line for you and gets the
   photos the right size and name. or do it by hand:

   copy this line, paste it at the END of the list further down,
   and change the words between the quotes:

   { id: "001", member: "", group: "", era: "", status: "owned" },

   id      a number in quotes, three digits, never used twice: "001", "002" ...
           copied a line? change its id first.
   member  who is on the card. write "OT" for a whole-group card
   group   the group's name, spelled the way you like it
   era     the album or comeback the card is from
   status  one of these three:
             "owned"     you have it
             "wishlist"  you are still hunting it (ISO)
             "trade"     you have it and would swap it (WTT)

   that is all you need. every line ends with a comma, even the last one.

   ---------------------------------------------------------------------
   3. PHOTOS (optional)
   ---------------------------------------------------------------------
   front: save your photo in the "cards" folder as card-001.jpg
          (use the card's id) and add   photo: true   to the line
   back:  save it as card-001-back.jpg and add   back: true

   no photo? the site draws a pastel placeholder card instead.

   ---------------------------------------------------------------------
   4. EXTRAS (all optional, add any you like inside the { })
   ---------------------------------------------------------------------
   type: "pob"           what kind of card. one of:
                         "album" (the default), "pob", "luckydraw",
                         "fansign", "broadcast", "concert", "season",
                         "fanclub", "other"
   version: "ver. B"     which album version it came with
   shop: "Shop name"     where a POB or lucky draw came from
   copies: 2             how many you have, if more than one
   condition: "good"     "mint", "good" or "flawed"
   fav: true             your keep-forever cards. they get a star sleeve
   note: "pulled on my birthday"     a short line, under 80 letters
   got: "2026-11"        when you got it, year and month

   a full example:
   { id: "012", member: "Member A", group: "Group X", era: "Starfall", status: "owned",
     type: "pob", shop: "Shop name", photo: true, back: true, fav: true, note: "my first POB" },

   ---------------------------------------------------------------------
   5. GROUPS PAGE (optional fixes)
   ---------------------------------------------------------------------
   the groups page looks up each group's lineup, label and debut year
   on Wikidata. if it picks the wrong group, or lists someone who
   isn't in it, fix it here. leave this empty if it all looks right.
*/
window.GROUPS = {
  // "Group name": { wikidata: "Q20645861" },   use exactly this Wikidata item
  // "Group name": { wikidata: false },         don't look this group up
  // "Group name": { hide: ["Someone"] },       leave a name out of the lineup
};

/* ---------------------------------------------------------------------
   6. ERA LOOKS (optional)
   ---------------------------------------------------------------------
   every era gets a look: its colours, pattern, and the colour the whole
   site turns when you're on its pages. it's picked automatically. to
   choose one yourself, put the era name and one of these:
   dreamy, chrome, citrus, bluehour, cherry, mint, night, film
*/
window.ERAS = {
  // "Starfall": "night",
};

/* ---------------------------------------------------------------------
   THE LIST
   the cards below are made-up samples so the site has something to
   show. delete them and add your own.
   --------------------------------------------------------------------- */

window.CARDS = [
  { id: "001", member: "Member A", group: "Group X", era: "Starfall", status: "owned", version: "ver. A", fav: true, note: "first pull ever" },
  { id: "002", member: "Member B", group: "Group X", era: "Starfall", status: "owned", version: "ver. B" },
  { id: "003", member: "Member C", group: "Group X", era: "Starfall", status: "trade", copies: 2, condition: "mint" },
  { id: "004", member: "Member D", group: "Group X", era: "Starfall", status: "wishlist" },
  { id: "005", member: "OT", group: "Group X", era: "Starfall", status: "owned", type: "pob", shop: "Shop one" },
  { id: "006", member: "Member A", group: "Group X", era: "Starfall", status: "wishlist", type: "luckydraw", shop: "Shop two" },
  { id: "007", member: "Member A", group: "Group X", era: "Paper Moon", status: "owned", type: "pob", shop: "Shop one", condition: "good" },
  { id: "008", member: "Member B", group: "Group X", era: "Paper Moon", status: "owned" },
  { id: "009", member: "Member C", group: "Group X", era: "Paper Moon", status: "owned", fav: true, note: "the one i waited months for" },
  { id: "010", member: "Member D", group: "Group X", era: "Paper Moon", status: "trade", condition: "flawed", note: "tiny dent, bottom corner" },
  { id: "011", member: "Member E", group: "Group X", era: "Paper Moon", status: "owned", type: "broadcast" },
  { id: "012", member: "Member A", group: "Group X", era: "Paper Moon", status: "wishlist", type: "fansign" },
  { id: "013", member: "Member F", group: "Group Y", era: "Blue Hour", status: "owned", version: "digipack" },
  { id: "014", member: "Member G", group: "Group Y", era: "Blue Hour", status: "owned" },
  { id: "015", member: "Member H", group: "Group Y", era: "Blue Hour", status: "wishlist", type: "pob", shop: "Shop three" },
  { id: "016", member: "Member F", group: "Group Y", era: "Blue Hour", status: "trade", copies: 3 },
  { id: "017", member: "OT", group: "Group Y", era: "Blue Hour", status: "owned", type: "season" },
  { id: "018", member: "Member G", group: "Group Y", era: "Night Swim", status: "owned", type: "concert" },
  { id: "019", member: "Member H", group: "Group Y", era: "Night Swim", status: "owned", fav: true },
  { id: "020", member: "Member F", group: "Group Y", era: "Night Swim", status: "wishlist" },
  { id: "021", member: "Member G", group: "Group Y", era: "Night Swim", status: "owned", type: "fanclub" },
];
