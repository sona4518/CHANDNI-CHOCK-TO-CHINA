const {
  app,
  BrowserWindow,
  protocol,
  shell,
  session,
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
function bringForward() {
  if (!currentWindow || currentWindow.isDestroyed()) return;
  if (currentWindow.isMinimized()) currentWindow.restore();
  currentWindow.show();
  currentWindow.focus();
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
  w.once("ready-to-show",bringForward);
  w.once("closed",()=>{if(currentWindow===w)currentWindow=null});
  const load=monitor(w,dialog,home);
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
  const updates = await require("./interface.cjs").start({
    folder: path.join(app.getPath("userData"), "interface-v1"),
    runtime: app.getVersion(),
  });
  setTimeout(()=>updates.check(),4000).unref();
  setInterval(() => updates.check(), 300000).unref();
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
      if(type==="video/mp4" || type==="audio/mpeg"){
        if(updates.files && !updates.files[name])return new Response("",{status:404});
        return await mediaResponse(req,type,updates.files?.[name],path.join(__dirname,"site",name),fs);
      }
      const data=updates.files ? updates.files[name] : await fs.readFile(path.join(__dirname, "site", name));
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
