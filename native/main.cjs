const {
  app,
  BrowserWindow,
  protocol,
  shell,
  session,
  powerMonitor,
  dialog,
} = require("electron");
const fs = require("node:fs/promises"),
  path = require("node:path");
const { monitor, mediaResponse } = require("./window-health.cjs");
const home = "https://cctc.invalid/";
function outside(url) {
  if (/^https:\/\//i.test(url) && !url.startsWith(home))
    shell.openExternal(url).catch(() => {});
}
let currentWindow;
const incidents=[];
function record(kind){
  incidents.push({kind,time:Date.now()});
  if(incidents.length>20)incidents.shift();
}
app.on("child-process-gone",(_e,detail)=>{
  if(detail.type==="GPU" && detail.reason!=="clean-exit")record("graphics process exited");
});
function bringForward() {
  if (!currentWindow || currentWindow.isDestroyed()) return;
  if (currentWindow.isMinimized()) currentWindow.restore();
  currentWindow.show();
  currentWindow.focus();
}
// The launch view has no network, account access or active data scripts.
// It exists only while the previous immutable release is being verified.
function launchView(){
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'">
  <title>Opening CCTC</title>
  <style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(ellipse at 80% 10%,#f9ead8,transparent 58%),#edf5f3;color:#102f36;font:17px/1.55 system-ui}
  main{width:min(80%,28rem)}h1{font:normal clamp(30px,5vw,48px) Georgia;margin:.6em 0 .25em}
  small{font-weight:bold;color:#995022;letter-spacing:.2em}progress{display:block;accent-color:#08665d;width:100%;height:.55rem;margin:1.4rem 0}
  button{background:#075c55;color:white;border:0;padding:.85rem 1.3rem;border-radius:1rem;font:inherit;cursor:pointer}
  @media(prefers-color-scheme:dark){body{background:#10282b;color:#f7f3e9}small{color:#f3c88a}}
  </style><main><small>CHANDNI CHOWK TO CHINA</small><h1>Opening CCTC</h1>
  <p role="status">Checking the saved update on this device. Your files stay in place.</p>
  <progress aria-label="Checking saved files"></progress>
  <button hidden>Use the installed version this time</button></main>
  <script>
    const b=document.querySelector("button");
    setTimeout(()=>{b.hidden=false},3000);
    b.onclick=async()=>{b.disabled=true;try{await fetch("__startup.json",{method:"POST"})}catch{b.disabled=false}};
    fetch("__startup.json").then(()=>location.replace("/"+location.search)).catch(()=>{
      document.querySelector("p").textContent="The launch check stopped. Try opening CCTC again.";
      b.hidden=false;b.disabled=false;b.textContent="Try again";b.onclick=()=>location.reload();
    });
  </script></html>`,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
}
function open() {
  if(currentWindow && !currentWindow.isDestroyed())return bringForward();
  const w = new BrowserWindow({
    show: false,
    backgroundColor: "#f2f6f5",
    width: 1360,
    height: 900,
    minWidth: 360,
    minHeight: 500,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "site/cctc-512.png"),
    webPreferences: {
      autoplayPolicy: "no-user-gesture-required",
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });
  currentWindow=w;
  w.on("unresponsive",()=>record("unresponsive"));
  w.on("responsive",()=>record("responsive"));
  w.webContents.on("render-process-gone",()=>record("renderer exited"));
  w.webContents.on("did-fail-load",(_event,code,_description,_url,main)=>{
    if(main&&code!==-3)record("page load failed");
  });
  w.once("ready-to-show",bringForward);
  w.once("closed",()=>{if(currentWindow===w)currentWindow=null});
  const load=monitor(w,dialog,home,{autoRecover:true,powerMonitor});
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (url === home + "CCTC-Illustrated-Guide.pdf") {
      const name = "CCTC-Illustrated-Guide.pdf";
      dialog
        .showSaveDialog(w, {
          defaultPath: name,
          filters: [{ name: "PDF", extensions: ["pdf"] }],
        })
        .then(async (result) => {
          if (!result.canceled && result.filePath)
            await fs.copyFile(path.join(__dirname, name), result.filePath);
        })
        .catch(() =>
          dialog.showErrorBox(
            "CCTC",
            "Could not save this guide. Check the destination.",
          ),
        );
    } else outside(url);
    return { action: "deny" };
  });
  w.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(home)) {
      e.preventDefault();
      outside(url);
    }
  });
  load();
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
app.on("second-instance",bringForward);
app.whenReady().then(async () => {
  const controller=new AbortController();
  let updates;
  const startup=require("./interface.cjs").start({
    signal:controller.signal,lazy:true,
    folder: path.join(app.getPath("userData"), "interface-v1"),
    runtime: app.getVersion(),
  }).then(result=>{
    updates=result;
    if(updates.status.recovered)record("update fallback · "+updates.status.reason);
    setTimeout(()=>updates.check(),4000).unref();
    setInterval(()=>updates.check(),300000).unref();
  });
  app.once("before-quit",()=>updates?.close());
  session.defaultSession.setPermissionRequestHandler((wc, p, cb) =>
    cb(p === "notifications" && wc.getURL().startsWith(home)),
  );
  protocol.handle("https", async (req) => {
    if (!req.url.startsWith(home))
      return session.defaultSession.fetch(req, {
        bypassCustomProtocolHandlers: true,
      });
    const name = new URL(req.url).pathname.slice(1) || "index.html";
    if (!/^[\w-]+(?:\.\w+)+$/.test(name))
      return new Response("", { status: 404 });
    if(name==="__startup.json"){
      if(req.method==="POST" && !updates)controller.abort();
      await startup;
      return Response.json({ready:true},{headers:{"Cache-Control":"no-store"}});
    }
    if(!updates){
      if(name==="index.html"){
        await Promise.race([startup,new Promise(r=>setTimeout(r,450))]);
        if(!updates)return launchView();
      }else await startup;
    }
    if(name==="__health.json"){
      if(req.method==="POST")incidents.length=0;
      return Response.json(incidents,{headers:{"Cache-Control":"no-store"}});
    }
    if (name === "__update.json") {
      updates.check(new URL(req.url).searchParams.has("check"));
      return Response.json(updates.status,{headers:{"Cache-Control":"no-store"}});
    }
    const type =
      {
        html: "text/html; charset=utf-8",
        css: "text/css",
        js: "application/javascript",
        mp3: "audio/mpeg", png: "image/png", webp: "image/webp",
        mp4: "video/mp4",
        jpeg: "image/jpeg",
        svg: "image/svg+xml",
        json: "application/json",
        webmanifest: "application/manifest+json",
      }[name.split(".").pop()] || "text/plain";
    try {
      const bytes=updates.files ? await updates.asset(name) : null;
      if(updates.files&&!bytes)return new Response("",{status:404});
      if(type==="video/mp4" || type==="audio/mpeg"){
        return await mediaResponse(req,type,bytes,path.join(__dirname,"site",name),fs);
      }
      const data=bytes || await fs.readFile(path.join(__dirname, "site", name));
      if(!data) return new Response("",{status:404});
      return new Response(
        data,
        { headers: { "Content-Type": type } },
      );
    } catch {
      return new Response("", { status: 404 });
    }
  });
  open();
  app.on("activate", () => {
    if (!BrowserWindow.getAllWindows().length) open();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
}
