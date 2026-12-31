import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { open } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { execFile } from "node:child_process";
const db = new DatabaseSync(process.env.RADAR_DB || "radar.sqlite");
db.exec(
  'CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt TEXT,key BLOB,records TEXT DEFAULT "{}"); CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT,expires INTEGER);'.replace(
    '"{}"',
    "'{}'",
  ),
);
const run = (sql, ...args) => db.prepare(sql).run(...args);
const get = (sql, ...args) => db.prepare(sql).get(...args);
const random = () => randomBytes(32).toString("hex");
const hash = (s) => createHash("sha256").update(s).digest("hex");
const port = Number(process.env.PORT || 4187),
  host = "127.0.0.1:" + port;
let attempts = 0;
setInterval(() => (attempts = 0), 60000).unref();
const refresh = () =>
  execFile(process.execPath, ["refresh.mjs"], (err) => {
    if (err) console.error(err.message);
  });
if (!process.env.RADAR_DB) {
  refresh();
  setInterval(refresh, 12 * 3600000);
}
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  const send = (status, obj) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.headers.host !== host) return send(403, {});
    const path = req.url.split("?")[0];
    if (req.method === "GET") {
      const file = path === "/" ? "index.html" : path.slice(1);
      if (
        ![
          "Daily-Briefing.pdf","CCTC-Verification-1-15-3.pdf","guides/CCTC-Illustrated-Guide.pdf","guides/CCTC-Quick-Start.pdf","guides/CCTC-Student-Review.pdf","index.html", "trust.js","intakes.js","review-watch.js","intake-watch.json","issue-index.json","motion.js","motion.css","health.js","offline-index.js","health.css","watch.json","windows.json","brief.js","brief.css","edition.css","live-data.js","fresh.js","courtyard.css","hub.js","reading.js","workroom.js","workroom.css","water.css","glass.js","moon-bridge.webp","crests.svg","upgrade.js","opening-dawn.mp3","opening-silk.mp3","opening-sentinel.mp3","interface.json","catalog.js","global-search.js","hub.css", "field.js","field.json","lens.js","supplement.json","access.json","library.js","catalogue.json","portals.json","shelf.json","updates16.json",
          "creator.jpeg",
          "launch.js",
          "research.js",
          "research.json",
          "discovery.json",
          "install.js",
          "install-qr.png",
          "explore.js",
          "explore.css",
          "campus.js",
          "campus.css",
          "lab.js",
          "garden.js",
          "rates.json",
          "cn.json",
          "jp.json",
          "credits.txt",
          "seasons.png",
          "three.min.js",
          "three-license.txt",
          "writer.min.js",
          "writer-license.txt",
          "strokes.json",
          "ARPHICPL.txt",
          "journey.js",
          "editions.js", "evidence-view.js", "vault.js", "bulletins.json", "activities.js", "announcements.js", ...Array.from({length:162},(_,i)=>"salute-"+i+".mp3"), "voice-female-afternoon-shubham.mp3",
  "voice-female-afternoon.mp3",
  "voice-female-evening-shubham.mp3",
  "voice-female-evening.mp3",
  "voice-female-morning-shubham.mp3",
  "voice-female-morning.mp3",
  "voice-female-news.mp3",
  "voice-female-thanks-shubham.mp3",
  "voice-female-thanks.mp3",
  "voice-male-afternoon-shubham.mp3",
  "voice-male-afternoon.mp3",
  "voice-male-evening-shubham.mp3",
  "voice-male-evening.mp3",
  "voice-male-morning-shubham.mp3",
  "voice-male-morning.mp3",
  "voice-male-news.mp3",
  "voice-male-thanks-shubham.mp3",
  "voice-male-thanks.mp3", "ascent.js", "lake.mp4", "lake-web.mp4", "faculty-checks.json", "course.js", "dawn.js", "overture.js",
          "silk.png",
          "sentinel.png",
          "overture.css",
          "desk.js",
          "compass.js", "gallery.css", "lantern.js",
          "compass.css",
          "desk.css",
          "journey.css",
          "fuji.webp",
          "sw.js",
          "atlas.js",
          "privacy.html",
          "terms.html",
          "cctc-120.png",
          "cctc-192.png",
          "cctc-512.png",
          "style.css",
          "studio.js",
          "studio.css",
          "jade.webp",
          "manifest.webmanifest",
          "seal.svg",
          "app.js",
          "config.js",
          "cloud.bundle.js",
          "updates.json",
          "landscape.svg",
        ].includes(file)
      )
        return send(404, {});
      // The service worker can request the entire public snapshot as another
      // tab opens. Stream from one open handle per asset so a large catalogue
      // or a media seek does not block navigation or duplicate the whole file.
      const asset = await open(file.endsWith(".pdf")?"docs/"+file:file, "r");
      try {
        const { size } = await asset.stat();
        let start = 0, end = size - 1;
        if (/\.(mp4|mp3|pdf)$/.test(file)) {
          res.setHeader("Content-Type", file.endsWith(".pdf") ? "application/pdf" : file.endsWith(".mp3") ? "audio/mpeg" : "video/mp4");
          res.setHeader("Accept-Ranges", "bytes");
          const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
          if (range && (range[1] || range[2])) {
            start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
            if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
            if (start > end) {
              res.writeHead(416, { "Content-Range": "bytes */" + size });
              return res.end();
            }
            res.statusCode = 206;
            res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
          }
        } else {
          res.setHeader(
            "Content-Type",
            {
              html: "text/html",
              txt: "text/plain",
              css: "text/css",
              js: "text/javascript",
              json: "application/json",
              svg: "image/svg+xml",
              mp3: "audio/mpeg", png: "image/png", webp: "image/webp",
              jpeg: "image/jpeg",
              webmanifest: "application/manifest+json",
            }[file.split(".").pop()] + "; charset=utf-8",
          );
        }
        res.setHeader("Content-Length", end - start + 1);
        if (!size) return res.end();
        await pipeline(asset.createReadStream({ start, end, autoClose: false }), res);
        return;
      } finally {
        await asset.close();
      }
    }
    if (
      path != "/account" ||
      req.method !== "POST" ||
      req.headers.origin !== "http://" + host ||
      req.headers["content-type"] !== "application/json"
    )
      return send(403, {});
    let body = "";
    for await (const b of req) {
      body += b;
      if (body.length > 4096) return send(413, {});
    }
    const { action, email, password, id, stage } = JSON.parse(body);
    const sid = hash(
      req.headers.cookie?.match(/(?:^|; )radar=([a-f0-9]{64})/)?.[1] || "",
    );
    run("DELETE FROM sessions WHERE expires<=?", Date.now());
    let name = get("SELECT name FROM sessions WHERE id=?", sid)?.name;
    if (action === "logout") {
      run("DELETE FROM sessions WHERE id=?", sid);
      return send(200, {});
    }
    if (action === "signup" || action === "login") {
      if (++attempts > 20)
        return send(429, { error: "Try again in one minute." });
      if (
        typeof email !== "string" ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        typeof password !== "string" ||
        password.length < 10 ||
        password.length > 200
      )
        return send(400, { error: "Check email and password length." });
      name = email.trim().toLowerCase();
      const user = get("SELECT * FROM users WHERE name=?", name),
        salt = user?.salt || random();
      const key = await promisify(scrypt)(password, salt, 64, {
        N: 32768,
        maxmem: 67108864,
      });
      if (action === "signup" && !user)
        run("INSERT INTO users(name,salt,key) VALUES(?,?,?)", name, salt, key);
      else if (action !== "login" || !user || !timingSafeEqual(key, user.key))
        return send(401, {
          error: "Cannot sign in or create this account. Check your details.",
        });
      const token = random();
      run(
        "INSERT INTO sessions VALUES(?,?,?)",
        hash(token),
        name,
        Date.now() + 86400000,
      );
      res.setHeader(
        "Set-Cookie",
        "radar=" + token + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400",
      );
    }
    if (!name) return send(action === "me" ? 200 : 401, {});
    const records = JSON.parse(
      get("SELECT records FROM users WHERE name=?", name).records,
    );
    if (action === "save") {
      if (
        !/^[a-z0-9-]{1,80}$/.test(id) ||
        ![
          "",
          "Shortlisted",
          "Applying",
          "Submitted",
          "Accepted",
          "Rejected",
          "Closed",
        ].includes(stage)
      )
        return send(400, {});
      if (stage) records[id] = stage;
      else delete records[id];
      run(
        "UPDATE users SET records=? WHERE name=?",
        JSON.stringify(records),
        name,
      );
    }
    send(200, { name, records });
  } catch {
    if (!res.destroyed && !res.headersSent) send(400, { error: "Request failed." });
  }
}).listen(port, "127.0.0.1", () => console.log("http://" + host));
