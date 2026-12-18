/* add a card (add.html). a helper, not a backend: it saves nothing.
   it crops and shrinks photos in the browser, names them after the
   card's number, and writes the line to paste into cards.js. */
(function () {
  "use strict";
  var doc = document, $ = function (id) { return doc.getElementById(id); };
  var CARDS = Array.isArray(window.CARDS) ? window.CARDS : [];
  var SITE = window.SITE || {};
  var OUT_W = 660, OUT_H = 1020; // 55:85, sharp on phones, about 100 to 200 KB as jpg

  // accent colour, same as the binder
  var probe = doc.createElement("i"); probe.style.color = SITE.accent || "";
  if (probe.style.color) doc.documentElement.style.setProperty("--accent", SITE.accent);

  function str(v) { return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : ""; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------- suggestions and the next number ---------- */
  function fill(id, key) {
    var seen = {}, dl = $(id);
    CARDS.forEach(function (c) {
      var v = c && str(c[key]);
      if (v && !seen[v]) { seen[v] = 1; var o = doc.createElement("option"); o.value = v; dl.appendChild(o); }
    });
  }
  fill("dl-member", "member"); fill("dl-group", "group"); fill("dl-era", "era"); fill("dl-shop", "shop");

  var used = {};
  CARDS.forEach(function (c) { if (c) used[str(c.id)] = 1; });
  function nextId() {
    // the page only sees the saved cards.js, so remember numbers handed out here
    var top = 0;
    Object.keys(used).forEach(function (k) { if (/^\d+$/.test(k)) top = Math.max(top, +k); });
    top = Math.max(top, +(store("binder-add-last") || 0));
    return ("00" + (top + 1)).slice(-3);
  }
  $("f-id").value = nextId();

  /* ---------- photo cropper ---------- */
  function cropper(root) {
    var label = root.getAttribute("data-label");
    var st = { img: null, rot: 0, z: 1, px: 0, py: 0 };
    root.innerHTML =
      '<span class="crop-label">' + label + '</span>' +
      '<div class="crop-frame" tabindex="-1"><canvas></canvas>' +
      '<label class="crop-pick btn btn-ghost"><input type="file" accept="image/*" class="visually-hidden"><span>add ' + label + ' photo</span></label></div>' +
      '<div class="crop-tools" hidden>' +
      '<label class="zoom"><span class="visually-hidden">zoom ' + label + '</span><input type="range" min="1" max="3" step="0.01" value="1"></label>' +
      '<button type="button" class="btn btn-ghost" data-a="rot" aria-label="turn ' + label + ' photo">turn</button>' +
      '<button type="button" class="btn btn-ghost" data-a="del" aria-label="remove ' + label + ' photo">remove</button></div>';
    var frame = root.querySelector(".crop-frame"), cv = root.querySelector("canvas"), ctx = cv.getContext("2d");
    var file = root.querySelector("input[type=file]"), pick = root.querySelector(".crop-pick");
    var tools = root.querySelector(".crop-tools"), zoom = root.querySelector("input[type=range]");

    function dims() { var o = st.rot % 2; return { w: o ? st.img.height : st.img.width, h: o ? st.img.width : st.img.height }; }
    function clampPan() {
      var d = dims(), s = Math.max(OUT_W / d.w, OUT_H / d.h) * st.z;
      var mx = Math.max(0, (d.w * s - OUT_W) / 2 / OUT_W), my = Math.max(0, (d.h * s - OUT_H) / 2 / OUT_H);
      st.px = Math.max(-mx, Math.min(mx, st.px)); st.py = Math.max(-my, Math.min(my, st.py));
    }
    function draw(c, W, H) {
      var d = dims(), s = Math.max(W / d.w, H / d.h) * st.z;
      c.save();
      c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
      c.translate(W / 2 + st.px * W, H / 2 + st.py * H);
      c.rotate(st.rot * Math.PI / 2);
      c.imageSmoothingQuality = "high";
      c.drawImage(st.img, -st.img.width * s / 2, -st.img.height * s / 2, st.img.width * s, st.img.height * s);
      c.restore();
    }
    function paint() {
      if (!st.img) return;
      var r = frame.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      draw(ctx, W, H);
    }
    function clear() {
      st.img = null; file.value = ""; cv.width = cv.width; // wipes the canvas
      root.classList.remove("has-photo"); tools.hidden = true; pick.hidden = false;
    }
    file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        // work from a copy no bigger than 2000 px, so dragging stays smooth
        var k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
        var src = doc.createElement("canvas");
        src.width = Math.round(im.naturalWidth * k); src.height = Math.round(im.naturalHeight * k);
        src.getContext("2d").drawImage(im, 0, 0, src.width, src.height);
        URL.revokeObjectURL(url);
        st = { img: src, rot: 0, z: 1, px: 0, py: 0 }; zoom.value = 1;
        root.classList.add("has-photo"); tools.hidden = false; pick.hidden = true;
        frame.tabIndex = 0; frame.setAttribute("aria-label", label + " photo. arrow keys move it.");
        paint(); frame.focus({ preventScroll: true });
      };
      im.onerror = function () {
        URL.revokeObjectURL(url); clear();
        showErr("couldn't open that photo. try a jpg or png. on a computer, iphone photos (heic) may need saving as jpg first.");
      };
      im.src = url;
    });
    zoom.addEventListener("input", function () { st.z = +zoom.value; clampPan(); paint(); });
    tools.addEventListener("click", function (e) {
      var a = e.target.closest("[data-a]"); if (!a) return;
      if (a.getAttribute("data-a") === "rot") { st.rot = (st.rot + 1) % 4; st.px = st.py = 0; clampPan(); paint(); }
      else { clear(); pick.querySelector("input").focus(); }
    });
    // drag to move
    var drag = null;
    frame.addEventListener("pointerdown", function (e) {
      if (!st.img) return;
      drag = { x: e.clientX, y: e.clientY, px: st.px, py: st.py, r: frame.getBoundingClientRect() };
      frame.setPointerCapture(e.pointerId);
    });
    frame.addEventListener("pointermove", function (e) {
      if (!drag) return;
      st.px = drag.px + (e.clientX - drag.x) / drag.r.width;
      st.py = drag.py + (e.clientY - drag.y) / drag.r.height;
      clampPan(); paint();
    });
    function end() { drag = null; }
    frame.addEventListener("pointerup", end); frame.addEventListener("pointercancel", end);
    frame.addEventListener("keydown", function (e) {
      var k = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[e.key];
      if (!k || !st.img) return;
      e.preventDefault(); st.px += k[0]; st.py += k[1]; clampPan(); paint();
    });
    window.addEventListener("resize", paint);

    return {
      has: function () { return !!st.img; },
      blob: function () {
        return new Promise(function (res) {
          var c = doc.createElement("canvas"); c.width = OUT_W; c.height = OUT_H;
          draw(c.getContext("2d"), OUT_W, OUT_H);
          c.toBlob(res, "image/jpeg", 0.85);
        });
      },
      clear: clear
    };
  }
  var front = cropper($("crop-front")), back = cropper($("crop-back"));

  /* ---------- the line ---------- */
  function q(v) { return JSON.stringify(v); }
  function val(id) { return str($(id).value); }
  function showErr(t) { var e = $("err"); e.textContent = t; e.hidden = !t; }

  function build() {
    var id = val("f-id"), member = val("f-member"), group = val("f-group"), era = val("f-era");
    var missing = [];
    if (!member) missing.push("member"); if (!group) missing.push("group"); if (!era) missing.push("era");
    if (missing.length) { showErr("still needed: " + missing.join(", ") + "."); $("f-" + missing[0]).focus(); return null; }
    if (!/^\d{3}$/.test(id)) { $("f-id").closest("details").open = true; showErr("the card number needs three digits, like 022."); $("f-id").focus(); return null; }
    if (used[id]) { $("f-id").closest("details").open = true; showErr("card " + id + " is already in cards.js. pick another number."); $("f-id").focus(); return null; }
    var status = doc.querySelector("input[name=status]:checked").value;
    var parts = ["id: " + q(id), "member: " + q(member), "group: " + q(group), "era: " + q(era), "status: " + q(status)];
    var type = $("f-type").value; if (type !== "album") parts.push("type: " + q(type));
    if (val("f-version")) parts.push("version: " + q(val("f-version")));
    if (val("f-shop")) parts.push("shop: " + q(val("f-shop")));
    var copies = parseInt($("f-copies").value, 10); if (copies > 1) parts.push("copies: " + Math.min(copies, 99));
    if ($("f-condition").value) parts.push("condition: " + q($("f-condition").value));
    if (val("f-got")) parts.push("got: " + q(val("f-got")));
    if (val("f-note")) parts.push("note: " + q(val("f-note")));
    if ($("f-fav").checked) parts.push("fav: true");
    if (front.has()) parts.push("photo: true");
    if (back.has()) parts.push("back: true");
    return { id: id, line: "{ " + parts.join(", ") + " },", member: member };
  }

  var urls = [];
  function saveLink(blob, name) {
    var u = URL.createObjectURL(blob); urls.push(u);
    var a = doc.createElement("a");
    a.className = "btn btn-ghost save"; a.href = u; a.download = name;
    a.textContent = "save " + name + " (" + Math.round(blob.size / 1024) + " KB)";
    return a;
  }

  // the error goes once she starts fixing it
  $("add-form").addEventListener("input", function () { if (!$("err").hidden) showErr(""); });

  $("add-form").addEventListener("submit", function (e) {
    e.preventDefault();
    showErr("");
    var r = build(); if (!r) return;
    var jobs = [front.has() ? front.blob() : null, back.has() ? back.blob() : null];
    Promise.all(jobs).then(function (b) {
      urls.forEach(URL.revokeObjectURL); urls = [];
      var saves = $("saves"); saves.textContent = "";
      if (b[0]) saves.appendChild(saveLink(b[0], "card-" + r.id + ".jpg"));
      if (b[1]) saves.appendChild(saveLink(b[1], "card-" + r.id + "-back.jpg"));
      var photos = !!(b[0] || b[1]);
      $("step-photos").hidden = !photos; $("step-upload").hidden = !photos;
      $("line").textContent = r.line;
      $("copy-note").textContent = "";
      used[r.id] = 1; store("binder-add-last", r.id);
      $("add-form").hidden = true; $("out").hidden = false;
      window.scrollTo(0, 0); $("out").focus({ preventScroll: true });
    });
  });

  $("copy-line").addEventListener("click", function () {
    var t = $("line").textContent, note = $("copy-note");
    function done() { note.textContent = "copied. paste it as the last line before ];"; }
    function fallback() {
      var ta = doc.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0"; doc.body.appendChild(ta); ta.select();
      try { doc.execCommand("copy"); done(); } catch (e) { note.textContent = "press and hold the line to copy it."; }
      doc.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fallback);
    else fallback();
  });

  $("next-card").addEventListener("click", function () {
    // keep group and era (cards usually come in batches), clear the rest
    ["f-member", "f-version", "f-note", "f-got"].forEach(function (id) { $(id).value = ""; });
    $("f-copies").value = 1; $("f-fav").checked = false; $("f-condition").value = "";
    front.clear(); back.clear();
    $("f-id").value = nextId();
    $("out").hidden = true; $("add-form").hidden = false;
    window.scrollTo(0, 0); $("f-member").focus({ preventScroll: true });
  });
})();
