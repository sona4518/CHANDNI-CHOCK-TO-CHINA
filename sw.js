const version = "cctc-v6";
const files = [
  "./",
  "index.html",
  "journey.css",
  "explore.js",
  "explore.css",
  "campus.js",
  "campus.css",
  "lab.js",
  "garden.js",
  "rates.json",
  "journey.js",
  "style.css",
  "studio.css",
  "studio.js",
  "atlas.js",
  "app.js",
  "config.js",
  "cloud.bundle.js",
  "updates.json",
  "privacy.html",
  "terms.html",
  "jade.png",
  "fuji.png",
  "manifest.webmanifest",
  "cctc-192.png",
  "cctc-512.png",
  "cctc-120.png",
].map((x) => new URL(x, self.registration.scope).href);
const essential = files.slice();
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(essential))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("cctc-v") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
files.push(
  ...[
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
  ].map((x) => new URL(x, self.registration.scope).href),
);
self.addEventListener("fetch", (event) => {
  const r = event.request;
  const url = new URL(r.url);
  if (url.searchParams.has("dest") || url.searchParams.get("view") === "day") {
    url.searchParams.delete("dest");
    url.searchParams.delete("view");
  }
  if (r.method !== "GET" || !files.includes(url.href)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      try {
        const res = await fetch(r);
        if (res.ok) await cache.put(url.href, res.clone());
        return res;
      } catch {
        return (await cache.match(url.href)) || Response.error();
      }
    })(),
  );
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("CCTC", {
      body: e.data?.json()?.body || "Study update",
      icon: "cctc-192.png",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(self.registration.scope));
});
