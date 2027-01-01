(() => {
  const url = "https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/";
  const latest =
    "https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest";
  const standalone = matchMedia("(display-mode: standalone)");
  const running = () => standalone.matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const ios =
    /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const platforms = [
    [
      "Windows",
      "For the desktop app, download Windows Setup below. Close CCTC, open the installer and follow the wizard. Find Chandni Chowk to China in Start. Remove it from Settings → Apps → Installed apps. This build is unsigned. Browser installation is also available.",
    ],
    [
      "Android",
      "Open the public link in Chrome. Tap ⋮, then Add to Home screen or Install and create shortcut. Choose Install app and confirm.",
    ],
    [
      "iPhone & iPad",
      "Open the public link in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if available, then tap Add.",
    ],
    [
      "Mac",
      "In Safari on macOS Sonoma or later, choose File → Add to Dock, then Add. In Chrome, look for the install icon in the address bar.",
    ],
    [
      "Other browsers",
      "Look for Install in the browser menu. If it’s missing, open the link in Chrome, Edge or Safari, or bookmark the site. Private windows can limit installation.",
    ],
  ];
  const initial = ios
    ? 2
    : /Android/.test(ua)
      ? 1
      : /Macintosh/.test(ua)
        ? 3
        : /Windows/.test(ua)
          ? 0
          : 4;
  let offer,
    done = false;
  const launch = $("getApp");
  const dialog = el("dialog", "", "installer");
  dialog.setAttribute("aria-labelledby", "installTitle");
  const close = btn("×", () => dialog.close(), "close");
  close.ariaLabel = "Close";
  const title = el("h2", "Install & share");
  title.id = "installTitle";
  const logo = el("img");
  logo.src = "cctc-120.png";
  logo.alt = "";
  logo.width = 48;
  logo.height = 48;
  const head = el("div", "", "installHead");
  head.append(logo, title);
  const offerBox = el("div"),
    help = el("details"),
    summary = el("summary", "Installation instructions");
  const devices = trip.choose(
    platforms.map(([name]) => name),
    platforms[initial][0],
  );
  devices.ariaLabel = "Choose device";
  const instructions = el("p");
  devices.onchange = () =>
    (instructions.textContent = platforms[devices.selectedIndex][1]);
  devices.onchange();
  help.append(summary, devices, instructions);
  const share = el("section", "", "shareKit"),
    qr = el("img");
  qr.alt = "Scan to open CCTC";
  qr.src = "install-qr.png";
  qr.width = 140;
  qr.height = 140;
  qr.loading = "lazy";
  const field = trip.input("url", url);
  field.readOnly = true;
  field.ariaLabel = "Public app link";
  field.onclick = () => field.select();
  const status = el("div", "", "shareStatus");
  status.role = "status";
  const copy = btn(
    "Copy link",
    async () => {
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = "Public link copied.";
      } catch {
        field.focus();
        field.select();
        status.textContent = "Select Copy from your device menu.";
      }
    },
    "solid",
  );
  const buttons = trip.row(copy);
  if (navigator.share)
    buttons.append(
      btn("Share…", async () => {
        try {
          await navigator.share({ title: "Chandni Chowk to China", url });
        } catch (e) {
          if (e.name !== "AbortError")
            status.textContent = "Use Copy link to share manually.";
        }
      }),
    );
  const qrLink = el("a", "Save QR code ↓");
  qrLink.href = qr.src;
  qrLink.download = "CCTC-QR.png";
  if (location.hostname === "appassets.androidplatform.net")
    qrLink.onclick = (e) => {
      e.preventDefault();
      window.cctcSave(qrLink);
    };
  buttons.append(qrLink);
  const details = el("div");
  details.append(
    el("h3", "Share CCTC"),
    el(
      "p",
      "Scan the code or send the public link. Your account and private notes stay out of the link.",
    ),
    field,
    buttons,
    status,
  );
  share.append(details, qr);
  const foot = el("div", "", "installFoot");
  const shelf=el("section","","deviceShelf");
  shelf.append(el("h3","Choose your device"));
  for(const [name,files,desc] of [
    ["Windows",[["Intel / AMD · x64","CCTC-Setup-x64.exe"],["ARM64","CCTC-Setup-arm64.exe"]],"Check Settings → System → About → System type. Unsigned installers. For 32-bit systems use the website."],
    ["Android",[["Android APK","CCTC-Android.apk"]],"Install the release APK, or use Chrome for the web app."],
    ["iPhone & iPad",[["Open web app",""]],"Open in Safari → Share → Add to Home Screen. No App Store build yet."],
    ["Mac",[["Apple silicon","CCTC-Mac-arm64.zip"],["Intel","CCTC-Mac-x64.zip"]],"Check About This Mac. These builds are not notarized."],
    ["Other devices",[["Open in browser",""]],"Use the web version on Linux and other supported browsers."]
  ]){
    const card=el("article");
    card.append(el("strong",name),el("p",desc));
    for(const [label,file] of files)card.append(link(label,file?latest+"/download/"+file:url));
    shelf.append(card);
  }
  foot.append(el("small", "CCTC · v1.16.5"), link("GitHub releases", latest));
  const library = el("section", "", "pdfLibrary");
  library.id="publications";
  const heading=el("h3","Guides & reports");
  heading.id="guideTitle";
  library.setAttribute("aria-labelledby",heading.id);
  const libraryJump=btn("Guides & reports ↓",()=>{
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    library.scrollIntoView({block:"start",behavior:window.CCTCMotion?.enabled()?"smooth":"instant"});
  });
  libraryJump.classList.add("pdfJump");
  library.append(heading,el("p","Open a PDF to read it, or download a copy. Check current dates in the app."));
  const desktop=location.hostname==="cctc.invalid",android=location.hostname==="appassets.androidplatform.net";
  const installed=desktop||android||window.cctcNative;
  const publicRoot=installed ? url : new URL("./",location.href).href;
  // Store only an explicitly chosen, fully received public document. Existing copies
  // remain accessible when the shell changes or a replacement download fails.
  function offline(row,href,name){
    if(!window.isSecureContext||!("caches" in window))return;
    const zone=el("details","","offlineBook"),summary=el("summary","Offline copy"),state=el("small","");
    state.role="status";
    const key=new URL(href);key.searchParams.set("copy","saved");
    const shelf=()=>caches.open("cctc-guides-"+new URL(publicRoot).pathname);
    const saved=el("a","Read saved PDF ↗");
    saved.href=key.href;saved.target="_blank";saved.rel="noopener";
    saved.ariaLabel="Read saved "+name+" PDF";
    const store=btn("Save offline",async()=>{
      busy(true);state.textContent="Saving…";
      try{
        const r=await fetch(href,{cache:"no-store",signal:AbortSignal.timeout(90000)});
        if(!r.ok||r.status===206||!r.headers.get("content-type")?.includes("application/pdf"))throw Error();
        const blob=await r.blob();
        if(!((await blob.slice(0,5).text())==="%PDF-"&&(await blob.slice(-1024).text()).includes("%%EOF")))throw Error();
        const c=await shelf();
        await c.put(key.href,new Response(blob,{headers:{"Content-Type":"application/pdf","Content-Length":String(blob.size),"X-CCTC-Saved":new Date().toISOString()}}));
        await inspect();
      }catch{state.textContent="Could not save this edition. Check your connection and free space. Existing copies are unchanged."}
      finally{busy(false)}
    });
    const remove=btn("Remove copy",async()=>{
      busy(true);
      try{await (await shelf()).delete(key.href);await inspect()}
      catch{state.textContent="Could not remove this copy. Check browser storage."}finally{busy(false)}
    });
    function busy(value){store.disabled=remove.disabled=value}
    async function inspect(){
      try{
        const entry=await (await shelf()).match(key.href);
        saved.hidden=remove.hidden=!entry;
        store.textContent=entry?"Update copy":"Save offline";
        state.textContent=entry?"Saved "+new Date(entry.headers.get("X-CCTC-Saved")).toLocaleString()+" · "+(Number(entry.headers.get("Content-Length"))/1048576).toFixed(1)+" MB":"Stored in this browser until removed or storage is cleared.";
        if(entry)entry.body?.cancel().catch(()=>{});
      }catch{state.textContent="Storage unavailable. Use Download instead."}
    }
    zone.ontoggle=()=>{if(zone.open)inspect()};
    saved.hidden=remove.hidden=true;
    zone.append(summary,state,store,saved,remove);row.append(zone);
  }
  const documents=[
    ["Quick start","Get set up and find your first opportunity","19 pages","guides/CCTC-Quick-Start.pdf"],
    ["Illustrated field guide","Walk through the main study tools","128 pages","guides/CCTC-Illustrated-Guide.pdf"],
    ["Student review","Review the student experience","8 pages","guides/CCTC-Student-Review.pdf"],
    ["Daily briefing","Check the date on the latest published edition","Dated edition","Daily-Briefing.pdf"],
    ["Verification report","Source checks and known gaps on 29 Dec 2026","5 pages · v1.15.3","CCTC-Verification-1-15-3.pdf"]
  ];
  for(const [name,summary,pages,file] of documents){
    const row=el("article"),description=el("div"),actions=el("div","","pdfActions");
    description.append(el("small","PDF  /  "+pages),el("h4",name),el("p",summary));
    const filename=file.split("/").pop();
    const open=link("Open",publicRoot+file);
    open.ariaLabel="Open "+name+" PDF";
    const download=link("Download ↓",installed?latest+"/download/"+filename:publicRoot+file);
    download.textContent="Download ↓";
    download.ariaLabel="Download "+name+" PDF";
    if(!installed){
      download.download=filename;
      download.removeAttribute("target");
    }else if(filename==="CCTC-Illustrated-Guide.pdf"&&(desktop||android)){
      download.href=filename;
      download.title="Save the guide included with this installation";
      if(android)download.onclick=e=>{
        e.preventDefault();window.prompt("cctc.document",JSON.stringify({filename}));
      };
    }
    actions.append(open,download);
    row.append(description,actions);
    if(!installed&&navigator.serviceWorker)offline(row,publicRoot+file,name);
    library.append(row);
  }
  const utilities=trip.row(libraryJump,btn("Check sources",()=>window.StudyHealth.open("Sources")));
  const shareTools=trip.row(link("Release notes",latest),link("File checksums",latest+"/download/SHA256SUMS.txt"));
  dialog.append(close,head,utilities,shelf,offerBox,help,share,library,shareTools,foot);
  document.body.append(dialog);
  function update() {
    const active = done || running();
    launch.querySelector("span").textContent = active ? "Share" : "Install";
    offerBox.replaceChildren();
    if (active)
      offerBox.append(
        el(
          "p",
          running()
            ? "CCTC is running as an app."
            : "Installation accepted. Check your device for the CCTC icon.",
        ),
      );
    else if (offer)
      offerBox.append(
        btn(
          "Install CCTC",
          async () => {
            const request = offer;
            if (!request) return;
            offer = null;
            try {
              await request.prompt();
              const choice = await request.userChoice;
              if (choice?.outcome === "accepted") done = true;
            } catch {
              status.textContent =
                "Follow the steps above to install from your browser.";
            }
            update();
          },
          "solid",
        ),
      );
    help.open = !active && !offer;
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
    update();
  });
  window.addEventListener("appinstalled", () => {
    done = true;
    offer = null;
    update();
  });
  standalone.addEventListener?.("change", update);
  function show() {
    status.textContent = "";
    update();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  launch.onclick = $("shareApp").onclick = show;
  window.showInstall = show;
  update();
  window.cctcAfterOpening(() => {
    if (location.hash === "#login") $("login").click();
    if (location.hash === "#install") show();
  });
})();

