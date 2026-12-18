/* album opening (#album). a replay of a pull: a random card she already
   owns slides out of a sealed album. no counters, no currency, no odds.
   needs app.js first (it exposes window.BINDER). */
(function () {
  "use strict";
  var B = window.BINDER;
  if (!B) return;
  // app.js has already shown the route by the time this runs
  setTimeout(function () { if (!document.getElementById("album").hidden) reset(); }, 0);
  var doc = document, $ = function (id) { return doc.getElementById(id); };
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)");
  var box = $("album-box"), stage = $("album-stage"), slot = $("album-card"), reveal = $("album-reveal");
  var btnOpen = $("album-open"), btnAgain = $("album-again");
  var last = null, pick = null, running = false, run = 0;

  function pool() { return B.cards.filter(function (c) { return c.status !== "wishlist"; }); }
  function choose() {
    var p = pool();
    if (!p.length) return null;
    var c;
    do { c = p[Math.floor(Math.random() * p.length)]; } while (p.length > 1 && c === last);
    return (last = c);
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, RM.matches ? 0 : ms); }); }

  function reset() {
    run++; // cancels any opening still in flight
    running = false; pick = null;
    stage.className = "album-stage";
    slot.textContent = ""; reveal.textContent = "";
    btnOpen.hidden = false; btnAgain.hidden = true;
    var none = !pool().length;
    btnOpen.disabled = none;
    $("album-empty").hidden = !none;
  }
  function open() {
    if (running || btnOpen.disabled) return;
    running = true;
    pick = choose();
    var card = B.pocketCard(pick);
    slot.textContent = ""; slot.appendChild(card);
    slot.setAttribute("aria-label", B.altText(pick) + " Open it large.");
    btnOpen.hidden = true;
    stage.classList.add("is-shaking");
    var my = ++run;
    // each step checks it is still the current run and the album is showing
    function step(fn) { return function () { if (my !== run || $("album").hidden) throw 0; return fn(); }; }
    wait(520).then(step(function () {
      stage.classList.remove("is-shaking"); stage.classList.add("is-open");
      return wait(380);
    })).then(step(function () {
      stage.classList.add("is-out");
      return wait(560);
    })).then(step(function () {
      stage.classList.add("is-flash");
      reveal.textContent = "out slides " + pick.member + " · " + pick.era;
      btnAgain.hidden = false;
      running = false;
      btnAgain.focus({ preventScroll: true });
    })).catch(function () {});
  }
  btnOpen.addEventListener("click", open);
  box.addEventListener("click", function () { if (!stage.classList.contains("is-open")) open(); });
  btnAgain.addEventListener("click", function () { reset(); requestAnimationFrame(open); });
  slot.addEventListener("click", function () { if (pick && stage.classList.contains("is-out")) B.openCard(pick, slot); });
  B.onAlbumShow = reset;
})();
