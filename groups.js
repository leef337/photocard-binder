/* groups (#groups). full lineups from Wikidata, with what she has of each
   member and how far each era's set is. needs app.js first (window.BINDER).

   the one place the site talks to another website: www.wikidata.org,
   only when #groups is opened, only for groups not already saved on
   this device. results are saved (localStorage) and reused, so each
   group is fetched once. no referrer is sent (see index.html), so
   Wikidata never sees this site's address. if Wikidata can't be
   reached, the page is built from the cards alone. */
(function () {
  "use strict";
  var B = window.BINDER;
  if (!B) return;
  var doc = document, $ = function (id) { return doc.getElementById(id); };
  var API = "https://www.wikidata.org/w/api.php?format=json&origin=*&";
  var KEY = "binder-groups-v1";
  var cards = B.cards;
  var OVR = {};
  if (window.GROUPS && typeof window.GROUPS === "object") Object.keys(window.GROUPS).forEach(function (k) { OVR[norm(k)] = window.GROUPS[k] || {}; });

  function norm(s) { return String(s || "").toLowerCase().replace(/[\s\-_.'’·]+/g, ""); }
  function words(s) { return String(s || "").toLowerCase().split(/[\s,()]+/).map(norm).filter(Boolean); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function uniq(list) { var seen = {}; return list.filter(function (v) { return seen[v] ? false : (seen[v] = 1); }); }

  /* ---------- saved results ---------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* private mode: fetch again next time */ } }
  var db = load();

  /* ---------- Wikidata ---------- */
  // one retry after 4 s: Wikidata answers "too many requests" without CORS headers,
  // so the browser only sees a failed fetch and can't read how long to wait
  function api(params) {
    return api1(params).catch(function () { return pause(4000).then(function () { return api1(params); }); });
  }
  function api1(params) {
    var q = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    return fetch(API + q, { signal: ctl && ctl.signal, credentials: "omit", referrerPolicy: "no-referrer" })
      .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (j) { if (j.error) throw new Error(j.error.info || "api error"); return j; });
  }
  function pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function claim(s) { return s && s.mainsnak && s.mainsnak.datavalue && s.mainsnak.datavalue.value; }
  function byRank(list) {
    return (list || []).filter(function (s) { return s.rank !== "deprecated"; })
      .sort(function (a, b) { return (b.rank === "preferred") - (a.rank === "preferred"); });
  }
  function enLabel(e) { return e && e.labels && e.labels.en ? e.labels.en.value : ""; }
  function enAliases(e) { return e && e.aliases && e.aliases.en ? e.aliases.en.map(function (a) { return a.value; }) : []; }
  // "Im Nayeon" with alias "nayeon" shows as "Nayeon", the name fans use
  function stageName(label, aliases) {
    var w = words(label.replace(/-/g, ""));
    for (var i = 0; i < aliases.length; i++) {
      var a = aliases[i].trim();
      if (a && !/\s/.test(a) && w.indexOf(norm(a)) >= 0 && w.length > 1) return a.charAt(0).toUpperCase() + a.slice(1);
    }
    return label;
  }

  function findGroup(name) {
    return api({ action: "wbsearchentities", search: name, language: "en", uselang: "en", type: "item", limit: 10 })
      .then(function (j) {
        var hits = (j.search || []).filter(function (s) {
          var same = norm(s.label) === norm(name) || (s.match && norm(s.match.text) === norm(name));
          return same && /\b(group|band|duo|trio|unit)\b/i.test(s.description || "");
        });
        hits.sort(function (a, b) { return /korea|k-pop/i.test(b.description) - /korea|k-pop/i.test(a.description); });
        return hits.length ? hits[0].id : null;
      });
  }

  function fetchGroup(name) {
    var o = OVR[norm(name)] || {};
    if (o.wikidata === false) return Promise.resolve({ none: true });
    var qid;
    return (o.wikidata ? Promise.resolve(o.wikidata) : findGroup(name)).then(function (id) {
      if (!id) return { none: true };
      qid = id;
      return pause(250).then(function () { return api({ action: "wbgetentities", ids: qid, props: "labels|claims", languages: "en" }); })
        .then(function (j) {
          var g = j.entities && j.entities[qid];
          if (!g || !g.claims) return { none: true };
          var members = byRank(g.claims.P527).map(function (s) {
            var v = claim(s);
            return v && v.id ? { id: v.id, former: !!(s.qualifiers && s.qualifiers.P582) } : null;
          }).filter(Boolean);
          var labels = byRank(g.claims.P264).map(function (s) { var v = claim(s); return v && v.id; }).filter(Boolean);
          var start = claim(byRank(g.claims.P2031)[0]) || claim(byRank(g.claims.P571)[0]);
          var debut = start && start.time ? +start.time.slice(1, 5) : null;
          var out = { qid: qid, name: enLabel(g), debut: debut || null, label: "", members: [] };
          var ids = uniq(members.map(function (m) { return m.id; }).concat(labels.slice(0, 1)));
          if (!ids.length) return out;
          return pause(250).then(function () {
            return api({ action: "wbgetentities", ids: ids.slice(0, 50).join("|"), props: "labels|aliases|claims", languages: "en" });
          }).then(function (k) {
            var ents = k.entities || {};
            out.label = labels[0] ? enLabel(ents[labels[0]]) : "";
            members.forEach(function (m) {
              var e = ents[m.id];
              if (!e) return;
              // people only: a group's parts can also be sub-units
              var human = byRank(e.claims && e.claims.P31).some(function (s) { var v = claim(s); return v && v.id === "Q5"; });
              if (!human) return;
              var label = enLabel(e), aliases = enAliases(e);
              if (!label) return;
              out.members.push({ name: stageName(label, aliases), names: [label].concat(aliases), former: m.former });
            });
            return out;
          });
        });
    });
  }

  /* ---------- building the page ---------- */
  function groupsInCards() {
    var order = [], by = {};
    cards.forEach(function (c) {
      if (!by[c.group]) { by[c.group] = []; order.push(c.group); }
      by[c.group].push(c);
    });
    return order.map(function (g) { return { name: g, cards: by[g] }; });
  }

  // match the names she typed to the Wikidata lineup: exact names first, then a unique word ("Mina" in "Mina Myoi")
  function matchMember(typed, members) {
    var t = norm(typed);
    for (var i = 0; i < members.length; i++) if (members[i].names.some(function (n) { return norm(n) === t; })) return members[i];
    var hits = members.filter(function (m) { return m.names.some(function (n) { return words(n.replace(/-/g, "")).indexOf(t) >= 0; }); });
    return hits.length === 1 ? hits[0] : null;
  }

  function lineupFor(g, wd) {
    var o = OVR[norm(g.name)] || {};
    var hide = (o.hide || []).map(norm);
    var typed = uniq(g.cards.map(function (c) { return c.member; }).filter(function (m) { return norm(m) !== "ot"; }));
    var list = [];
    var fromWd = !!(wd && !wd.none && wd.members && wd.members.length);
    if (fromWd) {
      wd.members.forEach(function (m) {
        if (m.names.some(function (n) { return hide.indexOf(norm(n)) >= 0; })) return;
        list.push({ name: m.name, names: m.names, former: m.former, typed: [] });
      });
    }
    typed.forEach(function (t) {
      var m = fromWd && matchMember(t, list);
      if (m) { m.typed.push(t); if (m.typed.length === 1) m.name = t; } // her spelling wins
      else list.push({ name: t, names: [t], former: false, typed: [t], extra: fromWd });
    });
    return { members: list, fromWd: fromWd };
  }

  function binderLink(group, member) {
    return "#binder?group=" + encodeURIComponent(group) + "&member=" + encodeURIComponent(member);
  }

  function renderGroup(g, wd) {
    var L = lineupFor(g, wd), sec = el("section", "grp");
    if (B.paint) B.paint(sec, B.concept(g.name, g.cards[0].era));
    var h = el("h2", "grp-name", g.name); sec.appendChild(h);
    var meta = [];
    if (L.fromWd || (wd && !wd.none)) {
      if (wd.label) meta.push(wd.label);
      if (wd.debut) meta.push("debut " + wd.debut);
    }
    var mp = el("p", "grp-meta");
    if (meta.length) mp.appendChild(doc.createTextNode(meta.join(" · ")));
    if (!L.fromWd) mp.appendChild(doc.createTextNode((meta.length ? " · " : "") + (wd && wd.none ? "lineup from your cards" : "lineup from your cards for now")));
    sec.appendChild(mp);

    function cardsOf(m, era) {
      return g.cards.filter(function (c) { return m.typed.indexOf(c.member) >= 0 && (!era || c.era === era); });
    }

    // lineup
    var current = L.members.filter(function (m) { return !m.former; }), former = L.members.filter(function (m) { return m.former; });
    function memberList(list, title) {
      var wrap = el("div", "grp-block");
      wrap.appendChild(el("h3", "grp-h", title));
      var ul = el("ul", "lineup");
      list.forEach(function (m) {
        var cs = cardsOf(m), have = cs.filter(function (c) { return c.status !== "wishlist"; }).length, iso = cs.length - have;
        var li = el("li", "mem" + (have ? " has" : ""));
        var nm = cs.length ? el("a", "mem-name", m.name) : el("span", "mem-name", m.name);
        if (cs.length) nm.href = binderLink(g.name, m.typed[0]);
        li.appendChild(nm);
        var bits = [];
        if (have) bits.push(have + " have");
        if (iso) bits.push(iso + " ISO");
        li.appendChild(el("span", "mem-count", bits.length ? bits.join(" · ") : "none yet"));
        if (m.extra) li.appendChild(el("span", "mem-note", "not in the Wikidata lineup"));
        ul.appendChild(li);
      });
      wrap.appendChild(ul);
      return wrap;
    }
    sec.appendChild(memberList(current, L.fromWd ? "lineup · " + current.length : "members in your cards · " + current.length));
    if (former.length) sec.appendChild(memberList(former, "former members"));

    // eras: how many members she has a card of
    var eras = uniq(g.cards.map(function (c) { return c.era; }));
    var eb = el("div", "grp-block");
    eb.appendChild(el("h3", "grp-h", "eras"));
    var ol = el("ul", "eras");
    eras.forEach(function (era) {
      var pool = current.concat(former.filter(function (m) { return cardsOf(m, era).length; }));
      var got = pool.filter(function (m) { return cardsOf(m, era).some(function (c) { return c.status !== "wishlist"; }); });
      var miss = pool.filter(function (m) { return got.indexOf(m) < 0; });
      var ot = g.cards.filter(function (c) { return c.era === era && norm(c.member) === "ot" && c.status !== "wishlist"; }).length;
      var li = el("li", "era");
      if (B.paint) B.paint(li, B.concept(g.name, era));
      var top = el("div", "era-top");
      top.appendChild(el("b", "era-name", era));
      top.appendChild(el("span", "era-count", got.length + " of " + pool.length));
      li.appendChild(top);
      var bar = el("div", "era-bar"); bar.setAttribute("aria-hidden", "true");
      var fill = el("i"); fill.style.width = (pool.length ? Math.round(got.length / pool.length * 100) : 0) + "%"; bar.appendChild(fill);
      li.appendChild(bar);
      var line;
      if (!pool.length) line = "";
      else if (!miss.length) line = "";
      else line = "missing: " + miss.map(function (m) {
        var wanted = cardsOf(m, era).some(function (c) { return c.status === "wishlist"; });
        return m.name + (wanted ? " (ISO)" : "");
      }).join(", ");
      if (ot) line += (line ? " · " : "") + "plus " + ot + " OT";
      if (pool.length && !miss.length) {
        var full = el("p", "era-miss");
        var pill = full.appendChild(el("span", "era-full"));
        pill.innerHTML = B.svg ? B.svg.spark : "";
        pill.appendChild(doc.createTextNode("full set"));
        if (line) full.appendChild(doc.createTextNode(" " + line));
        li.appendChild(full);
      } else if (line) li.appendChild(el("p", "era-miss", line));
      ol.appendChild(li);
    });
    eb.appendChild(ol);
    sec.appendChild(eb);
    return sec;
  }

  var status = "", fetching = null;
  function render() {
    var list = $("groups-list");
    list.textContent = "";
    var gs = groupsInCards();
    if (!gs.length) list.appendChild(el("p", "groups-empty", "no cards yet, so no groups yet."));
    gs.forEach(function (g) { list.appendChild(renderGroup(g, db[g.name])); });
    var src = $("groups-src");
    src.textContent = "";
    var dates = gs.map(function (g) { return db[g.name] && !db[g.name].none && db[g.name].t; }).filter(Boolean);
    if (status) src.appendChild(doc.createTextNode(status + " "));
    else if (dates.length) {
      var d = new Date(Math.min.apply(null, dates));
      src.appendChild(doc.createTextNode("lineups, labels and debut years from Wikidata, saved on this device " +
        d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toLowerCase() + ". "));
    }
    if (gs.length && !fetching) {
      var again = el("button", "btn btn-text", "check again");
      again.type = "button";
      again.addEventListener("click", function () { gs.forEach(function (g) { delete db[g.name]; }); save(db); refresh(true); });
      src.appendChild(again);
    }
  }

  // fetch each group not saved yet, one at a time; stop at the first failure
  function refresh(focusList) {
    var todo = groupsInCards().filter(function (g) { return !db[g.name]; });
    if (!todo.length || fetching) { render(); return; }
    status = "looking up lineups on Wikidata…";
    var chain = Promise.resolve(), failed = false;
    todo.forEach(function (g) {
      chain = chain.then(function () {
        if (failed) return;
        return fetchGroup(g.name).then(function (r) {
          r.t = Date.now(); db[g.name] = r; save(db);
        }, function () { failed = true; });
      });
    });
    fetching = chain.then(function () {
      fetching = null;
      status = failed ? "couldn't reach Wikidata just now, so some lineups come from your cards. it tries again next time." : "";
      if (!$("groups").hidden) { render(); if (focusList) $("groups").focus({ preventScroll: true }); }
    });
    render(); // shows the "looking up" line while it works
  }

  B.onGroupsShow = function () { refresh(false); };
  // app.js has already shown the route by the time this runs
  setTimeout(function () { if (!$("groups").hidden) refresh(false); }, 0);
})();
