importScripts("live-data.js");
const version = "cctc-v1163-observations";
const files = [
  "./",
  "index.html", "trust.js","intakes.js","review-watch.js","intake-watch.json","issue-index.json","motion.js","motion.css","health.js","offline-index.js","health.css","watch.json","windows.json","live-data.js","brief.css","edition.css","brief.js","fresh.js","courtyard.css","hub.js","reading.js","workroom.js","workroom.css","water.css","glass.js","moon-bridge.webp","crests.svg","upgrade.js","opening-dawn.mp3","opening-silk.mp3","opening-sentinel.mp3","catalog.js","global-search.js","hub.css",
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
        const shell=essential.filter(url=>!url.endsWith(".json")&&!url.endsWith(".mp3"));
        const request=url=>new Request(url,{cache:"reload",signal:AbortSignal.timeout(45000)});
        // Avoid repeating dozens of full downloads on a single file failure.
        // Each URL must succeed before switching to this worker.
        const jobs=shell.slice();
        async function fill(){
          while(jobs.length){
            const url=jobs.shift();
            try{await c.add(request(url))}catch{await c.add(request(url))}
          }
        }
        await Promise.all(Array.from({length:8},fill));
        const feeds=essential.filter(url=>url.endsWith(".json")||url.endsWith(".mp3"));
        const stop=Date.now()+18000;
        async function seed(url){
          const prior=await caches.match(url,{ignoreVary:true});
          if(prior&&url.endsWith(".json")){await c.put(url,prior);return}
          const remaining=stop-Date.now();
          if(remaining<=0)return;
          const res=await fetch(new Request(url,{cache:"default",signal:AbortSignal.timeout(remaining)}));
          if(res.ok){if(url.endsWith(".json"))await res.clone().json();await c.put(url,res)}
        }
        // Start with the public data on slow links. Optional media can fill on demand.
        feeds.sort((a,b)=>Number(a.endsWith(".mp3"))-Number(b.endsWith(".mp3")));
        async function hydrate(){
          while(feeds.length){const url=feeds.shift();try{await seed(url)}catch{}}
        }
        await Promise.all(Array.from({length:5},hydrate));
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
      // A media decoder can request a short initial byte range before playback.
      // Never cache a partial response as the whole file.
      if(url.pathname.endsWith(".mp3")){
        if(cached&&cached.status===200)return sliceAsset(r,cached,"audio/mpeg");
        const res=await fetch(r);
        if(res.status===200){
          cache.put(url.href,res.clone()).catch(()=>{});
          return sliceAsset(r,res,"audio/mpeg");
        }
        return res;
      }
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
      const report=/\/(issue-index|intake-watch)\.json$/.test(url.pathname);
      const previous = (report || research || kind) && cached ? cached.clone().json().catch(()=>null) : null;
      const network = fetch(r,{signal:AbortSignal.timeout(18000)})
        .then(async (res) => {
          if(report){
            if(!res.ok)return cached?fallback():res;
            const body=await res.clone().json().catch(()=>null),prior=await previous;
            if(!Array.isArray(body?.rows)||!body.rows.length||!Date.parse(body.asOf)||Date.parse(body.asOf)>Date.now()+300000||Date.parse(body.asOf)<Date.parse(prior?.asOf))return fallback();
          }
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

// Saved editions use a separate URL. Online Open and Download always request
// the public original. Only explicitly saved files are served from this cache.
self.addEventListener("fetch",event=>{
  const u=new URL(event.request.url),home=new URL(self.registration.scope);
  if(event.request.method!=="GET"||u.origin!==home.origin||!u.pathname.startsWith(home.pathname)||!u.pathname.endsWith(".pdf")||u.search!=="?copy=saved")return;
  event.respondWith((async()=>{
    const library=await caches.open("cctc-guides-"+home.pathname);
    const saved=await library.match(u.href);
    if(!saved)return new Response("Copy unavailable. Go back and save it again in Guides & reports.",{status:404,headers:{"Content-Type":"text/plain"}});
    return sliceAsset(event.request,saved,"application/pdf");
  })());
});

self.addEventListener("message",e=>{if(e.data?.type==="CCTC_INTERFACE")e.ports[0]?.postMessage({version})});

async function sliceAsset(request,saved,type){
    const range=request.headers.get("Range");
    if(!range)return saved;
    const match=/^bytes=(\d*)-(\d*)$/.exec(range);
    const file=await saved.blob(),total=file.size;
    if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+total}});
    const lo=match[1]?Number(match[1]):Math.max(total-Number(match[2]),0);
    const hi=match[1]&&match[2]?Math.min(total-1,Number(match[2])):total-1;
    if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||lo>hi)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+total}});
    return new Response(file.slice(lo,hi+1),{status:206,headers:{"Content-Type":type,"Accept-Ranges":"bytes","Content-Range":"bytes "+lo+"-"+hi+"/"+total,"Content-Length":String(hi-lo+1)}});
}
