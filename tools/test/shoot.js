// dev-only. renders review screenshots into screenshots/ and checks for
// console errors and requests to other domains.
//   cd tools/test && node shoot.js
// uses abstract test photos from tools/test/fixtures (no people) so the
// sleeve holo can be judged over a photo. the shipped cards/ stays empty.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const serve = require("./serve");

const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "screenshots");
const FIX = path.join(__dirname, "fixtures");
const PORT = 8124;
const SIZES = [
  { name: "390", width: 390, height: 844, mobile: true },
  { name: "360", width: 360, height: 780, mobile: true },
  { name: "1440", width: 1440, height: 900, mobile: false },
];

const base = fs.readFileSync(path.join(ROOT, "cards.js"), "utf8");
const withPhotos = base
  .replace('{ id: "001", member: "Member A"', '{ id: "001", photo: true, back: true, member: "Member A"')
  .replace('{ id: "002",', '{ id: "002", photo: true,')
  .replace('{ id: "007",', '{ id: "007", photo: true,')
  .replace('{ id: "009",', '{ id: "009", photo: true,')
  .replace('{ id: "013",', '{ id: "013", photo: true,');
const photos = {
  "/cards.js": withPhotos,
  "/cards/card-001.jpg": fs.readFileSync(path.join(FIX, "photo-1.jpg")),
  "/cards/card-001-back.jpg": fs.readFileSync(path.join(FIX, "back-1.jpg")),
  "/cards/card-002.jpg": fs.readFileSync(path.join(FIX, "photo-2.jpg")),
  "/cards/card-007.jpg": fs.readFileSync(path.join(FIX, "photo-3.jpg")),
  "/cards/card-009.jpg": fs.readFileSync(path.join(FIX, "photo-4.jpg")),
  "/cards/card-013.jpg": fs.readFileSync(path.join(FIX, "photo-2.jpg")),
};
const empty = { "/cards.js": base.replace(/window\.CARDS = \[[\s\S]*\];/, "window.CARDS = [];") };

