const version = "cctc-v16";
const files = [
  "./",
  "index.html", "field.js","field.json","library.js","catalogue.json","portals.json","shelf.json","updates16.json",
  "journey.css",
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
  "journey.js",
  "overture.js",
  "silk.png",
  "sentinel.png",
  "overture.css",
  "desk.js",
  "compass.js",
  "compass.css",
  "desk.css",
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
  "seasons.png",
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
  if (url.searchParams.get("intro") === "1") url.searchParams.delete("intro");
  if (url.searchParams.has("dest") || url.searchParams.get("view") === "day") {
    url.searchParams.delete("dest");
    url.searchParams.delete("view");
  }
  if (r.method !== "GET" || !files.includes(url.href)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const cached = await cache.match(url.href);
      // Heavy local assets are versioned with the worker. Keep feeds network-first.
      if (
        cached &&
        /\.(png|svg)$|\/(three|writer)\.min\.js$|\/(strokes|cn|jp)\.json$/.test(
          url.pathname,
        )
      )
        return cached;
      let saving;
      const network = fetch(r)
        .then((res) => {
          if (res.ok) {
            saving = cache.put(url.href, res.clone()).catch(() => {});
          }
          return res.status >= 500 && cached ? cached : res;
        })
        .catch(() => cached || Response.error());
      event.waitUntil(network.then(() => saving));
      if (!cached) return network;
      return Promise.race([
        network,
        new Promise((resolve) => setTimeout(() => resolve(cached), 2200)),
      ]);
    })(),
  );
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("CCTC", {
      data: {desk: e.data?.json()?.desk === true},
      body: e.data?.json()?.body || "Study update",
      icon: "cctc-192.png",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(self.registration.scope+(e.notification.data?.desk?"#field":"")));
});
