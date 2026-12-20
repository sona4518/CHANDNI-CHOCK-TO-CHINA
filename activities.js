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
        s.warning = "Folder unavailable. Reconnect to read your file.";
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
    const parsed = JSON.parse(await (await handle.getFile()).text());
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
  async function connect(s, dir, privateFolder, save = true) {
    assertOwner(s);
    const db = await read({ ...s, existing: false }, dir);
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
        type === "private" || (type === "again" && s.link.privateFolder),
      );
      paint("Folder connected. Choose an action to save it here.");
    } catch (e) {
      if (s === session)
        report(
          e.name === "AbortError"
            ? "No folder selected."
            : "Could not open this folder. Check access and file format. No file was replaced.",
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
      db.profile = s.file;
      const f = await dir.getFileHandle(s.file, { create: !s.existing });
      assertOwner(s);
      const stream = await f.createWritable();
      try {
        await stream.write(JSON.stringify(db));
        assertOwner(s);
        await stream.close();
      } catch (e) {
        await stream.abort().catch(() => {});
        throw e;
      }
      assertOwner(s);
      s.existing = true;
      apply(s, db);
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
          "Choose or create a private folder outside OneDrive, iCloud or other sync services. Each profile uses its own readable JSON file. Anyone with file access can read it. CCTC does not upload your activity history.",
        ),
      );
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
    q.placeholder = "Search title or source";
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
    body.append(tabsBar, row, list);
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
