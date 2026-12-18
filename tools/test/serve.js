// tiny static server for tests. optional fixture: a different cards.js
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml" };
module.exports = function serve(port, overrides) {
  overrides = overrides || {};
  return new Promise((res) => {
    const s = http.createServer((req, resp) => {
      let u = decodeURIComponent(req.url.split("?")[0]);
      if (u === "/") u = "/index.html";
      if (overrides[u] !== undefined) { resp.writeHead(200, { "content-type": TYPES[path.extname(u)] || "text/plain" }); return resp.end(overrides[u]); }
      const f = path.join(ROOT, u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { resp.writeHead(404); return resp.end("nf"); }
      resp.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(resp);
    }).listen(port, () => res(s));
  });
};