const problems = [];
function watch(page, label) {
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(`${label}: console ${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`${label}: pageerror: ${e.message}`));
  page.on("requestfailed", (r) => problems.push(`${label}: request failed: ${r.url()}`));
  page.on("request", (r) => { const u = r.url(); if (!/^(file:|data:|http:\/\/localhost:\d+\/)/.test(u)) problems.push(`${label}: off-site request: ${u}`); });
}
const wait = (p, ms) => p.waitForTimeout(ms);
async function tiltVars(page, rx, ry, mx, my, t) {
  await page.evaluate(([rx, ry, mx, my, t]) => {
    const tl = document.getElementById("tilt").style, st = document.getElementById("card-stage").style;
    tl.setProperty("--rx", rx + "deg"); tl.setProperty("--ry", ry + "deg");
    st.setProperty("--mx", mx); st.setProperty("--my", my); st.setProperty("--t", t);
    st.setProperty("--rx-n", rx / 14); st.setProperty("--ry-n", ry / 14);
  }, [rx, ry, mx, my, t]);
  await wait(page, 120);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const servers = { photos: await serve(PORT, photos), empty: await serve(PORT + 1, empty), plain: await serve(PORT + 2) };
  const url = (which, hash) => `http://localhost:${which === "photos" ? PORT : which === "empty" ? PORT + 1 : PORT + 2}/${hash || ""}`;

  for (const s of SIZES) {
    const ctxOpts = { viewport: { width: s.width, height: s.height }, deviceScaleFactor: 2, isMobile: s.mobile, hasTouch: s.mobile };
    const ctx = await browser.newContext(ctxOpts);
    const page = await ctx.newPage();
    watch(page, s.name);
    const shot = (n) => page.screenshot({ path: path.join(OUT, `${s.name}-${n}.png`) });
    const go = async (u) => { await page.goto("about:blank"); await page.goto(u); };
    const next = () => page.click(s.mobile ? "#bar-next" : "#side-next");

    await go(url("photos"));
    await wait(page, 400);
    await shot("01-cover");
    await page.click("#bar-open");
    await wait(page, 900);
    await shot("02-binder-page");

    // open the fav card with a photo, mid-tilt and flat
    await page.click('.pocket[data-key="001"]');
    await wait(page, 700);
    await tiltVars(page, 10, -12, 18, 22, 0.95);
    await shot("03-open-tilt");
    await tiltVars(page, 0, 0, 50, 50, 0);
    await shot("04-open-flat");
    await page.click("#btn-flip");
    await wait(page, 900);
    await tiltVars(page, -6, 9, 70, 60, 0.6);
    await shot("05-back-photo");
    await page.keyboard.press("Escape");
    await wait(page, 600);

    // a card with no back photo: placeholder back
    await page.click('.pocket[data-key="002"]');
    await wait(page, 700);
    await page.click("#btn-flip");
    await wait(page, 900);
    await shot("06-back-placeholder");
    await page.keyboard.press("Escape");
    await wait(page, 600);

    // a page turn caught halfway
    await page.evaluate(() => { window.__slow = true; });
    if (s.mobile) {
      const box = await page.locator("#binder").boundingBox();
      const y = box.y + box.height * 0.5, x0 = box.x + box.width * 0.85;
      await page.mouse.move(x0, y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(x0 - i * box.width * 0.045, y); await wait(page, 16); }
      await wait(page, 60);
      await shot("07-page-turning");
      await page.mouse.up();
      await wait(page, 800);
    } else {
      const box = await page.locator("#binder").boundingBox();
      const y = box.y + box.height * 0.5, x0 = box.x + box.width * 0.9;
      await page.mouse.move(x0, y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(x0 - i * box.width * 0.025, y); await wait(page, 16); }
      await wait(page, 60);
      await shot("07-page-turning");
      await page.mouse.up();
      await wait(page, 900);
    }

    // filters in use
    await go(url("photos", "#binder"));
    await wait(page, 300);
    if (s.mobile) {
      await page.click("#bar-open"); await wait(page, 800);
      await page.click("#bar-filter"); await wait(page, 400);
    }
    await page.locator(".f-group").nth(0).locator(".chip", { hasText: "WTT" }).click();
    await wait(page, 200);
    await page.locator(".f-group").nth(1).locator(".chip", { hasText: "Group X" }).click();
    await wait(page, 400);
    await shot("08-filters-open");
    if (s.mobile) { await page.click("#filters-close"); await wait(page, 400); }
    await shot("09-filtered-page");

    // no results
    await go(url("photos", "#binder?member=Member%20B&status=wishlist"));
    await wait(page, 500);
    await shot("10-no-results");

    // wishlist
    await go(url("photos", "#wishlist"));
    await wait(page, 500);
    await shot("11-wishlist");
    await page.click("#copy-btn");
    await wait(page, 300);
    await shot("12-wishlist-copied");

    // album opening (stretch)
    await go(url("photos", "#album"));
    await wait(page, 300);
    await shot("18-album-sealed");
    await page.click("#album-open");
    await wait(page, 250);
    await shot("19-album-shaking");
    await wait(page, 1700);
    await shot("20-album-pulled");
    await page.click("#album-card");
    await wait(page, 700);
    await shot("21-album-card-open");
    await page.keyboard.press("Escape");
    await wait(page, 500);

    // empty collection and empty wishlist
    await go(url("empty"));
    await wait(page, 300);
    await page.click("#bar-open"); await wait(page, 800);
    await shot("13-empty-collection");
    await go(url("empty", "#wishlist"));
    await wait(page, 300);
    await shot("14-empty-wishlist");

    // shipped data, no photos at all: placeholders only
    await go(url("plain"));
    await wait(page, 300);
    await page.click("#bar-open"); await wait(page, 800);
    await next(); await wait(page, 900);
    await shot("15-placeholders");
    await ctx.close();

    // reduced motion with keyboard focus visible
    const rctx = await browser.newContext({ ...ctxOpts, reducedMotion: "reduce" });
    const rp = await rctx.newPage();
    watch(rp, s.name + "-rm");
    await rp.goto(url("photos"));
    await wait(rp, 300);
    await rp.focus("#bar-open");
    await rp.keyboard.press("Enter");
    await wait(rp, 200);
    await rp.focus('.pocket[data-key="001"]');
    await wait(rp, 100);
    await rp.screenshot({ path: path.join(OUT, `${s.name}-16-reduced-focus.png`) });
    await rp.keyboard.press("Enter");
    await wait(rp, 300);
    await rp.screenshot({ path: path.join(OUT, `${s.name}-17-reduced-open.png`) });
    await rctx.close();
  }

  await browser.close();
  Object.values(servers).forEach((x) => x.close());
  if (problems.length) { console.log("PROBLEMS:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("screenshots written, no console errors or off-site requests");
})();
