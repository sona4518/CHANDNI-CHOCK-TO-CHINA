importScripts("live-data.js");
const version = "cctc-v1154-courtyard";
const files = [
  "./",
  "index.html", "trust.js","motion.js","motion.css","health.js","health.css","watch.json","windows.json","live-data.js","brief.css","edition.css","brief.js","fresh.js","courtyard.css","hub.js","reading.js","workroom.js","workroom.css","moon-bridge.webp","crests.svg","upgrade.js","opening-dawn.mp3","opening-silk.mp3","opening-sentinel.mp3","catalog.js","global-search.js","hub.css",
  "field.js",
  "field.json","lens.js","supplement.json","access.json",
  "library.js",
  "catalogue.json",
  "portals.json",
  "shelf.json",
  "updates16.json",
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
  "editions.js", "evidence-view.js", "vault.js", "bulletins.json", "activities.js", "announcements.js", "voice-female-afternoon-shubham.mp3",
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
  "voice-male-thanks.mp3", "ascent.js", "faculty-checks.json", "course.js", "dawn.js", "overture.js",
  "silk.png",
  "sentinel.png",
  "overture.css",
  "desk.js",
  "compass.js", "lantern.js", "gallery.css",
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
  "landscape.svg", "jade.webp",
  "fuji.webp",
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
      .then(async c => {
        // An unavailable feed must not strand an otherwise complete interface.
        // Keep scripts and styles atomic and retry a transient failure once.
        const shell=essential.filter(url=>!url.endsWith(".json"));
        const request=url=>new Request(url,{cache:"reload",signal:AbortSignal.timeout(60000)});
        try { await c.addAll(shell.map(request)); }
        catch { await c.addAll(shell.map(request)); }
        const feeds=essential.filter(url=>url.endsWith(".json"));
        async function seed(url){
          const prior=await caches.match(url,{ignoreVary:true});
          if(prior){await c.put(url,prior);return}
          const res=await fetch(new Request(url,{cache:"default",signal:AbortSignal.timeout(25000)}));
          if(res.ok){await res.clone().json();await c.put(url,res)}
        }
        for(let i=0;i<feeds.length;i+=3)await Promise.allSettled(feeds.slice(i,i+3).map(seed));
      })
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
    ...Array.from({length:162},(_,i)=>"salute-"+i+".mp3"),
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
  // Fragments carry client routes, never a different document.
  url.hash = "";
  const home = new URL(self.registration.scope);
  if (
    r.mode === "navigate" &&
    url.origin === home.origin &&
    [home.pathname, home.pathname + "index.html"].includes(url.pathname)
  ) {
    url.search = "";
  }
  if (url.searchParams.get("intro") === "1") url.searchParams.delete("intro");
  if (url.searchParams.has("dest") || url.searchParams.get("view") === "day") {
    url.searchParams.delete("dest");
    url.searchParams.delete("view");
  }
  if (r.method !== "GET" || !files.includes(url.href)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const cached = await cache.match(url.href, { ignoreVary: true });
      // Keep one release of the document, scripts and styles through slow reloads.
      // JSON, including the daily feeds, still checks the network first.
      if (cached && (url.pathname === home.pathname || /\.(html|css|js)$/.test(url.pathname)))
        return cached;
      if (
        cached &&
        /\.(png|svg|webp)$|\/(three|writer)\.min\.js$|\/(strokes|cn|jp)\.json$/.test(
          url.pathname,
        )
      )
        return cached;

      const fallback=()=>{
        if(!cached)return Response.error();
        if(!url.pathname.endsWith(".json"))return cached;
        const headers=new Headers(cached.headers);
        headers.set("X-CCTC-Cache","1");
        return new Response(cached.clone().body,{headers});
      };
      const research = url.pathname.endsWith("/research.json");
      // Inspect a separate stream. The cached response may already be on screen
      // when a slow or out-of-date mirror sends its reply.
      const kind = url.pathname.match(/\/(windows|updates)\.json$/)?.[1];
      const previous = (research || kind) && cached ? cached.clone().json().catch(()=>null) : null;
      const network = fetch(r,{signal:AbortSignal.timeout(18000)})
        .then(async (res) => {
          if (kind) {
            if (!res.ok) return cached ? fallback() : res;
            const body=await res.clone().json().catch(()=>null), prior=await previous;
            if(!LiveData[kind](body)|| (LiveData[kind](prior)&&LiveData.older(kind,body,prior)))return fallback();
          }
          if (research) {
            if (!res.ok) return cached ? fallback() : res;
            const body = await res.clone().json().catch(()=>null);
            const stamp = value => Date.parse(value?.logs?.[0]?.time || "") || 0;
            if (!stamp(body) || !body.articles?.length || !body.journals?.length ||
                !Array.isArray(body.articles) || !Array.isArray(body.journals) ||
                !body.articles.every(a=>a?.id && a.title && Array.isArray(a.authors)) ||
                !body.journals.every(j=>j?.id && j.name) ||
                (previous && stamp(body) < stamp(await previous))) return fallback();
          }
          if (/\/(discovery|field|updates|portals|bulletins)\.json$/.test(url.pathname)){
            if(!res.ok)return cached?fallback():res;
            const body=await res.clone().json().catch(()=>null);
            const rows=Array.isArray(body)?body.flatMap(x=>x.notices||[]):body?.notices||body?.notes||body?.items;
            if(!Array.isArray(rows)||!rows.length||rows.some(x=>!x?.title||!(x.url||x.id)))return fallback();
          }
          if (res.ok) {
            if (r.mode !== "navigate" || !new URL(r.url).search)
              await cache.put(url.href, res.clone()).catch(() => {});
          }
          return res.status >= 500 && cached ? cached : res;
        })
        .catch(fallback);

      if (!cached) return network;
      // Finish refreshing the cache even when the reader gets the saved copy first.
      event.waitUntil(network.then(()=>{}));
      return Promise.race([
        network,
        new Promise(resolve=>setTimeout(()=>resolve(fallback()),1200)),
      ]);
    })(),
  );
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("CCTC", {
      data: { desk: e.data?.json()?.desk === true },
      body: e.data?.json()?.body || "Study update",
      icon: "cctc-192.png",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    clients.openWindow(
      self.registration.scope + (e.notification.tag==="cctc-install" ? "#install" : e.notification.data?.desk ? "#field" : ""),
    ),
  );
});
