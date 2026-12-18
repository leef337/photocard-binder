/* photocard binder. app.js
   plain script, no modules, works from file://. reads window.SITE and
   window.CARDS from cards.js. see docs/tech-plan.md for the why. */
(function () {
  "use strict";

  var DEFAULT_ACCENT = "#9D8DF1";
  var TYPES = { album: "album pc", pob: "POB", luckydraw: "lucky draw", fansign: "fansign", broadcast: "broadcast",
    concert: "concert", season: "season's greetings", fanclub: "fan club", other: "other" };
  var STATUS = { owned: "have", wishlist: "ISO", trade: "WTT" };
  var STATUS_ALT = { owned: "In the collection", wishlist: "On the wishlist", trade: "Up for trade" };
  var CONDITION = { mint: "mint", good: "good", flawed: "has flaws" };
  // era concepts: every comeback has its own look. a = light, b = deeper (both carry dark text), c = strong accent for bars and dots
  var CONCEPTS = {
    dreamy:   { a: "#FCDDEE", b: "#CFDAFF", c: "#8B79DB", pat: "stars" },
    chrome:   { a: "#E8EBF2", b: "#B4BCCC", c: "#5F687C", pat: "chrome" },
    citrus:   { a: "#FFF2B3", b: "#FFC59E", c: "#D96A2B", pat: "dots" },
    bluehour: { a: "#D7E5FF", b: "#A9BCF7", c: "#4A5FC4", pat: "sparkle" },
    cherry:   { a: "#FFDCE3", b: "#FFADC0", c: "#CF3F69", pat: "hearts" },
    mint:     { a: "#DDF7EA", b: "#A9E2D3", c: "#23907A", pat: "check" },
    night:    { a: "#DCD6FA", b: "#ADA6EC", c: "#4B40A6", pat: "grid" },
    film:     { a: "#F6EBD6", b: "#E2C4A0", c: "#93633A", pat: "film" }
  };
  var CONCEPT_KEYS = Object.keys(CONCEPTS);
  var ERAS = window.ERAS && typeof window.ERAS === "object" ? window.ERAS : {};
  function concept(group, era) {
    var k = ERAS[era];
    if (!CONCEPTS[k]) k = CONCEPT_KEYS[hash(group + "|" + era) % CONCEPT_KEYS.length];
    var o = CONCEPTS[k]; return { key: k, a: o.a, b: o.b, c: o.c, pat: o.pat };
  }
  function paint(node, k) { node.style.setProperty("--ca", k.a); node.style.setProperty("--cb", k.b); node.style.setProperty("--cc", k.c); }
  var STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.9 7.1 7.6.5-5.9 4.9 1.9 7.4L12 17.3l-6.5 4.1 1.9-7.4L1.5 9.1l7.6-.5z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M12 1.5l2.9 7.1 7.6.5-5.9 4.9 1.9 7.4L12 17.3l-6.5 4.1 1.9-7.4L1.5 9.1l7.6-.5z" fill="var(--accent)"/></svg>';

  // motion numbers from the design brief
  var TILT_MAX = 14, HOVER_MAX = 6, SMOOTH = 0.18;
  var LOCK_PX = 10, COMMIT_FRACTION = 0.3, COMMIT_VELOCITY = 0.45, CLICK_SLOP = 6;

  var doc = document, root = doc.documentElement;
  var $ = function (id) { return doc.getElementById(id); };
  function mq(q) { return window.matchMedia(q); }
  function onMq(m, fn) { if (m.addEventListener) m.addEventListener("change", fn); else if (m.addListener) m.addListener(fn); }
  var SPREAD = mq("(min-width: 720px) and (min-height: 560px)"); // mirrors the spread breakpoint in styles.css
  var RAIL = mq("(min-width: 1024px) and (min-height: 560px)");   // mirrors the filter rail breakpoint
  var RM = mq("(prefers-reduced-motion: reduce)");
  var FINE = mq("(hover: hover) and (pointer: fine)");

  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function str(v) { return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""; }

  /* ---------- site config ---------- */
  var SITE = window.SITE && typeof window.SITE === "object" ? window.SITE : {};
  var name = str(SITE.name) || "my";
  var accent = str(SITE.accent);
  var probe = el("i"); probe.style.color = accent;
  root.style.setProperty("--accent", probe.style.color ? accent : DEFAULT_ACCENT);
  var title = name === "my" ? "my binder" : name + "'s binder";
  doc.title = title;
  $("top-name").textContent = title;

  /* ---------- data ---------- */
  var dataOk = Array.isArray(window.CARDS) && !window.__cardsFailed;
  if (!dataOk) $("data-error").hidden = false;
  var CARD_FILES = window.CARD_FILES || {};

  var cards = normalise(dataOk ? window.CARDS : []);
  function normalise(raw) {
    var out = [], seen = {}, warn = [];
    raw.forEach(function (r, i) {
      if (!r || typeof r !== "object") { warn.push("entry " + (i + 1) + " is not a card"); return; }
      var id = str(r.id);
      if (/^\d+$/.test(id) && id.length < 3) id = ("00" + id).slice(-3);
      var okId = id && !seen[id];
      if (!id) warn.push("card " + (i + 1) + " has no id");
      else if (seen[id]) warn.push("id " + id + " is used twice");
      if (okId) seen[id] = true;
      var c = {
        key: okId ? id : "k" + i, id: okId ? id : "",
        member: str(r.member) || "?", group: str(r.group) || "?", era: str(r.era) || "?",
        status: STATUS[r.status] ? r.status : "owned",
        type: TYPES[r.type] ? r.type : (r.type ? "other" : "album"),
        version: str(r.version), shop: str(r.shop), note: str(r.note),
        copies: Math.floor(r.copies) >= 1 ? Math.floor(r.copies) : 1,
        condition: CONDITION[r.condition] ? r.condition : "",
        fav: r.fav === true, index: i
      };
      if (r.status && !STATUS[r.status]) warn.push("card " + id + ": status should be owned, wishlist or trade");
      var files = okId && CARD_FILES[id] || {};
      c.front = okId && (r.photo === true || files.front) ? "cards/card-" + id + "." + (files.front === "webp" ? "webp" : "jpg") : "";
      c.back = okId && (r.back === true || files.back) ? "cards/card-" + id + "-back." + (files.back === "webp" ? "webp" : "jpg") : "";
      out.push(c);
    });
    if (warn.length) console.warn("cards.js: " + warn.join("; "));
    // binder order: group, era, member as they first appear in cards.js (her order), then id
    var rank = {};
    out.forEach(function (c) { ["group", "era", "member"].forEach(function (f) { var k = f + "|" + c[f]; if (!(k in rank)) rank[k] = c.index; }); });
    var r = function (c, f) { return rank[f + "|" + c[f]]; };
    out.sort(function (a, b) {
      return r(a, "group") - r(b, "group") || r(a, "era") - r(b, "era") || (a.member === "OT") - (b.member === "OT") ||
        r(a, "member") - r(b, "member") || a.index - b.index;
    });
    return out;
  }
  var byKey = {};
  cards.forEach(function (c) { byKey[c.key] = c; });

  function memberWords(c) { return c.member === "OT" ? "whole group" : c.member; }
  function typeWords(c) { return TYPES[c.type]; }
  function altText(c, back) {
    var s = memberWords(c) + ", " + c.group + ", " + c.era + " " + typeWords(c) +
      (c.version ? ", " + c.version : "") + (c.shop ? ", " + c.shop : "") +
      ". " + STATUS_ALT[c.status] + ".";
    if (back) return "Back of " + s;
    return (c.front ? "" : "Placeholder card: ") + s;
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

  /* ---------- card art ---------- */
  function image(src, alt) {
    var img = el("img");
    img.alt = alt; img.width = 550; img.height = 850;
    img.loading = "lazy"; img.decoding = "async";
    img.addEventListener("load", function () { img.classList.add("is-loaded"); });
    img.src = src;
    if (img.complete && img.naturalWidth) img.classList.add("is-loaded");
    return img;
  }
  function placeholder(c) {
    var k = concept(c.group, c.era);
    var ph = el("div", "ph pat");
    paint(ph, k); ph.setAttribute("data-pat", k.pat);
    if (c.type !== "album") ph.appendChild(el("span", "ph-tag", TYPES[c.type]));
    else if (c.version) ph.appendChild(el("span", "ph-tag", c.version));
    var t = el("div", "ph-text");
    t.appendChild(el("span", "ph-member", c.member));
    var label = el("span", "ph-label");
    label.appendChild(el("span", "ph-line", c.group));
    label.appendChild(el("span", "ph-line ph-era", c.era));
    t.appendChild(label);
    ph.appendChild(t);
    return ph;
  }
  function art(c, withAlt) {
    var a = el("div", "art");
    if (c.front) {
      var img = image(c.front, withAlt ? altText(c) : "");
      img.addEventListener("error", function () { a.replaceChild(placeholder(c), img); });
      a.appendChild(img);
    } else {
      var ph = placeholder(c);
      if (withAlt) { ph.setAttribute("role", "img"); ph.setAttribute("aria-label", altText(c)); }
      a.appendChild(ph);
    }
    return a;
  }
  function fxLayers(fav) {
    var fx = el("div", "fx");
    fx.setAttribute("aria-hidden", "true");
    fx.appendChild(el("div", "fx-sheen"));
    var zone = el("div", "fx-zone");
    zone.appendChild(el("div", "fx-film"));
    zone.appendChild(el("div", "fx-film2"));
    fx.appendChild(zone);
    if (fav) { fx.appendChild(el("div", "fx-stars")); fx.appendChild(el("div", "fx-sparkle")); }
    fx.appendChild(el("div", "fx-edge"));
    fx.appendChild(el("div", "fx-glare"));
    return fx;
  }

  /* ---------- state and routing ---------- */
  var state = { route: "binder", group: "", member: "", era: "", status: "" };
  var view = 0, pages = [], lastHash = null;

  function parseHash() {
    var h = location.hash.slice(1), q = h.indexOf("?");
    var path = q < 0 ? h : h.slice(0, q), params = {};
    if (path && path !== "binder" && path !== "wishlist" && path !== "album" && path !== "groups") return false; // e.g. the skip link
    if (q >= 0) h.slice(q + 1).split("&").forEach(function (kv) {
      var i = kv.indexOf("=");
      try { if (i > 0) params[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { /* ignore bad values */ }
    });
    state.route = path || "binder";
    if (state.route !== "binder") return true; // wishlist, album and groups ignore binder filters
    ["group", "member", "era"].forEach(function (k) { state[k] = has(k, params[k]) ? params[k] : ""; });
    state.status = STATUS[params.status] ? params.status : "";
    return true;
  }
  function has(field, v) { return v && cards.some(function (c) { return c[field] === v; }); }
  function hashFor(route, includeFilters) {
    var parts = [];
    if (includeFilters && route === "binder") ["group", "member", "era", "status"].forEach(function (k) {
      if (state[k]) parts.push(k + "=" + encodeURIComponent(state[k]));
    });
    return route + (parts.length ? "?" + parts.join("&") : "");
  }
  function writeHash() {
    var h = hashFor(state.route, true);
    if (location.hash.slice(1) === h) return;
    lastHash = h;
    location.replace("#" + h);
  }
  window.addEventListener("hashchange", function () {
    if (lastHash !== null && location.hash.slice(1) === lastHash) { lastHash = null; return; }
    var was = state.route;
    if (!parseHash()) return;
    if (state.route !== was) showRoute(true);
    else if (state.route === "binder") { buildFilters(); repaginate(null, true); }
  });

  function matches(c, ignore) {
    return (!state.group || ignore === "group" || c.group === state.group) &&
      (!state.member || ignore === "member" || c.member === state.member) &&
      (!state.era || ignore === "era" || c.era === state.era) &&
      (!state.status || ignore === "status" || c.status === state.status);
  }
  function filtered() { return cards.filter(function (c) { return matches(c); }); }
  function activeCount() { return ["group", "member", "era", "status"].filter(function (k) { return state[k]; }).length; }

  /* ---------- filters ---------- */
  var filtersEl = $("filters"), filtersBody = $("filters-body");
  function distinct(field, dependsOn) {
    var seen = {}, out = [];
    cards.forEach(function (c) {
      if (dependsOn.every(function (k) { return !state[k] || c[k] === state[k]; }) && !seen[c[field]]) { seen[c[field]] = 1; out.push(c[field]); }
    });
    return out;
  }
  function chipRow(label, field, options) {
    var fs = el("fieldset", "f-group");
    fs.appendChild(el("legend", null, label));
    var row = el("div", "chips");
    [["", "all"]].concat(options).forEach(function (o) {
      var b = el("button", "chip", o[1]);
      b.type = "button";
      b.setAttribute("aria-pressed", String(state[field] === o[0]));
      b.addEventListener("click", function () { setFilter(field, o[0]); });
      row.appendChild(b);
    });
    fs.appendChild(row);
    return fs;
  }
  function buildFilters() {
    var focusText = filtersEl.contains(doc.activeElement) && doc.activeElement.classList.contains("chip") ?
      doc.activeElement.closest("fieldset").firstChild.textContent + "|" + doc.activeElement.textContent.replace("✓", "") : null;
    // narrow member and era to what exists under the current group (and member)
    var members = distinct("member", ["group"]).sort(function (a, b) { return (a === "OT") - (b === "OT"); }), eras = distinct("era", ["group", "member"]);
    if (state.member && members.indexOf(state.member) < 0) state.member = "";
    if (state.era && eras.indexOf(state.era) < 0) state.era = "";
    filtersBody.textContent = "";
    filtersBody.appendChild(chipRow("status", "status", [["owned", "have"], ["wishlist", "ISO"], ["trade", "WTT"]]));
    filtersBody.appendChild(chipRow("group", "group", distinct("group", []).map(function (g) { return [g, g]; })));
    filtersBody.appendChild(chipRow("member", "member", members.map(function (m) { return [m, m]; })));
    filtersBody.appendChild(chipRow("era", "era", eras.map(function (e) { return [e, e]; })));
    var n = activeCount();
    $("bar-filter").setAttribute("data-count", n);
    $("bar-filter").setAttribute("aria-label", n ? "Filter, " + n + " active" : "Filter");
    if (focusText) {
      var chips = filtersBody.querySelectorAll(".chip");
      for (var i = 0; i < chips.length; i++) {
        if (chips[i].closest("fieldset").firstChild.textContent + "|" + chips[i].textContent === focusText) { chips[i].focus(); break; }
      }
    }
  }
  function setFilter(field, value) {
    state[field] = value;
    if (field === "group") { state.member = ""; state.era = ""; }
    buildFilters();
    writeHash();
    repaginate(null, false, true);
  }
  $("filters-clear").addEventListener("click", function () {
    state.group = state.member = state.era = state.status = "";
    buildFilters(); writeHash(); repaginate(null, false, true);
  });

  // bottom sheet below 1024 px, rail above
  var sheetOpener = null;
  function openSheet() {
    if (RAIL.matches) { filtersEl.focus(); return; }
    sheetOpener = doc.activeElement;
    filtersEl.classList.add("is-open");
    filtersEl.setAttribute("role", "dialog");
    filtersEl.setAttribute("aria-modal", "true");
    $("sheet-scrim").hidden = false;
    $("bar-filter").setAttribute("aria-expanded", "true");
    $("binder-main").inert = true; $("bar").inert = true;
    setTimeout(function () { filtersEl.focus(); }, 30);
  }
  function closeSheet() {
    if (!filtersEl.classList.contains("is-open")) return;
    filtersEl.classList.remove("is-open");
    filtersEl.removeAttribute("role"); filtersEl.removeAttribute("aria-modal");
    $("sheet-scrim").hidden = true;
    $("bar-filter").setAttribute("aria-expanded", "false");
    $("binder-main").inert = false; $("bar").inert = false;
    if (sheetOpener && sheetOpener.isConnected) sheetOpener.focus();
  }
  $("bar-filter").addEventListener("click", openSheet);
  $("filters-close").addEventListener("click", closeSheet);
  $("sheet-scrim").addEventListener("click", closeSheet);
  filtersEl.addEventListener("keydown", function (e) {
    if (!filtersEl.classList.contains("is-open")) return;
    if (e.key === "Escape") { e.preventDefault(); closeSheet(); }
    trapTab(e, filtersEl);
  });
  // drag the sheet down to dismiss
  (function () {
    var y0 = null, t0 = 0, dy = 0;
    filtersEl.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" || !filtersEl.classList.contains("is-open") || e.target.closest(".filters-body")) return;
      y0 = e.clientY; t0 = e.timeStamp; dy = 0;
    });
    filtersEl.addEventListener("pointermove", function (e) {
      if (y0 === null) return;
      dy = Math.max(0, e.clientY - y0);
      filtersEl.style.transform = "translateY(" + dy + "px)"; filtersEl.style.transition = "none";
    });
    function end(e) {
      if (y0 === null) return;
      var fast = dy / Math.max(1, e.timeStamp - t0) > 0.5;
      filtersEl.style.transform = ""; filtersEl.style.transition = "";
      if (dy > filtersEl.offsetHeight * 0.25 || (fast && dy > 24)) closeSheet();
      y0 = null;
    }
    filtersEl.addEventListener("pointerup", end);
    filtersEl.addEventListener("pointercancel", end);
  })();
  onMq(RAIL, function () { if (RAIL.matches) closeSheet(); });

  function trapTab(e, box) {
    if (e.key !== "Tab") return;
    var f = Array.prototype.filter.call(box.querySelectorAll("button, a[href], [tabindex]:not([tabindex='-1'])"),
      function (x) { return !x.disabled && !x.hidden && x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], a = doc.activeElement;
    if (e.shiftKey && (a === first || a === box)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !box.contains(a))) { e.preventDefault(); first.focus(); }
  }

  /* ---------- binder pages ---------- */
  var binder = $("binder");
  var list = [];
  function pageCount() { return pages.length; }
  function viewCount() { return SPREAD.matches ? 1 + Math.ceil(pageCount() / 2) : 1 + pageCount(); }

  function repaginate(anchorKey, keepView, toFirst) {
    gen++; busy = false; queued = 0;
    if (g && g.raf) cancelAnimationFrame(g.raf);
    g = null;
    list = filtered();
    pages = [];
    for (var i = 0; i < list.length; i += 4) pages.push(list.slice(i, i + 4));
    if (!pages.length) pages.push([]);
    if (toFirst) view = 1;
    else if (anchorKey) {
      var at = -1;
      list.forEach(function (c, j) { if (c.key === anchorKey) at = j; });
      var p = at < 0 ? 1 : Math.floor(at / 4) + 1;
      view = SPREAD.matches ? Math.ceil(p / 2) : p;
    } else if (!keepView) view = 0;
    view = clamp(view, 0, viewCount() - 1);
    renderView();
  }

  function sheetFor(p) {
    // p: 0 = cover, 1..n = pages, beyond = blank refill
    var page = el("div", "page");
    if (p === 0) return cover();
    if (p <= pageCount()) { page.setAttribute("role", "group"); page.setAttribute("aria-label", "Page " + p + " of " + pageCount()); }
    page.appendChild(el("div", "rings")).innerHTML = "<i></i><i></i><i></i>";
    var grid = el("div", "pockets");
    var items = pages[p - 1] || [];
    for (var i = 0; i < 4; i++) grid.appendChild(items[i] ? pocket(items[i]) : emptyPocket());
    if (p === 1 && !list.length) {
      grid.firstChild.removeAttribute("aria-hidden");
      grid.firstChild.appendChild(noteCard(!cards.length));
      if (cards.length) {
        var third = grid.children[2], b = el("button", "btn btn-fill note-clear", "clear filters");
        third.removeAttribute("aria-hidden"); b.type = "button";
        b.addEventListener("click", function () { $("filters-clear").click(); });
        third.appendChild(b);
      }
    }
    page.appendChild(grid);
    if (items.length) paint(page, concept(items[0].group, items[0].era));
    if (p <= pageCount()) {
      var foot = el("div", "page-foot");
      var tabs = foot.appendChild(el("span", "page-eras"));
      var seen = {};
      items.forEach(function (c) {
        if (seen[c.group + "|" + c.era]) return;
        seen[c.group + "|" + c.era] = 1;
        var t = tabs.appendChild(el("span", "era-tab", c.era));
        paint(t, concept(c.group, c.era));
      });
      foot.appendChild(el("span", "page-num", p + " / " + pageCount()));
      page.appendChild(foot);
    }
    page.appendChild(el("div", "shade"));
    return page;
  }
  var HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.2-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.8 12 21 12 21z" fill="#fff" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/><path d="M12 21s-8.5-5.2-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.8 12 21 12 21z" fill="#FF8FAB"/></svg>';
  var SPARK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c1 6.5 5.5 11 12 12-6.5 1-11 5.5-12 12-1-6.5-5.5-11-12-12C6.5 11 11 6.5 12 0z" fill="#fff"/></svg>';
  var BOW_SVG = '<svg viewBox="0 0 48 32" aria-hidden="true"><g stroke="#fff" stroke-width="3" stroke-linejoin="round"><path d="M24 15C17 4 4 2 3 10s9 13 21 5z" fill="#F7A8C4"/><path d="M24 15c7-11 20-13 21-5s-9 13-21 5z" fill="#F7A8C4"/><path d="M22 16l-7 14 5-1 3 3 1-15zM26 16l7 14-5-1-3 3-1-15z" fill="#F28DB4"/><rect x="19.5" y="10.5" width="9" height="10" rx="3.5" fill="#F28DB4"/></g></svg>';
  function barcode(seed) {
    var h = hash(seed), x = 0, bars = "";
    for (var i = 0; i < 34; i++) { var w = 1 + ((h >>> (i % 29)) & 3) % 3; if (i % 2 === 0) bars += '<rect x="' + x + '" y="0" width="' + w + '" height="24"/>'; x += w; }
    return '<svg viewBox="0 0 ' + x + ' 24" preserveAspectRatio="none" aria-hidden="true"><g fill="currentColor">' + bars + "</g></svg>";
  }
  function coverCard() {
    return cards.filter(function (x) { return x.status !== "wishlist" && x.fav; })[0] ||
      cards.filter(function (x) { return x.status !== "wishlist" && x.front; })[0];
  }

  /* ---------- mood: the whole site wears the era on screen, like a comeback re-skins everything ---------- */
  var moodEl = null, moodKey = "";
  function mood(c) {
    var k = c ? concept(c.group, c.era) : null;
    var word = c ? c.era : "binder";
    var key = (k ? k.key : "") + "|" + word;
    if (key === moodKey) return;
    moodKey = key;
    var a = k ? k.a : null, b = k ? k.b : null, cc = k ? k.c : null;
    if (a) { root.style.setProperty("--sa", a); root.style.setProperty("--sb", b); root.style.setProperty("--sc", cc); }
    else { root.style.removeProperty("--sa"); root.style.removeProperty("--sb"); root.style.removeProperty("--sc"); }
    if (!moodEl) {
      moodEl = el("div", "mood pat");
      moodEl.setAttribute("aria-hidden", "true");
      doc.body.insertBefore(moodEl, doc.body.firstChild);
    }
    moodEl.setAttribute("data-pat", k ? k.pat : "sparkle");
    // rows of the era name, set huge: filled, outlined, filled... drifting in opposite directions
    var type = el("div", "mood-type");
    var reps = Math.max(3, Math.ceil(28 / Math.max(2, word.length)));
    var line = new Array(reps + 1).join(word + " ✦ ");
    for (var r = 0; r < 6; r++) {
      var row = type.appendChild(el("div", "mood-row"));
      row.appendChild(el("span", null, line));
      row.appendChild(el("span", null, line));
    }
    moodEl.textContent = "";
    moodEl.appendChild(type);
  }
  function moodForView() {
    if (!cards.length) return mood(null);
    if (view === 0) return mood(null); // the cover is hers, not an era's: accent colour, the word "binder"
    var p = SPREAD.matches ? 2 * view - 1 : view;
    var items = pages[p - 1] || pages[pages.length - 1] || [];
    mood(items[0] || cards[0]);
  }

  function cover() {
    var c = el("div", "page cover");
    c.setAttribute("aria-label", "Cover");
    c.appendChild(el("div", "cover-foil"));
    c.appendChild(el("div", "cover-hinge"));
    var body = c.appendChild(el("div", "cover-body"));
    var h = body.appendChild(el("h1", "cover-title"));
    var bits = title.split(" ");
    var last = bits.pop();
    if (bits.length) h.appendChild(el("span", "cover-title-small", bits.join(" ")));
    h.appendChild(el("span", "cover-title-big", last));
    body.appendChild(el("p", "cover-sub", "poca, sleeved and sorted ♡"));
    var owned = cards.filter(function (x) { return x.status !== "wishlist"; }).length;
    var iso = cards.length - owned;
    if (cards.length) body.appendChild(el("p", "cover-count", owned + (owned === 1 ? " card" : " cards") + " sleeved" + (iso ? " · " + iso + " on the ISO list" : "")));
    // a clear window pocket on the front, like real binders: shows a keep-forever card
    var shown = coverCard();
    if (shown) {
      var win = c.appendChild(el("div", "cover-window"));
      win.setAttribute("aria-hidden", "true");
      var inner = win.appendChild(el("div", "cover-window-card"));
      inner.appendChild(art(shown, false));
      win.appendChild(el("div", "sleeve"));
    }
    var strip = c.appendChild(el("div", "cover-strip"));
    strip.setAttribute("aria-hidden", "true");
    strip.appendChild(el("span", "cover-code", "PC-" + ("00" + cards.length).slice(-3) + " · vol.1"));
    strip.appendChild(el("span", "cover-bar")).innerHTML = barcode(title + cards.length);
    var deco = c.appendChild(el("div", "deco"));
    deco.setAttribute("aria-hidden", "true");
    deco.appendChild(el("div", "washi"));
    deco.appendChild(el("span", "poca-sticker", "포카"));
    deco.appendChild(el("div", "star-sticker")).innerHTML = STAR_SVG;
    deco.appendChild(el("div", "heart-sticker")).innerHTML = HEART_SVG;
    deco.appendChild(el("div", "bow-sticker")).innerHTML = BOW_SVG;
    deco.appendChild(el("div", "spark-sticker s1")).innerHTML = SPARK_SVG;
    deco.appendChild(el("div", "spark-sticker s2")).innerHTML = SPARK_SVG;
    c.appendChild(el("div", "shade"));
    c.addEventListener("click", function () { if (view === 0) turn(1); });
    return c;
  }
  function pocket(c) {
    var b = el("button", "pocket");
    b.type = "button";
    b.dataset.key = c.key;
    var card = el("div", "pocket-card");
    if (c.status === "wishlist") {
      b.classList.add("is-gap");
      var tpl = el("div", "gap-tpl");
      paint(tpl, concept(c.group, c.era));
      tpl.appendChild(el("span", "gap-member", c.member));
      tpl.appendChild(el("span", "gap-era", c.era + (c.type !== "album" ? " · " + TYPES[c.type] : "")));
      card.appendChild(tpl);
      card.appendChild(el("span", "tag tag-status tag-iso", "ISO"));
    } else {
      card.appendChild(art(c, false));
      if (c.status === "trade") card.appendChild(el("span", "tag tag-status", "WTT"));
    }
    if (c.copies > 1) card.appendChild(el("span", "tag tag-copies", "×" + c.copies));
    card.appendChild(el("div", "sleeve"));
    b.appendChild(card);
    if (c.fav) { var s = el("span", "fav-star"); s.innerHTML = STAR_SVG; b.appendChild(s); }
    b.setAttribute("aria-label", altText(c) + (c.copies > 1 ? " " + c.copies + " copies." : "") + (c.fav ? " Marked as favourite." : ""));
    b.addEventListener("click", function () { openCard(c, b); });
    return b;
  }
  function emptyPocket() {
    var d = el("div", "pocket is-empty");
    d.setAttribute("aria-hidden", "true");
    d.appendChild(el("div", "sleeve"));
    return d;
  }
  function noteCard(emptyCollection) {
    var n = el("div", "note-card");
    n.appendChild(el("p", null, emptyCollection ? "no cards sleeved yet. the first pull goes in pocket one." : "nothing in this combo."));
    return n;
  }

  // the parts of a view: phone = one sheet; spread = left + right
  function parts(v) {
    if (!SPREAD.matches) return { one: sheetFor(v) };
    if (v === 0) return { left: null, right: sheetFor(0) };
    return { left: sheetFor(2 * v - 1), right: sheetFor(2 * v) };
  }
  function slot(side, sheet) {
    var s = el("div", "slot slot-" + side);
    if (sheet) s.appendChild(sheet);
    return s;
  }
  function frame() {
    binder.textContent = "";
    binder.classList.toggle("is-closed", SPREAD.matches && view === 0);
    if (SPREAD.matches) binder.appendChild(el("div", "spine")).innerHTML = "<i></i><i></i><i></i>";
  }
  function renderView() {
    frame();
    var p = parts(view);
    if (p.one) binder.appendChild(slot("l", p.one));
    else { binder.appendChild(slot("l", p.left)); binder.appendChild(slot("r", p.right)); }
    updateChrome();
    if (state.route === "binder") moodForView();
  }
  function pageLabel() {
    var n = pageCount();
    if (view === 0) return "cover";
    if (!SPREAD.matches) return "page " + view + " of " + n;
    var a = 2 * view - 1, b = Math.min(2 * view, n);
    return a === b ? "page " + a + " of " + n : "page " + a + "–" + b + " of " + n;
  }
  function updateChrome() {
    var onCover = view === 0;
    doc.body.classList.toggle("on-cover", onCover && state.route === "binder");
    $("bar-open").hidden = !onCover;
    $("bar-pages").hidden = onCover;
    $("bar-count").textContent = pageLabel();
    $("bar-prev").disabled = view === 0;
    $("bar-next").disabled = view >= viewCount() - 1;
    $("side-prev").disabled = view === 0;
    $("side-next").disabled = view >= viewCount() - 1;
  }

  /* ---------- page turning ---------- */
  var busy = false, queued = 0, gen = 0, g = null;
  function pageWidth() { return binder.querySelector(".slot").offsetWidth; }

  // build the turning leaf for a move from view to view+dir. returns null at the ends.
  function beginTurn(dir) {
    var to = view + dir;
    if (to < 0 || to >= viewCount()) return null;
    var spread = SPREAD.matches, cur = parts(view), nxt = parts(to);
    frame();
    var leaf = el("div", "leaf"), front = el("div", "leaf-face front"), back = el("div", "leaf-face back");
    leaf.inert = true; leaf.setAttribute("aria-hidden", "true");
    var a0, a1, under;
    if (!spread) {
      var reverse = el("div", "page"); reverse.appendChild(el("div", "shade"));
      if (dir > 0) { under = slot("l", nxt.one); front.appendChild(cur.one); a0 = 0; a1 = -180; }
      else { under = slot("l", cur.one); front.appendChild(nxt.one); a0 = -180; a1 = 0; }
      back.appendChild(reverse);
      binder.appendChild(under);
    } else if (dir > 0) {
      binder.appendChild(slot("l", cur.left));
      under = binder.appendChild(slot("r", nxt.right));
      leaf.classList.add("from-r");
      front.appendChild(cur.right); back.appendChild(nxt.left || el("div"));
      a0 = 0; a1 = -180;
    } else {
      binder.appendChild(slot("r", cur.right));
      under = binder.appendChild(slot("l", nxt.left));
      leaf.classList.add("from-l");
      front.appendChild(cur.left); back.appendChild(nxt.right);
      a0 = 0; a1 = 180;
    }
    if (!under.firstChild && spread) under.style.visibility = "hidden";
    var us = under.appendChild(el("div", "under-shade"));
    leaf.appendChild(front); leaf.appendChild(back);
    binder.appendChild(leaf);
    leaf.style.willChange = "transform";
    var t = { dir: dir, to: to, leaf: leaf, a0: a0, a1: a1, p: 0, us: us,
      fs: front.querySelector(".shade"), bs: back.querySelector(".shade") };
    setTurn(t, 0);
    return t;
  }
  function angle(t, p) { return t.a0 + (t.a1 - t.a0) * p; }
  function shadeAt(p) { return p < 0.5 ? p / 0.5 * 0.18 : 0.18 - (p - 0.5) / 0.5 * 0.12; }
  function setTurn(t, p) {
    t.p = p;
    var lift = Math.sin(p * Math.PI) * 8;
    t.leaf.style.transform = "rotateY(" + angle(t, p) + "deg) translateZ(" + lift.toFixed(1) + "px)";
    if (t.fs) t.fs.style.opacity = shadeAt(p);
    if (t.bs) t.bs.style.opacity = shadeAt(1 - p);
    t.us.style.opacity = 0.25 * (1 - p);
  }
  function finishTurn(t, commit, ms, ease, done) {
    var from = t.p, to = commit ? 1 : 0, start = null, mine = gen;
    if (commit && t.to === 0 || view === 0) binder.classList.toggle("is-closed", SPREAD.matches && (commit ? t.to : view) === 0);
    // tween the custom progress in rAF: transform-only writes, one element
    function step(ts) {
      if (mine !== gen) return; // re-paginated mid-turn: drop this turn
      if (start === null) start = ts;
      var k = Math.min(1, (ts - start) / ms);
      setTurn(t, from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(step);
      else {
        if (commit) view = t.to;
        renderView();
        if (commit) announce(pageLabel());
        done();
        if (t.keyed) fixFocus();
      }
    }
    requestAnimationFrame(step);
  }
  function bezier(x1, y1, x2, y2) {
    return function (x) {
      var t = x;
      for (var i = 0; i < 6; i++) {
        var cx = 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t - x;
        var d = 3 * x1 * (1 - t) * (1 - 3 * t) + 3 * x2 * t * (2 - 3 * t) + 3 * t * t;
        if (Math.abs(d) < 1e-6) break;
        t = clamp(t - cx / d, 0, 1);
      }
      return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t;
    };
  }
  var easeTurn = bezier(.22, .75, .25, 1), easeBack = bezier(.2, .8, .2, 1);
  function turnMs() { return (SPREAD.matches ? 600 : 480) * (view === 0 && SPREAD.matches ? 640 / 600 : 1); }

  // keep keyboard focus somewhere sensible after the page DOM is rebuilt
  var focusIdx = -1;
  function noteFocus() {
    var ps = Array.prototype.slice.call(binder.querySelectorAll(".slot .pocket:not(.is-empty)"));
    focusIdx = ps.indexOf(doc.activeElement);
  }
  function fixFocus() {
    var a = doc.activeElement, idx = focusIdx;
    focusIdx = -1;
    if (idx >= 0) {
      var ps = binder.querySelectorAll(".slot .pocket:not(.is-empty)");
      if (ps.length) return ps[Math.min(idx, ps.length - 1)].focus({ preventScroll: true });
    }
    if (a && a !== doc.body && !a.disabled && a.offsetParent !== null) return;
    var n = $(RAIL.matches ? "side-next" : "bar-next"), pv = $(RAIL.matches ? "side-prev" : "bar-prev");
    (n.offsetParent && !n.disabled ? n : pv.offsetParent && !pv.disabled ? pv : $("binder-main")).focus({ preventScroll: true });
  }
  function turn(dir) {
    if (busy) { queued = dir; return; }
    var to = view + dir;
    if (to < 0 || to >= viewCount()) return;
    noteFocus();
    if (RM.matches) { view = to; renderView(); announce(pageLabel()); fixFocus(); return; }
    var t = beginTurn(dir);
    if (!t) return;
    t.keyed = true;
    busy = true;
    finishTurn(t, true, turnMs(), easeTurn, afterTurn);
  }
  function afterTurn() {
    busy = false;
    if (queued) { var q = queued; queued = 0; turn(q); }
  }
  function goTo(v) {
    v = clamp(v, 0, viewCount() - 1);
    if (v === view || busy) return;
    if (Math.abs(v - view) === 1) return turn(v - view);
    noteFocus(); view = v; renderView(); announce(pageLabel()); fixFocus();
  }
  function announce(s) { $("announce").textContent = s; }

  $("bar-open").addEventListener("click", function () { turn(1); });
  $("bar-prev").addEventListener("click", function () { turn(-1); });
  $("bar-next").addEventListener("click", function () { turn(1); });
  $("side-prev").addEventListener("click", function () { turn(-1); });
  $("side-next").addEventListener("click", function () { turn(1); });

  // swipe: pan-y lets the browser keep vertical scroll; we lock an axis after LOCK_PX
  var suppressClick = false;
  binder.addEventListener("pointerdown", function (e) {
    if (busy || e.button > 0 || !e.isPrimary || $("card-dialog").open) return;
    g = { x0: e.clientX, y0: e.clientY, id: e.pointerId, axis: null, dx: 0, t: null, samples: [[e.timeStamp, e.clientX]], w: pageWidth(), raf: 0 };
  });
  binder.addEventListener("pointermove", function (e) {
    if (!g || e.pointerId !== g.id) return;
    var dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > CLICK_SLOP) suppressClick = true;
    if (!g.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_PX) return;
      g.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
      if (g.axis === "y") { g = null; return; }
      try { binder.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
    }
    g.dx = dx;
    g.samples.push([e.timeStamp, e.clientX]);
    while (g.samples.length > 2 && e.timeStamp - g.samples[0][0] > 100) g.samples.shift();
    if (!g.raf) g.raf = requestAnimationFrame(dragFrame);
  });
  function dragFrame() {
    if (!g) return;
    g.raf = 0;
    var dir = g.dx < 0 ? 1 : -1;
    if (!g.t || g.t.dir !== dir) {
      if (g.t) renderView();
      g.t = RM.matches ? null : beginTurn(dir);
      if (!g.t) return;
    }
    setTurn(g.t, clamp(Math.abs(g.dx) / g.w, 0, 1));
  }
  function release(e) {
    if (!g || e.pointerId !== g.id) return;
    var s = g.samples, v = 0;
    if (s.length > 1) v = (s[s.length - 1][1] - s[0][1]) / Math.max(1, s[s.length - 1][0] - s[0][0]);
    var dir = g.dx < 0 ? 1 : -1;
    var commit = e.type === "pointerup" && g.axis === "x" &&
      (Math.abs(g.dx) >= g.w * COMMIT_FRACTION || (Math.abs(v) >= COMMIT_VELOCITY && Math.abs(g.dx) >= 24 && (v < 0) === (dir > 0)));
    var t = g.t;
    if (g.raf) cancelAnimationFrame(g.raf);
    g = null;
    if (t) {
      busy = true;
      var ms = commit ? Math.max(200, turnMs() * (1 - t.p)) : 260;
      finishTurn(t, commit, ms, commit ? easeTurn : easeBack, afterTurn);
    } else if (commit && RM.matches) { turn(dir); }
    setTimeout(function () { suppressClick = false; }, 0);
  }
  binder.addEventListener("pointerup", release);
  binder.addEventListener("pointercancel", release);
  binder.addEventListener("click", function (e) {
    if (suppressClick) { e.preventDefault(); e.stopPropagation(); suppressClick = false; }
  }, true);

  // grid hover tilt: desktop mouse only
  var hov = null, hovRaf = 0, hovPt = null, hovRect = null;
  binder.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || !FINE.matches || RM.matches || g && g.axis || busy) return;
    var p = e.target.closest && e.target.closest(".pocket:not(.is-empty)");
    if (p !== hov) leaveHover();
    if (!p) return;
    if (!hov) {
      hov = p; p.classList.add("is-hover");
      var card = p.querySelector(".pocket-card");
      if (!card.querySelector(".fx")) card.appendChild(fxLayers(byKey[p.dataset.key] && byKey[p.dataset.key].fav));
      card.style.willChange = "transform";
      hovRect = p.getBoundingClientRect();
    }
    hovPt = e;
    if (!hovRaf) hovRaf = requestAnimationFrame(hoverFrame);
  });
  function hoverFrame() {
    hovRaf = 0;
    if (!hov || !hovPt) return;
    var r = hovRect;
    var x = clamp((hovPt.clientX - r.left) / r.width * 2 - 1, -1, 1), y = clamp((hovPt.clientY - r.top) / r.height * 2 - 1, -1, 1);
    var s = hov.querySelector(".pocket-card").style;
    s.setProperty("--hy", (x * HOVER_MAX).toFixed(2) + "deg");
    s.setProperty("--hx", (-y * HOVER_MAX).toFixed(2) + "deg");
    s.setProperty("--hl", "-3px");
    s.setProperty("--mx", (50 + x * 50).toFixed(1));
    s.setProperty("--my", (50 + y * 50).toFixed(1));
    s.setProperty("--t", Math.min(1, Math.hypot(x, y)).toFixed(3));
  }
  function leaveHover() {
    if (!hov) return;
    var c = hov.querySelector(".pocket-card");
    hov.classList.remove("is-hover");
    ["--hx", "--hy", "--hl", "--t"].forEach(function (k) { c.style.removeProperty(k); });
    c.style.willChange = "";
    hov = null;
  }
  binder.addEventListener("pointerleave", leaveHover);

  // binder layout switches between one page and a spread: keep the place
  onMq(SPREAD, function () {
    // the event fires after the switch, so the old layout is the opposite one
    var oldPage = view === 0 ? 0 : (SPREAD.matches ? view : 2 * view - 1);
    var a = doc.activeElement, focusKey = a && a.dataset && a.dataset.key;
    var first = oldPage ? list[(oldPage - 1) * 4] : null;
    var key = focusKey || (first ? first.key : null);
    if (key) repaginate(key, true);
    else { view = 0; repaginate(null, true); }
    if (focusKey) focusPocket(focusKey);
  });
  function focusPocket(key) {
    var p = binder.querySelector('.pocket[data-key="' + key + '"]');
    if (p) p.focus({ preventScroll: true });
    return p;
  }

  /* ---------- keyboard ---------- */
  doc.addEventListener("keydown", function (e) {
    if (state.route !== "binder" || $("card-dialog").open || filtersEl.classList.contains("is-open")) return;
    var a = doc.activeElement;
    if (a && (filtersEl.contains(a) || /INPUT|SELECT|TEXTAREA/.test(a.tagName))) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); turn(1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); turn(-1); }
    else if (k === "Home") { e.preventDefault(); goTo(0); }
    else if (k === "End") { e.preventDefault(); goTo(viewCount() - 1); }
  });

  /* ---------- open card ---------- */
  var dialog = $("card-dialog"), stage = $("card-stage"), tiltEl = $("tilt"), flipEl = $("flip");
  var openCardData = null, opener = null, flipped = false, scrollY = 0;
  var shadow = el("div", "card-shadow"); stage.insertBefore(shadow, tiltEl);

  function face(c, which) {
    var f = el("div", "face " + which);
    if (which === "front") {
      f.appendChild(art(c, true));
    } else {
      var a = el("div", "art");
      if (c.back) {
        var img = image(c.back, altText(c, true));
        img.addEventListener("error", function () { a.replaceChild(phBack(c), img); });
        a.appendChild(img);
      } else a.appendChild(phBack(c));
      f.appendChild(a);
    }
    f.appendChild(el("div", "sleeve"));
    f.appendChild(fxLayers(c.fav));
    return f;
  }
  function phBack(c) {
    var b = el("div", "ph-back");
    b.setAttribute("role", "img");
    b.setAttribute("aria-label", "Back not photographed yet");
    b.appendChild(el("span", "ph-back-star", "★")).setAttribute("aria-hidden", "true");
    var l = b.appendChild(el("span", "ph-back-lines"));
    [c.group, c.era, c.version].forEach(function (s, i) { if (s) { if (i) l.appendChild(el("br")); l.appendChild(doc.createTextNode(s)); } });
    b.appendChild(el("span", "ph-back-foot", "back not photographed yet"));
    return b;
  }
  function fillMeta(c) {
    $("card-title").textContent = c.member;
    var sub = [c.group, c.era, typeWords(c)];
    if (c.status !== "owned") sub.push(STATUS[c.status]);
    $("card-sub").textContent = sub.join(" · ");
    var dl = $("card-dl"); dl.textContent = "";
    [["version", c.version], [c.type === "pob" || c.type === "luckydraw" ? "from" : "shop", c.shop],
      ["copies", c.copies > 1 ? String(c.copies) : ""], ["condition", CONDITION[c.condition]], ["note", c.note]]
      .forEach(function (r) { if (r[1]) { dl.appendChild(el("dt", null, r[0])); dl.appendChild(el("dd", null, r[1])); } });
  }

  function openCard(c, from) {
    if (busy || dialog.open) return;
    openCardData = c; opener = from || doc.activeElement; flipped = false;
    flipEl.textContent = "";
    flipEl.style.transition = "none";
    flipEl.style.setProperty("--flip", "0deg");
    flipEl.appendChild(face(c, "front"));
    flipEl.appendChild(face(c, "back"));
    var old = tiltEl.querySelector(".toploader"); if (old) old.remove();
    if (c.fav) {
      var tl = el("div", "toploader"); tl.setAttribute("aria-hidden", "true");
      var beads = tl.appendChild(el("div", "beads"));
      beads.appendChild(el("i", "bead")); beads.appendChild(el("i", "tl-bow")); beads.appendChild(el("i", "bead")); beads.appendChild(el("i", "bead"));
      tiltEl.appendChild(tl);
    }
    setFaces(false);
    fillMeta(c);
    var canFlip = c.status !== "wishlist";
    $("btn-flip").hidden = !canFlip;
    $("btn-flip").textContent = "flip";
    $("gyro-note").textContent = "";
    $("btn-gyro").hidden = !gyroCapable();
    $("btn-gyro").setAttribute("aria-pressed", String(gyroOn));
    resetTilt();
    scrollY = window.scrollY;
    dialog.showModal();
    doc.body.classList.add("card-open");
    doc.body.style.position = "fixed"; doc.body.style.top = -scrollY + "px"; doc.body.style.width = "100%";
    (canFlip ? $("btn-flip") : $("btn-close")).focus();
    if (gyroOn) startGyro();
    var src = opener && opener.querySelector && opener.querySelector(".pocket-card, .art");
    if (opener && opener.classList.contains("pocket")) opener.classList.add("is-out");
    if (!RM.matches && src && stage.animate) {
      var a = src.getBoundingClientRect(), b = stage.getBoundingClientRect();
      var sx = a.width / b.width, sy = a.height / b.height;
      stage.animate([
        { transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + sx + "," + sy + ") rotateX(8deg)", transformOrigin: "0 0" },
        { transform: "none", transformOrigin: "0 0" }
      ], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
      $("card-meta").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 200, fill: "backwards" });
    }
    requestAnimationFrame(function () { flipEl.style.transition = ""; });
  }
  function setFaces(back) {
    var f = flipEl.children;
    if (f[0]) f[0].style.visibility = back ? "hidden" : "";
    if (f[1]) f[1].style.visibility = back ? "" : "hidden";
  }

  var closing = false, closeToken = 0;
  function closeCard() {
    if (!dialog.open || closing) return;
    closing = true;
    var target = opener && opener.isConnected && opener.querySelector && opener.querySelector(".pocket-card, .art");
    var token = ++closeToken;
    var done = function () { if (token === closeToken && dialog.open) dialog.close(); closing = false; };
    if (RM.matches || !stage.animate) return done();
    stopTilt();
    var b = stage.getBoundingClientRect(), anim;
    if (target && !flipped) {
      var a = target.getBoundingClientRect();
      anim = stage.animate([{ transform: "none", transformOrigin: "0 0" }, {
        transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + a.width / b.width + "," + a.height / b.height + ")", transformOrigin: "0 0" }],
      { duration: 340, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    } else {
      anim = stage.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }], { duration: 200, fill: "forwards" });
    }
    anim.onfinish = function () { done(); anim.cancel(); };
  }
  function onClosed() {
    stopTilt(); stopGyro();
    closing = false; closeToken++;
    stage.getAnimations && stage.getAnimations().forEach(function (a) { a.cancel(); });
    doc.body.classList.remove("card-open");
    doc.body.style.position = ""; doc.body.style.top = ""; doc.body.style.width = "";
    window.scrollTo(0, scrollY);
    var out = binder.querySelector(".pocket.is-out"); if (out) out.classList.remove("is-out");
    var back = opener && opener.isConnected ? opener : (openCardData && focusPocket(openCardData.key));
    if (back && back.focus) back.focus({ preventScroll: true });
    openCardData = null;
  }
  dialog.addEventListener("close", onClosed);
  dialog.addEventListener("cancel", function (e) { e.preventDefault(); closeCard(); });
  dialog.addEventListener("keydown", function (e) {
    trapTab(e, dialog);
  });
  dialog.addEventListener("click", function (e) {
    if (e.timeStamp - lastDrag < 400) return; // a tilt drag that ended off the card is not a backdrop tap
    if (e.target === dialog || e.target.classList.contains("dialog-inner")) closeCard();
  });
  $("btn-close").addEventListener("click", closeCard);
  $("x-btn").addEventListener("click", closeCard);
  $("btn-flip").addEventListener("click", flipCard);

  function flipCard() {
    if (!openCardData || openCardData.status === "wishlist") return;
    flipped = !flipped;
    var f = flipEl.children;
    f[0].style.visibility = ""; f[1].style.visibility = "";
    flipEl.style.setProperty("--flip", flipped ? "180deg" : "0deg");
    var btn = $("btn-flip");
    setTimeout(function () { btn.textContent = flipped ? "flip back" : "flip"; }, RM.matches ? 0 : 300);
    setTimeout(function () { if (dialog.open) setFaces(flipped); }, RM.matches ? 0 : 620);
  }

  /* ---------- tilt ---------- */
  var lastDrag = -1e9, target = { rx: 0, ry: 0 }, cur = { rx: 0, ry: 0 }, tiltRaf = 0, touchDown = null, stageRect = null, pressed = false;
  function resetTilt() {
    target.rx = target.ry = cur.rx = cur.ry = 0; pressed = false;
    ["--rx", "--ry", "--mx", "--my", "--t", "--rx-n", "--ry-n", "--ts"].forEach(function (k) { tiltEl.style.removeProperty(k); stage.style.removeProperty(k); });
  }
  function kick() { if (!tiltRaf && !RM.matches) tiltRaf = requestAnimationFrame(tiltFrame); }
  function tiltFrame() {
    tiltRaf = 0;
    cur.rx += (target.rx - cur.rx) * SMOOTH;
    cur.ry += (target.ry - cur.ry) * SMOOTH;
    var s = stage.style, ts = tiltEl.style;
    ts.setProperty("--rx", cur.rx.toFixed(2) + "deg");
    ts.setProperty("--ry", cur.ry.toFixed(2) + "deg");
    ts.setProperty("--ts", pressed ? "1.02" : "1");
    s.setProperty("--mx", (50 + cur.ry / TILT_MAX * 50).toFixed(1));
    s.setProperty("--my", (50 - cur.rx / TILT_MAX * 50).toFixed(1));
    s.setProperty("--t", Math.min(1, Math.hypot(cur.rx, cur.ry) / TILT_MAX).toFixed(3));
    s.setProperty("--rx-n", (cur.rx / TILT_MAX).toFixed(3));
    s.setProperty("--ry-n", (cur.ry / TILT_MAX).toFixed(3));
    if (Math.abs(target.rx - cur.rx) + Math.abs(target.ry - cur.ry) > 0.02) tiltRaf = requestAnimationFrame(tiltFrame);
  }
  function stopTilt() { if (tiltRaf) cancelAnimationFrame(tiltRaf); tiltRaf = 0; }
  stage.addEventListener("pointerdown", function (e) {
    stageRect = stage.getBoundingClientRect();
    touchDown = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false, id: e.pointerId };
    if (e.pointerType !== "mouse") pressed = true;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* optional */ }
  });
  stage.addEventListener("pointermove", function (e) {
    if (RM.matches) return;
    if (!stageRect) stageRect = stage.getBoundingClientRect();
    var r = stageRect;
    if (touchDown && Math.hypot(e.clientX - touchDown.x, e.clientY - touchDown.y) > CLICK_SLOP) { touchDown.moved = true; lastDrag = e.timeStamp; }
    if (e.pointerType === "mouse") {
      target.ry = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * TILT_MAX;
      target.rx = -clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * TILT_MAX;
    } else if (touchDown) {
      target.ry = clamp((e.clientX - touchDown.x) / (r.width / 2), -1, 1) * TILT_MAX;
      target.rx = -clamp((e.clientY - touchDown.y) / (r.height / 2), -1, 1) * TILT_MAX;
    } else return;
    kick();
  });
  function stageUp(e) {
    var tap = touchDown && !touchDown.moved && e.type === "pointerup" && e.timeStamp - touchDown.t < 300;
    touchDown = null; pressed = false;
    if (e.pointerType !== "mouse") { target.rx = target.ry = 0; kick(); }
    if (tap) flipCard();
  }
  stage.addEventListener("pointerup", stageUp);
  stage.addEventListener("pointercancel", stageUp);
  stage.addEventListener("pointerleave", function (e) {
    if (e.pointerType === "mouse") { target.rx = target.ry = 0; stageRect = null; kick(); }
  });

  /* ---------- gyro ---------- */
  var gyroOn = false, lastG = null, base = null, gyroSeen = false, gyroTimer = 0;
  function gyroCapable() {
    return "DeviceOrientationEvent" in window && window.isSecureContext && mq("(pointer: coarse)").matches && !RM.matches;
  }
  function onOrient(e) {
    if (e.beta == null || e.gamma == null || touchDown) return;
    gyroSeen = true;
    if (!base) base = { b: e.beta, g: e.gamma };
    var wrap = function (d) { return ((d + 540) % 360) - 180; };
    var db = wrap(e.beta - base.b), dg = wrap(e.gamma - base.g);
    if (lastG !== null && Math.abs(dg - lastG) > 45) { lastG = dg; return; } // gamma flips near upright
    lastG = dg;
    var ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    var r = ang * Math.PI / 180, x = dg * Math.cos(r) + db * Math.sin(r), y = db * Math.cos(r) - dg * Math.sin(r);
    target.ry = clamp(x / 20, -1, 1) * TILT_MAX;
    target.rx = clamp(-y / 20, -1, 1) * TILT_MAX;
    kick();
  }
  function startGyro() {
    base = null; gyroSeen = false; lastG = null;
    window.addEventListener("deviceorientation", onOrient);
    clearTimeout(gyroTimer);
    gyroTimer = setTimeout(function () { if (!gyroSeen) gyroFail(); }, 1000);
  }
  function stopGyro() { window.removeEventListener("deviceorientation", onOrient); clearTimeout(gyroTimer); }
  function gyroFail() {
    stopGyro(); gyroOn = false;
    $("btn-gyro").hidden = true;
    $("gyro-note").textContent = "drag to tilt instead";
  }
  $("btn-gyro").addEventListener("click", function () {
    if (gyroOn) { gyroOn = false; stopGyro(); target.rx = target.ry = 0; kick(); $("btn-gyro").setAttribute("aria-pressed", "false"); return; }
    var D = window.DeviceOrientationEvent;
    var go = function () { gyroOn = true; $("btn-gyro").setAttribute("aria-pressed", "true"); startGyro(); };
    if (D && typeof D.requestPermission === "function") {
      D.requestPermission().then(function (r) { if (r === "granted") go(); else gyroFail(); }, gyroFail);
    } else go();
  });

  onMq(RM, function () { if (RM.matches) { stopTilt(); stopGyro(); resetTilt(); leaveHover(); } });

  /* ---------- wishlist ---------- */
  var wlGrid = $("wishlist-grid");
  function renderWishlist() {
    wlGrid.textContent = "";
    var items = cards.filter(function (c) { return c.status === "wishlist"; });
    $("copy-wrap").hidden = !items.length;
    $("copy-note").hidden = location.protocol !== "file:";
    if (!items.length) {
      var w = wlGrid.appendChild(el("div", "wl-empty"));
      var n = w.appendChild(el("div", "note-card"));
      n.appendChild(el("p", null, "nothing on the list right now. all caught up, for now."));
      return;
    }
    var section = null, key = "";
    items.forEach(function (c) {
      if (c.group + "|" + c.era !== key) {
        key = c.group + "|" + c.era;
        section = wlGrid.appendChild(el("section", "wl-section"));
        section.appendChild(el("h2", "wl-head", c.group + " · " + c.era));
        section = section.appendChild(el("ul", "wl-grid"));
      }
      var li = section.appendChild(el("li", "wl-item"));
      var b = li.appendChild(el("button", "wl-card"));
      b.type = "button";
      b.appendChild(art(c, true));
      b.appendChild(el("div", "sleeve"));
      b.setAttribute("aria-label", altText(c));
      b.addEventListener("click", function () { openCard(c, b); });
      var cap = li.appendChild(el("div", "wl-cap"));
      if (c.front) cap.appendChild(el("b", null, c.member));
      cap.appendChild(el("span", null, familyWords(c)));
    });
  }

  // what a parent or aunt needs to know to find the card
  function familyWords(c) {
    var w = {
      album: "comes inside the " + c.era + " album, at random" + (c.version ? " · " + c.version : ""),
      pob: "pre-order gift from " + (c.shop || "a shop"),
      luckydraw: "from a " + (c.shop || "shop") + " event",
      season: "comes with the " + c.era + " season's greetings",
      fanclub: "comes with fan club membership"
    }[c.type];
    return w || (/fansign|broadcast|concert/.test(c.type) ? "event card, not sold in shops" : c.era);
  }
  var toastTimer = 0;
  function toast(s) {
    var t = $("toast");
    t.textContent = s; t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 2400);
  }
  function legacyCopy(text) {
    var t = el("textarea", "visually-hidden");
    t.value = text; t.readOnly = true;
    doc.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }
  $("copy-btn").addEventListener("click", function () {
    var text = location.href.split("#")[0] + "#" + hashFor("wishlist", true);
    var good = function () { toast("link copied. send it to whoever asked."); };
    var bad = function () { toast("couldn't copy. long-press the address bar instead."); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(good, function () { if (legacyCopy(text)) good(); else bad(); });
    } else if (legacyCopy(text)) good(); else bad();
  });

  /* ---------- routes ---------- */
  var savedView = null;
  function showRoute(moveFocus) {
    var wl = state.route === "wishlist", al = state.route === "album", gr = state.route === "groups", bd = !wl && !al && !gr;
    if (!bd && savedView === null && !$("binder-layout").hidden) savedView = view;
    if (dialog.open) closeCard();
    closeSheet();
    $("binder-layout").hidden = !bd;
    $("wishlist").hidden = !wl;
    $("album").hidden = !al;
    $("groups").hidden = !gr;
    $("nav-groups").hidden = !bd;
    $("nav-wishlist").hidden = !bd;
    $("nav-album").hidden = !bd;
    $("nav-binder").hidden = bd;
    buildFilters();
    doc.body.classList.toggle("on-cover", false);
    window.scrollTo(0, 0);
    if (!bd) $("nav-binder").href = "#" + hashFor("binder", true);
    if (wl) { renderWishlist(); mood(cards.filter(function (c) { return c.status === "wishlist"; })[0] || cards[0]); if (moveFocus) $("wishlist").focus({ preventScroll: true }); }
    else if (al) { if (API.onAlbumShow) API.onAlbumShow(); if (moveFocus) $("album").focus({ preventScroll: true }); }
    else if (gr) { mood(cards[0]); if (API.onGroupsShow) API.onGroupsShow(); if (moveFocus) $("groups").focus({ preventScroll: true }); }
    else {
      if (savedView !== null) { view = savedView; savedView = null; repaginate(null, true); }
      else repaginate(null, false, activeCount() > 0);
      if (moveFocus) $("binder-main").focus({ preventScroll: true });
    }
  }

  // what album.js and groups.js need
  var API = window.BINDER = {
    cards: cards, altText: altText, openCard: openCard, concept: concept, paint: paint, mood: mood, svg: { star: STAR_SVG, heart: HEART_SVG, spark: SPARK_SVG },
    pocketCard: function (c) {
      var d = el("div", "album-face");
      d.appendChild(art(c, false)); d.appendChild(el("div", "sleeve")); d.appendChild(fxLayers(c.fav));
      return d;
    }
  };
  parseHash();
  showRoute(false);
})();
