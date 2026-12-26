// Only the folder handle is remembered in IndexedDB. Entries live in the chosen file.
(() => {
  const host = document.createElement("dialog");
  host.id = "activities";
  host.setAttribute("aria-labelledby", "actTitle");
  host.innerHTML =
    '<header><button type="button" aria-label="Close My Activities">×</button><small>PERSONAL LIBRARY　 /　 ON THIS DEVICE</small><h2 id="actTitle">My Activities</h2></header><section></section>';
  document.body.append(host);
  const body = host.querySelector("section");
  const owner = () => (account.name ? String(account.uid || account.name) : "");
  const message = (s) => {
    const text = el("p", s, "actStatus");
    text.role = "status";
    return text;
  };
  const report = (s) => {
    body.querySelector(".actStatus")?.remove();
    body.prepend(message(s));
    host.scrollTop = 0;
  };
  let session,
    revision = 0,
    view = "All",
    search = "",
    date = "",
    current,
    limit = 30;
  const labels = {
    saved: "Save",
    unsaved: "Unsave",
    short: "Shortlist",
    unshort: "Remove from shortlist",
    read: "Mark read",
    unread: "Mark unread",
    hide: "Mark read & remove",
    restore: "Restore",
    undo: "Undo removal",
  };
  const tabs = [
    "All",
    "Saved",
    "Shortlisted",
    "Read",
    "Unread",
    "Removed",
    "History",
  ];
  function item(x, kind) {
    const fields = [
      kind,
      x.url,
      x.id,
      x.org || x.publisher,
      x.title,
      x.date,
      x.updated_at,
      x.updated,
      x.posted,
      x.doi,
      x.desc,
      x.description,
      x.summary,
      x.more,
      x.content,
      x.revision,
    ];
    const extra = CCTCEditions.facts(x);
    for(const name of ["title","org","date","updated_at","updated","posted","desc","description","summary","more","content","revision"])delete extra[name];
    if(x.editionKey)fields.push(x.editionKey);
    else if(Object.keys(extra).length)fields.push(JSON.stringify(extra));
    return {
      key: JSON.stringify(fields.map((v) => String(v ?? ""))),
      kind,
      title: String(x.title || "Untitled"),
      source: String(x.org || x.publisher || ""),
      url: String(x.url || ""),
      date: String(x.date || x.posted || ""),
    };
  }
  const active = () => session && owner() === session.owner && session.dir;
  const state = (i) => (active() ? session.byKey.get(i.key) : undefined);
  function stateFor(x, k) {
    return active() ? state(item(x, k)) : undefined;
  }
  function update() {
    revision++;
    render();
    dispatchEvent(new Event("activities-updated"));
  }
  function assertOwner(s) {
    if (s !== session || !s.owner || owner() !== s.owner)
      throw Error("Account changed");
  }
  function remember(s, write = false) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("cctc-folder-links", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("links");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        try {
          assertOwner(s);
          const tx = db.transaction("links", write ? "readwrite" : "readonly"),
            store = tx.objectStore("links");
          const req = write
            ? s.link
              ? store.put(s.link, s.file)
              : store.delete(s.file)
            : store.get(s.file);
          tx.oncomplete = () => resolve(req.result);
          tx.onabort = () => reject(tx.error);
        } catch (err) {
          reject(err);
        } finally {
          db.close();
        }
      };
    });
  }
  const access = { mode: "readwrite" };
  async function ready(s) {
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode("cctc-profile:" + s.owner),
    );
    s.file =
      "CCTC-" +
      Array.from(new Uint8Array(bytes), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join("") +
      ".json";
    s.link = await remember(s).catch(() => null);
    assertOwner(s);
    if (!s.link) return;
    const dir = s.link.handle;
    if (
      !dir.queryPermission ||
      (await dir.queryPermission(access)) === "granted"
    )
      await connect(s, dir, s.link.privateFolder, false);
  }
  function accountChanged() {
    if (session?.owner === owner()) return;
    const old = session;
    session = { owner: owner(), byKey: new Map(), loading: !!owner() };
    current = null;
    view = "All";
    search = date = "";
    host.close();
    body.replaceChildren();
    if (old?.dir) queueMicrotask(update);
    const s = session;
    if (!s.owner) return;
    ready(s)
      .catch(() => {
        s.warning = "Folder locked or unavailable. Enter a passphrase if encrypted, then reconnect.";
      })
      .finally(() => {
        if (s !== session) return;
        s.loading = false;
        if (host.open) paint();
      });
  }
  addEventListener("cctc-user-changed", accountChanged);
  const blank = () => ({ version: 1, entries: [], history: [] });
  async function read(s, dir) {
    let handle;
    try {
      handle = await dir.getFileHandle(s.file);
    } catch (err) {
      if (err.name === "NotFoundError" && !s.existing) return blank();
      throw err;
    }
    const result=await ActivityVault.unpack(await (await handle.getFile()).text(),s.file,s.access,s.unlock);
    s.access=result.access;
    return validate(s,result.db);
  }
  function validate(s,parsed){
    if (
      parsed.version !== 1 ||
      parsed.profile !== s.file ||
      !Array.isArray(parsed.entries) ||
      !Array.isArray(parsed.history) ||
      parsed.entries.some(
        (e) =>
          typeof e?.key !== "string" ||
          !["title", "kind", "source", "url", "date", "at"].every(
            (k) => typeof e[k] === "string",
          ),
      ) ||
      parsed.history.some(
        (e) =>
          typeof e?.key !== "string" ||
          !Object.hasOwn(labels, e.action) ||
          typeof e.at !== "string",
      ) ||
      new Set(parsed.entries.map((e) => e.key)).size !== parsed.entries.length
    )
      throw Error("Invalid file");
    return parsed;
  }
  function apply(s, db) {
    s.db = db;
    s.byKey = new Map(db.entries.map((e) => [e.key, e]));
    update();
  }
  async function connect(s, dir, privateFolder, save = true, unlock="") {
    assertOwner(s);
    const candidate={...s,existing:false,unlock,access:dir===s.dir?s.access:null};
    const db=await read(candidate,dir);
    assertOwner(s);
    s.access=candidate.access;
    assertOwner(s);
    s.dir = dir;
    s.link = { handle: dir, privateFolder };
    s.existing = !!db.profile;
    s.warning = "";
    if (save)
      await remember(s, true).catch(() => {
        s.warning =
          "Reconnect this folder next time. Your file stays on this device.";
      });
    assertOwner(s);
    apply(s, db);
  }
  async function choose(type) {
    const s = session;
    if (s.busy) return;
    s.busy = true;
    const input=body.querySelector("#unlockActivity");
    const unlock=input?.value||"";
    if(input) input.value="";
    try {
      let dir;
      if (type === "pick")
        dir = await showDirectoryPicker({
          id: "cctc-activities",
          mode: "readwrite",
        });
      if (type === "private")
        dir = await (
          await navigator.storage.getDirectory()
        ).getDirectoryHandle("CCTC Activities", { create: true });
      if (type === "again") {
        dir = s.link.handle;
        if (
          dir.requestPermission &&
          (await dir.requestPermission(access)) !== "granted"
        )
          throw Error("Denied");
      }
      await connect(
        s,
        dir,
        type === "private" || (type === "again" && s.link.privateFolder),true,unlock,
      );
      paint("Folder connected. Choose an action to save it here.");
    } catch (e) {
      if (s === session)
        report(
          e.name === "AbortError"
            ? "No folder selected."
            : "Could not open this folder. Check access, file or passphrase. No file was replaced.",
        );
    } finally {
      s.busy = false;
    }
  }
  async function change(i, action) {
    const s = session;
    if (s.busy) return;
    if (!active()) {
      paint();
      return;
    }
    if (
      (action === "delete" || action === "clear") &&
      !confirm(
        action === "clear"
          ? "Delete ALL activity records for this profile in this folder? Removed posts will return. This cannot be undone."
          : "Delete this item and its entire local history? This cannot be undone.",
      )
    )
      return;
    s.busy = true;
    const write = async () => {
      assertOwner(s);
      const dir = s.dir,
        db = await read(s, dir);
      assertOwner(s);
      const at = new Date().toISOString();
      if (action === "clear") {
        db.entries = [];
        db.history = [];
      } else {
        const old = db.entries.find((x) => x.key === i.key);
        db.entries = db.entries.filter((x) => x.key !== i.key);
        if (action === "delete") {
          db.history = db.history.filter((x) => x.key !== i.key);
        } else {
          if (
            !old &&
            ["restore", "undo", "unsaved", "unshort"].includes(action)
          )
            throw Error("Changed");
          const next = { ...i, ...old, at };
          switch (action) {
            case "saved":
            case "unsaved":
              next.saved = action === "saved";
              break;
            case "short":
            case "unshort":
              next.short = action === "short";
              break;
            case "read":
            case "unread":
              next.read = action === "read";
              break;
            case "hide":
              if (!next.hidden) next.wasRead = !!next.read;
              next.read = next.hidden = true;
              break;
            case "restore":
            case "undo":
              next.hidden = false;
              if (action === "undo") next.read = !!next.wasRead;
              delete next.wasRead;
              break;
            default:
              throw Error("Unknown action");
          }
          db.entries.unshift(next);
          db.history.unshift({ key: i.key, action, at });
        }
      }
      await persist(s,db,s.access);
    };
    try {
      if (navigator.locks) await navigator.locks.request(s.file, write);
      else await write();
      if (s !== session) return;
      if (["clear", "delete"].includes(action)) current = null;
      if (!host.open) return;
      paint(
        action === "clear"
          ? "Local history cleared."
          : action === "delete"
            ? "Activity deleted."
            : action === "hide"
              ? "Removed only this version. Future updates are still welcome."
              : "Updated in this folder.",
      );
      if (action === "hide") {
        const undo = btn("Undo removal", () => change(i, "undo"));
        body.querySelector(".actStatus").append(" ", undo);
      }
    } catch (e) {
      if (s === session)
        report(
          "Could not save. Check the folder, access and available space. Reopen your original folder before trying again.",
        );
    } finally {
      s.busy = false;
    }
  }
  async function persist(s,db,key){
      assertOwner(s);
      const dir=s.dir;
      db.profile = s.file;
      const text=await ActivityVault.seal(db,key);
      assertOwner(s);
      const f = await dir.getFileHandle(s.file, { create: !s.existing });
      assertOwner(s);
      const stream = await f.createWritable();
      try {
        await stream.write(text);
        assertOwner(s);
        await stream.close();
      } catch (e) {
        await stream.abort().catch(() => {});
        throw e;
      }
      assertOwner(s);
      s.existing = true;
      s.access=key;
      apply(s,db);
  }
  function passBox(label,id){
    const input=el("input");
    input.type="password";input.id=id;input.placeholder=label;
    input.autocomplete="off";input.setAttribute("aria-label",label);
    return input;
  }
  function protect(s,storage){
    const code=passBox("New passphrase · 12 or more characters","activitySecret");
    const confirmCode=passBox("Repeat new passphrase","activityConfirm");
    const file=el("input");file.type="file";file.accept=".json";file.ariaLabel="Local backup file";
    const backupCode=passBox("Backup passphrase if encrypted","backupSecret");
    const action=async work=>{
      if(s.busy)return;
      s.busy=true;
      const run=async()=>{assertOwner(s);const db=await read(s,s.dir);assertOwner(s);await work(db)};
      try{if(navigator.locks)await navigator.locks.request(s.file,run);else await run()}
      catch{if(session===s)report("Could not finish. Check your profile, file access and passphrase. Keep the original backup.")}
      finally{s.busy=false;code.value=confirmCode.value=backupCode.value=""}
    };
    const backup=async db=>{
      if(!db.profile)throw Error("Empty");
      const text=await ActivityVault.seal(db,s.access);
      assertOwner(s);
      const link=el("a");link.download="CCTC-backup-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";
      link.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    storage.append(el("h3",s.access?"Encrypted on this device":"Protect this file"),
      el("p","Use a long, unique passphrase. Keep it safe. It cannot be reset. Older copies stay as they were. Closing this tab or signing out locks the file."),
      code,confirmCode,btn(s.access?"Change passphrase":"Enable encryption",()=>action(async db=>{
        if(code.value.length<12||code.value!==confirmCode.value)return report("Enter the same passphrase twice, at least 12 characters.");
        const key=await ActivityVault.create(code.value);
        await persist(s,db,key);
        paint("Encrypted. Use this passphrase when you reconnect.");
      })));
    if(s.access)storage.append(btn("Lock now",()=>{
      if(s.busy)return;
      s.access=null;s.dir=null;s.db=null;s.byKey.clear();current=null;update();
      paint("Locked. Enter your passphrase and reconnect.");
    }));
    storage.append(el("h3","Backup and recovery"),
      el("p","Download to a private folder. Restore replaces this profile’s current history after confirmation. Use a new empty folder to recover a damaged file. The backup keeps its own protection."),
      btn("Download backup",()=>action(async db=>{if(!db.profile)return report("Save a record first.");await backup(db)})),file,backupCode,
      btn("Restore backup",()=>action(async db=>{
        const selected=file.files[0];if(!selected)return report("Select a local backup first.");
        const value=await ActivityVault.unpack(await selected.text(),s.file,null,backupCode.value);
        const restored=validate(s,value.db);
        assertOwner(s);
        if(!confirm("Restore "+restored.entries.length+" entries and "+restored.history.length+" actions? This replaces your current local history. Save a backup first."))return;
        await persist(s,restored,s.access||value.access);
        paint("Restored this profile’s local history.");
      })));
  }
  function controls(i) {
    const entry = state(i) || {},
      box = el("div", "", "actRow");
    for (const action of [
      entry.saved ? "unsaved" : "saved",
      entry.short ? "unshort" : "short",
      entry.read ? "unread" : "read",
      entry.hidden ? "restore" : "hide",
    ]) {
      const b = btn(
        labels[action],
        () => change(i, action),
        action === "saved" ? "solid" : "",
      );
      b.dataset.activity = action;
      box.append(b);
    }
    return box;
  }
  function card(i, log) {
    const e = state(i) || {},
      line = el("article", "", "actCard");
    const status = [
      e.saved && "Saved",
      e.short && "Shortlisted",
      e.at ? (e.read ? "Read" : "Unread") : "Choose an action",
      e.hidden && "Removed",
    ]
      .filter(Boolean)
      .join(" · ");
    line.append(
      el("small", [i.kind, i.source, i.date].filter(Boolean).join(" · ")),
      el("h3", i.title),
      el("p", status),
    );
    if (/^https:\/\//i.test(i.url)) line.append(link("Open source", i.url));
    if (!log) line.append(controls(i));
    if (e.at)
      line.append(
        el(
          "small",
          (log ? labels[log.action] + " · " : "") +
            new Date(log?.at || e.at).toLocaleString(),
        ),
      );
    if (!log && e.at)
      line.append(btn("Delete record", () => change(i, "delete"), "actDelete"));
    return line;
  }
  function paint(note = "") {
    body.replaceChildren();
    host.scrollTop = 0;
    const s = session;
    if (!owner()) {
      body.append(
        el("h3", "A private space for your reading"),
        el("p", "Please sign in or create an account to use My Activities."),
        btn(
          "Sign in or create account",
          () => {
            host.close();
            showAuth();
          },
          "solid",
        ),
      );
      return;
    }
    if (s.loading) {
      body.append(message("Checking folder access…"));
      return;
    }
    if (note || s.warning) body.append(message(note || s.warning));
    if (!active()) {
      body.append(
        el("h3", "Connect a folder on this device"),
        el(
          "p",
          "Choose or create a private folder outside OneDrive, iCloud or other sync services. Each profile uses a separate file. Use Manage this folder to encrypt it. CCTC does not upload your activity history.",
        ),
      );
      body.append(passBox("Passphrase for an encrypted file only","unlockActivity"));
      if (s.link)
        body.append(
          btn(
            "Reconnect " + s.link.handle.name,
            () => choose("again"),
            "solid",
          ),
        );
      if (window.showDirectoryPicker)
        body.append(
          btn("Choose or create folder", () => choose("pick"), "solid"),
        );
      else
        body.append(
          el(
            "p",
            "This browser does not offer the folder picker. Try desktop Edge or Chrome for a folder on your drive.",
          ),
        );
      if (navigator.storage?.getDirectory)
        body.append(
          el(
            "p",
            "Alternative · A folder inside this app on this device. Clearing site data, removing the app or storage cleanup can erase it. It is separate from folders on your drive.",
          ),
          btn("Use app-local folder", () => choose("private")),
        );
      return;
    }
    body.append(
      el(
        "small",
        "Local only · " +
          s.dir.name +
          (s.link.privateFolder ? " · App storage" : " · Selected folder"),
      ),
    );
    if (current) {
      body.append(
        card(current),
        btn("Browse My Activities", () => {
          current = null;
          view = "All";
          paint();
        }),
      );
      return;
    }
    const storage = el("details");
    storage.append(
      el("summary", "Manage this folder"),
      el(
        "p",
        "Only the folder link is remembered by the browser. Records are stored in " +
          s.file +
          ". Disconnecting keeps the file. Switching folders does not move records. Existing account applications and legacy bookmarks are separate.",
      ),
      btn("Reload file", () => choose("again")),
      btn("Disconnect folder", async () => {
        if (s.busy) return;
        s.busy = true;
        s.link = null;
        try {
          await remember(s, true);
        } catch {
          if (session === s)
            report("Could not forget this link. Check browser permissions.");
          return;
        } finally {
          s.busy = false;
        }
        if (session !== s) return;
        session = null;
        accountChanged();
        update();
        open();
      }),
      btn("Clear history", () => change(null, "clear"), "actDelete"),
    );
    protect(s,storage);
    body.append(storage);
    const tabsBar = el("div", "", "actRow"),
      q = el("input"),
      day = el("input"),
      list = el("div");
    for (const key of tabs) {
      const b = btn(key, () => {
        view = key;
        limit = 30;
        paint();
      });
      b.setAttribute("aria-pressed", key === view);
      tabsBar.append(b);
    }
    q.type = "search";
    q.placeholder = "Search title or source";const order=el("select");order.ariaLabel="Order activities";order.add(new Option("Newest first","new"));order.add(new Option("Oldest first","old"));order.onchange=()=>{limit=30;draw()};
    q.value = search;
    q.ariaLabel = q.placeholder;
    day.type = "date";
    day.value = date;
    day.ariaLabel = "Activity date";
    const row = el("div", "", "actRow");
    row.append(
      q,
      day,
      btn("Reset", () => {
        date = search = "";
        limit = 30;
        paint();
      }),
    );
    row.append(order);body.append(tabsBar, row, list);
    function draw() {
      search = q.value;
      date = day.value;
      list.replaceChildren();
      const history = view === "History";
      const items = (history ? s.db.history : s.db.entries).filter((v) => {
        const e = s.byKey.get(v.key);
        if (
          !e ||
          ![e.title, e.source, e.url]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase().trim())
        )
          return false;
        if (
          date &&
          new Date(v.at).toDateString() !==
            new Date(date + "T12:00").toDateString()
        )
          return false;
        return {
          All: true,
          History: true,
          Saved: e.saved,
          Shortlisted: e.short,
          Read: e.read,
          Unread: !e.read,
          Removed: e.hidden,
        }[view];
      });
      items.sort((a,b)=>(order.value==="new"?-1:1)*(new Date(a.at)-new Date(b.at)));
      list.append(
        el(
          "p",
          items.length
            ? items.length +
                (history
                  ? (items.length === 1 ? " action" : " actions") +
                    " · badges show current status"
                  : items.length === 1
                    ? " item"
                    : " items")
            : "No matching activities. Use Save or Mark read on a post to start.",
        ),
      );
      for (const v of items.slice(0, limit))
        list.append(card(s.byKey.get(v.key), history ? v : null));
      if (items.length > limit)
        list.append(
          btn("Show more", () => {
            limit += 30;
            draw();
          }),
        );
    }
    q.oninput = day.oninput = () => {
      limit = 30;
      draw();
    };
    draw();
  }
  function open(i = null) {
    accountChanged();
    current = i;
    view = "All";
    limit = 30;
    search = date = "";
    paint();
    if (!host.open) host.showModal();
  }
  host.querySelector("header button").onclick = () => host.close();
  function button(x, kind) {
    const i = item(x, kind),
      e = state(i);
    const b = btn(
      [e?.saved && "Saved", e?.short && "Shortlisted", e?.read && "Read"]
        .filter(Boolean)
        .join(" · ") || "Save / read",
      () => open(i),
      "actTrigger",
    );
    b.title = "My Activities · " + i.title;
    b.setAttribute("aria-haspopup", "dialog");
    return b;
  }
  window.activities = {
    open,
    button,
    item,
    stateFor,
    get revision() {
      return revision;
    },
    hidden: (x, k) => !!stateFor(x, k)?.hidden,
    shortlist(x) {
      const i = item(x, "Opportunity");
      open(i);
      if (active()) change(i, "short");
    },
    unshort(x) {
      const i = item(x, "Opportunity");
      open(i);
      if (active()) change(i, "unshort");
    },
  };
})();
