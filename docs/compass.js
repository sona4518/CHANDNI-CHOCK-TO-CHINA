// Compass. Separate local work per account and country, no uploads of drafts.
(() => {
  const pages = [
    [
      "funding",
      "Scholarship finder",
      "Match the actual wording of an award to your plans.",
    ],
    [
      "draft",
      "Document review",
      "Check a draft against the call before you submit.",
    ],
    [
      "faculty",
      "Supervisor finder",
      "Follow a research question from a department to a paper.",
    ],
    [
      "academy",
      "Language academy",
      "Practise in both directions, then revisit difficult words.",
    ],
    [
      "papers",
      "Research workspace",
      "Turn a reading list into evidence for your argument.",
    ],
    [
      "stories",
      "Student experiences",
      "Look for first-hand advice and separate it from official rules.",
    ],
    [
      "health",
      "Source reliability",
      "See what was checked, what went quiet and where to follow up.",
    ],

    [
      "books",
      "Book watch",
      "Find forthcoming books and new editions on Chinese media.",
    ],
    [
      "notices",
      "China notices",
      "Read original calls in Chinese and English. A listing date is not a closing date.",
    ],
    [
      "cnki",
      "Chinese journals",
      "Follow public tables of contents and check coverage directly.",
    ],
  ];
  const dialog = document.createElement("dialog");
  dialog.id = "compass";
  dialog.setAttribute("aria-label", "Student tools");
  const menu = document.createElement("div");
  menu.id = "studentTools";
  const html = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const link = (url, text) =>
    /^https:\/\/[^/\s]+/i.test(url)
      ? '<a target="_blank" rel="noopener noreferrer" href="' +
        html(url) +
        '">' +
        html(text) +
        " ↗</a>"
      : "";
  const nav = () =>
    pages
      .map(
        ([key, title], i) =>
          '<button data-view="' +
          key +
          '"><small>' +
          String(i + 1).padStart(2, "0") +
          "</small>" +
          title +
          "</button>",
      )
      .join("");
  const chooser=document.createElement("dialog");
  chooser.id="chooseTools";
  chooser.setAttribute("aria-labelledby","toolsHeading");
  menu.innerHTML='<button class="toolsClose" aria-label="Close">×</button><h2 id="toolsHeading">Student tools</h2><p>Choose a task. Each tool includes a field tip to get you started.</p><div>'+pages.map(([id,title,detail],i)=>
    '<button data-view="'+id+'"><small>'+String(i+1).padStart(2,'0')+'</small><span>'+html(title)+'<em>'+html(detail)+'</em></span></button>').join("")+'</div>';
  chooser.append(menu);
  document.body.append(chooser);
  document.getElementById("toolsOpen").onclick=()=>{chooser.showModal();chooser.scrollTop=0};
  dialog.innerHTML =
    '<div class="cp-head"><button id="cpClose" aria-label="Close student tools">×</button><small id="cpLabel"></small><h2 id="cpTitle"></h2><p id="cpLead"></p></div><div class="cp-tabs">' +
    nav() +
    '</div><div id="cpMain"></div><footer id="cpBottom">Your plans and notes stay in this browser. Export them before switching devices.</footer>';
  const guidance=[
    ["Start with a deal-breaker","Check nationality, degree level and intake year first. A perfect essay cannot move an age limit."],
    ["Read like a reviewer","List every required document and word limit. Compare the draft paragraph by paragraph. Leave passport numbers out."],
    ["Write a specific first line","Pick a recent paper and identify one question it leaves open. Confirm current supervision on the department page."],
    ["Try the reverse direction","Say the answer before revealing it, then explain it back in your own language. Your future self likes short reviews."],
    ["Build an argument","For each source, record one claim, the evidence behind it and a limitation. Compare two findings that disagree."],
    ["Date the advice","Ask which campus and intake the writer attended. A useful anecdote can be a terrible deadline."],
    ["A quiet page is not a closed call","When an update is missing, check the latest notice on the university site and note the date you visited."],
    ["Check the edition","Compare ISBN, format, publisher and publication date. A new cover is not always a new book."],
    ["Two dates to look for","发布日期 is the publication date. 截止日期 is the deadline. Check the time zone and any extension notice."],
    ["Follow the original title","Search a Chinese journal title with its issue number. Compare authors, pages and DOI before citing."]
  ];
  const guide=document.createElement("details");guide.className="toolGuide";
  guide.append(document.createElement("summary"),document.createElement("p"));
  dialog.querySelector(".cp-head").after(guide);
  const previous=document.createElement("button");
  previous.textContent="← All tools";previous.className="toolReturn";
  previous.onclick=()=>{dialog.close();chooser.showModal();menu.querySelector('[data-view="'+active+'"]')?.focus()};
  dialog.querySelector(".cp-head").insertBefore(previous,dialog.querySelector("#cpLabel"));
  document.body.append(dialog);
  const $ = (id) => dialog.querySelector("#" + id);
  function addDates(target,refresh){
    const block=document.createElement("div");
    $(target).before(block);Fresh.mount(block);
    block.onchange=()=>refresh();
    block.onclick=e=>{if(e.target.closest("button"))refresh()};
  }
  const panel = $("cpMain");
  const number = (x) =>
    new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(x);
  const input = (id, label, v = "", type = "text", attrs = "") =>
    "<label>" +
    html(label) +
    '<input id="' +
    id +
    '" type="' +
    type +
    '" value="' +
    html(v) +
    '" ' +
    attrs +
    "></label>";
  const memo = (id, label, v = "", rows = 4) =>
    "<label>" +
    html(label) +
    '<textarea rows="' +
    rows +
    '" id="' +
    id +
    '">' +
    html(v) +
    "</textarea></label>";
  const select = (id, label, opts, v) =>
    "<label>" +
    html(label) +
    '<select id="' +
    id +
    '">' +
    opts
      .map(
        (a) =>
          "<option " +
          (a === v ? "selected" : "") +
          ">" +
          html(a) +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const btn = (id, label, solid = false) =>
    '<button id="' +
    id +
    '" ' +
    (solid ? 'class="solid"' : "") +
    ">" +
    html(label) +
    "</button>";
  const words = (x) => [
    ...new Set(
      String(x || "")
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((x) => x.length > 1),
    ),
  ];
  const info = (title, body) =>
    "<article><h3>" + html(title) + "</h3><p>" + html(body) + "</p></article>";
  const download = (body, name) =>
    campus.download(body, "CCTC-" + name + ".txt");
  const todayKey = () => new Intl.DateTimeFormat("sv-SE").format(new Date());
  let country,
    owner,
    openingHash,
    run = 0,
    active,
    abort;
  const key = (n) => "compass14:" + country + ":" + n;
  const get = (n, v) => trip.pref(key(n), v);
  function save(n, v) {
    if (owner !== trip.who() || country !== place) {
      dialog.close();
      return false;
    }
    try {
      trip.savePref(key(n), v);
      return true;
    } catch {
      $("cpBottom").textContent =
        "Storage full or blocked. Export your work before closing.";
      return false;
    }
  }
  const note = (id, t) => {
    $(id).textContent = t;
  };
  const val = (id) => $(id).value.trim();
  function show(page, params) {
    const idx = pages.findIndex((p) => p[0] === page);
    if (idx < 0) return;
    cancel();
    panel.oninput = null;
    const seq = ++run;
    owner = trip.who();
    country = place;
    openingHash = location.hash;
    active = page;
    dialog.dataset.view = page;
    const [, title, lead] = pages[idx];
    note("cpTitle", title);
    note("cpLead", lead);
    guide.open=false;
    guide.firstElementChild.textContent="Field tip  ·  "+guidance[idx][0];
    guide.lastElementChild.textContent=guidance[idx][1];
    note(
      "cpLabel",
      "CCTC   /   " +
        (country === "JP" ? "JAPAN" : "CHINA") +
        "     ·     " + (document.body.hasAttribute("data-minimal") ? (page==="books"?"02":"01")+" / 2" : String(idx + 1).padStart(2, "0")+" / "+pages.length),
    );
    for (const button of dialog.querySelectorAll("[data-view]"))
      button.setAttribute("aria-pressed", String(page === button.dataset.view));
    panel.innerHTML = '<p role="status">Opening…</p>';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    const tab = dialog.querySelector('[data-view="' + page + '"]');
    tab.parentElement.scrollLeft = tab.offsetLeft - 18;
    Promise.resolve()
      .then(() => {
        if (valid(seq))
          return [
            funding,
            draft,
            faculty,

            academy,
            papers,
            stories,
            health,
            library,
            library,
            library,
          ][idx](seq, params);
      })
      .catch((e) => {
        if (!valid(seq)) return;
        panel.innerHTML =
          info(
            "This tool could not open",
            "Check the connection, then retry. Other tools remain available.",
          ) + btn("cpRetry", "Try again");
        $("cpRetry").onclick = () => show(page, params);
        console.warn("Student tools", page, e.message);
      });
  }
  function valid(id) {
    return (
      dialog.open && run === id && trip.who() === owner && country === place
    );
  }
  function cancel() {
    run++;
    abort?.abort();
    abort = null;
    if (active === "academy") window.speechSynthesis?.cancel();
  }
  function click(e) {
    const button = e.target.closest("[data-view]");
    if (button?.tagName === "BUTTON") show(button.dataset.view);
  }
  menu.onclick = e=>{if(e.target.closest("button")){chooser.close();click(e)}};
  dialog.querySelector(".cp-tabs").onclick = click;
  $("cpClose").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    cancel();
    panel.replaceChildren();
    // WebKit may deliver close after a new fragment navigation but before hashchange.
    if (openingHash === location.hash && openingHash.startsWith("#tools/"))
      history.replaceState(
        null,
        "",
        location.pathname + location.search + "#Explore",
      );
  });
  window.addEventListener("radar-out", () => dialog.close());
  const deep = () => {
    if (location.hash.startsWith("#tools/")) show(location.hash.split("/")[1]);
  };
  addEventListener("hashchange", deep);
  window.cctcAfterOpening(deep);
  window.studyTools = show;

  let fresh,
    refreshAt = 0;
  async function discoveryCatalogue() {
    if (Date.now() > refreshAt) {
      fresh = null;
      refreshAt = Date.now() + 3600000;
    }
    if (!fresh)
      fresh = (async () => {
        const remote =
          "https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/discovery.json";
        async function readData(src) {
          const r = await fetch(src, {
            cache: "no-store",
            signal: AbortSignal.timeout?.(6000),
          });
          if (!r.ok) throw Error("Missing file");
          const data = await r.json();
          if (
            !Array.isArray(data.checks) ||
            !Array.isArray(data.books) ||
            !Array.isArray(data.notices)
          )
            throw Error("Unreadable catalogue");
          return data;
        }
        const local = readData("discovery.json").catch(() => null);
        if (
          location.hostname === "sona4518.github.io" ||
          (!["localhost", "127.0.0.1"].includes(location.hostname) &&
            location.protocol !== "http:")
        ) {
          try {
            const live = await readData(remote),
              old = await local;
            return old?.updated > live.updated ? old : live;
          } catch {}
        }
        const doc = await local;
        if (!doc) throw Error("No saved catalogue");
        return doc;
      })().catch((e) => {
        fresh = null;
        throw e;
      });
    return fresh;
  }
  function ageGroup(b) {
    const s = b.date,
      now = today(),
      start = s.length === 4 ? s + "-01-01" : s.length === 7 ? s + "-01" : s;
    const end =
      s.length === 4
        ? s + "-12-31"
        : s.length === 7
          ? new Date(Date.UTC(+s.slice(0, 4), +s.slice(5), 0))
              .toISOString()
              .slice(0, 10)
          : s;
    if (start > now) return "Forthcoming";
    if (end > now) return "Date to confirm";
    if (Date.parse(now) - Date.parse(start) <= 90 * 86400000)
      return "Recent release";
    if (Date.parse(now) - Date.parse(b.seen) <= 30 * 86400000)
      return "New to index";
    return "Backlist";
  }
  async function library(id) {
    const d = await discoveryCatalogue();
    if (!valid(id)) return;
    const kind = active,
      isBooks = kind === "books",
      isCN = kind === "notices",
      group = isBooks ? "Books" : isCN ? "Notices" : "Journals",
      pinKey = "discovery-" + kind,
      pins = new Set(get(pinKey, [])),
      checks = d.checks.filter((a) => a.group === group);
    const classify = (a) =>
      isBooks
        ? ageGroup(a)
        : isCN
          ? a.type
          : a.curated
            ? "Selected paper"
            : "Table of contents";
    const subjects = [
      ["新闻","新聞","xin wen","xinwen","journalism"],
      ["传媒","傳媒","chuan mei","chuanmei","mass media"],
      ["媒体","媒體","mei ti","meiti","media"],
      ["传播","傳播","chuan bo","chuanbo","communication"],
      ["电视","電視","dian shi","dianshi","television"],
      ["广播","廣播","guang bo","guangbo","broadcasting"],
      ["报纸","報紙","bao zhi","baozhi","newspapers"],
      ["舆论","輿論","yu lun","yulun","public opinion"],
      ["中国","中國","zhong guo","zhongguo","china"]
    ];
    const bookIndex = new Map();
    const data = isBooks ? d.books : isCN ? d.notices : d.toc;
    const initial = get("query-" + kind, "");
    const cats = isBooks
      ? [
          "All dates",
          "Forthcoming",
          "Recent release",
          "New to index",
          "Date to confirm",
          "Backlist",
        ]
      : ["All topics", "Funding", "Admissions"];
    const directory = checks
      .map(
        (a) =>
          "<p>" +
          link(a.url, a.name) +
          " · " +
          html(a.count ? a.count + " leads" : a.issue) +
          " · " +
          html(a.attempted) +
          (a.last && a.last !== a.attempted
            ? " · last match " + html(a.last)
            : "") +
          "</p>",
      )
      .join("");
    panel.innerHTML =
      '<div class="cp-grid">' +
      input(
        "libTerm",
        isBooks ? "Title, ISBN, author or press" : "Source or title",
        initial,
        "search",
      ) +
      (isBooks || isCN
        ? select(
            "libType",
            isBooks ? "Publication window" : "Notice type",
            cats,
          ) +
          select("libLang", "Original language", [
            "All languages",
            "Chinese",
            "Other languages",
          ])
        : "") +
      select("libSet", "Collection", [
        "All results",
        "Saved",
        "Found this week",
      ]) +
      "</div>" +
      '<div class="cp-row">' +
      btn("libPinSearch", "Remember search") +
      btn("libExport", "Export saved ↓") +
      btn("libReset", "Clear filters") +
      "</div>" +
      '<p id="libNote" role="status"></p><details class="shelfDirectory"><summary>' +
      html(group) +
      " · " +
      checks.length +
      " sources or queries · " +
      html(d.updated) +
      "</summary><p>Only public metadata is checked. Empty or unreachable sources need an independent check.</p>" +
      directory +
      "</details>" +
      (!isBooks && !isCN
        ? "<p>" +
          link(
            "https://www.cnki.net/",
            "China National Knowledge Infrastructure",
          ) +
          " · Search by Chinese title in your library. These records include editorial selections from public journal listings. CCTC has no access to your institution’s subscriptions.</p>"
        : "") +
      '<p id="libStats" role="status"></p><div id="libCards"></div>' +
      btn("libMore", "Show 16 more");
    let n = 16,
      results = [];
    addDates("libStats",draw);
    function draw(reset = true) {
      if (reset) n = 16;
      const q = val("libTerm")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/(\d)-(?=\d)/g, "$1")
        .split(/\s+/);
      results = data.filter((a) => {
        const lang = a.lang === "zh" || /[\u4e00-\u9fff]/.test(a.title);
        const blob = [
          a.title,
          a.org,
          a.description,
          a.publisher,
          ...(a.authors || []),
          ...(a.editors || []),
          ...(a.isbn || []),
          a.doi,
          a.source,
        ]
          .join(" ")
          .normalize("NFKC")
          .toLowerCase();
        if(isBooks && !bookIndex.has(a)){
          const title=a.title.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
          const expanded=subjects.filter(group=>group.some(t=>title.includes(t))).flat();
          bookIndex.set(a,[blob,title,...expanded].join(" "));
        }
        return (
          (val("libSet")==="Saved"||Fresh.applies(a.posted||a.date)) && q.every((w) => (bookIndex.get(a)||blob).includes(w)) &&
          (!$("libType") ||
            val("libType") === cats[0] ||
            classify(a) === val("libType")) &&
          (!$("libLang") ||
            val("libLang") === "All languages" ||
            (val("libLang") === "Chinese") === lang) &&
          (val("libSet") === "All results" ||
            (val("libSet") === "Saved"
              ? pins.has(a.url)
              : Date.parse(today()) - Date.parse(a.seen) < 7 * 86400000))
        );
      });
      note(
        "libStats",
        results.length +
          " results · " +
          pins.size +
          " saved · " +
          d.updated +
          " snapshot",
      );
      $("libCards").innerHTML =
        results
          .slice(0, n)
          .map(
            (a, i) =>
              "<article><small>" +
              html(classify(a)) +
              "　/　" +
              html(isBooks ? a.date : a.org) +
              "　·　Found " +
              html(a.seen) +
              "</small><h3>" +
              html(a.title) +
              "</h3>" +
              (isBooks
                ? "<p>" +
                  html(
                    [
                      a.authors?.join(", "),
                      a.editors?.length
                        ? "Edited by " + a.editors.join(", ")
                        : "",
                      a.publisher,
                      a.kind,
                      a.source,
                    ]
                      .filter(Boolean)
                      .join("　·　"),
                  ) +
                  "</p><p>" +
                  html(
                    a.description ||
                      "See the catalogue for the synopsis and full credits.",
                  ) +
                  "</p><p>" +
                  html(
                    [
                      a.isbn?.length ? "ISBN " + a.isbn.join(" / ") : "",
                      a.doi ? "DOI " + a.doi : "",
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  ) +
                  "</p>"
                : "<p>" +
                  html(
                    [
                      a.posted
                        ? "Posted " + a.posted
                        : "Posting date unconfirmed",
                      a.curated ? "Curated reference" : "Last listed " + a.last,
                      isCN
                        ? "Check eligibility and closing date with the institution."
                        : "Check issue and author details on the journal page.",
                    ].join(" · "),
                  ) +
                  "</p>") +
              '<div class="cp-row">' +
              link(a.url, isBooks ? "Look up edition" : "Read original") +
              '<button data-book="' +
              i +
              '" aria-pressed="' +
              pins.has(a.url) +
              '">' +
              (pins.has(a.url) ? "Saved ✓" : "Save") +
              "</button></div></article>",
          )
          .join("") ||
        info(
          "No matching entries",
          "Change filters or open a source directly above. Gaps in indexing do not mean that nothing was published.",
        );
      $("libMore").hidden = results.length <= n;
    }
    $("libCards").onclick = (e) => {
      const b = e.target.closest("[data-book]");
      if (!b) return;
      const a = results[+b.dataset.book];
      if (pins.has(a.url)) pins.delete(a.url);
      else pins.add(a.url);
      if (storePins()) draw(false);
      function storePins() {
        return save(pinKey, [...pins]);
      }
    };
    $("libMore").onclick = () => {
      n += 16;
      draw(false);
    };
    $("libReset").onclick = () => {
      $("libTerm").value = "";
      panel.querySelectorAll("select").forEach((e) => (e.selectedIndex = 0));
      draw();
    };
    $("libPinSearch").onclick = () => {
      if (save("query-" + kind, val("libTerm")))
        note("libNote", "Search remembered on this device.");
    };
    $("libExport").onclick = () => {
      const entries = data.filter((a) => pins.has(a.url));
      if (!entries.length) return note("libNote", "Save a result first.");
      download(
        entries
          .map((a) =>
            [
              a.title,
              a.org,
              (a.authors || []).join(", "),
              a.editors?.length ? "Edited by " + a.editors.join(", ") : "",
              a.publisher,
              a.date || a.posted,
              a.isbn?.join(", "),
              a.doi,
              a.url,
              "First seen " + a.seen,
            ]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n\n"),
        kind,
      );
    };
    panel
      .querySelectorAll("input,select")
      .forEach((e) => (e.oninput = () => draw()));
    draw();
  }

  async function funding(id) {

    const profile = trip.matchProfile() || {},
      p = get("preferences", {
        level: profile.level,
        subject: profile.subject,
      });
    panel.innerHTML =
      '<div class="cp-grid">' +
      select(
        "cpLevel",
        "Target degree",
        ["Any", "Undergraduate", "Master", "PhD", "Research"],
        p.level,
      ) +
      input("cpField","Research interests",p.subject||"") +
      input("cpNation","Nationality",p.nation||"") +
      input("cpEligibility","Other criteria (e.g. HSK 5)",p.criteria||"") +
      select(
        "cpFunding",
        "Award preference",
        ["Any funding", ...Object.keys(Catalog.awards)],
        p.award,
      ) +
      '</div><p>Ranked by wording, not confirmed eligibility. Verify nationality restrictions and deadlines. Missing criteria need an official check. Undated guides may have closed.</p><div class="cp-row">' +
      btn("cpPin", "Save search", true) +
      btn("cpMatches", "Export shortlist") +
      '<span role="status" id="cpSaved"></span></div><div id="cpHits"></div>';
    addDates("cpHits",render);
    const degree=Catalog.levels,awards=Catalog.awards;
    const pinKey=a=>a.editionKey||CCTCEditions.key(a);
    const legacy = new Set(get("awards", []));
    const pinned = new Map();
    const onActivities=()=>{if(valid(id))render();else removeEventListener("activities-updated",onActivities)};
    addEventListener("activities-updated",onActivities);
    dialog.addEventListener("close",()=>removeEventListener("activities-updated",onActivities),{once:true});
    const state = () => ({
      level: val("cpLevel"),
      subject:val("cpField"),nation:val("cpNation"),criteria:val("cpEligibility"),
      award: val("cpFunding"),
    });
    let matches = [], limit = 18, pending;
    function render() {
      clearTimeout(pending);
      const {level,subject,award,nation,criteria}=state();
      const day=today();
      const terms=[...words(subject),...[nation,criteria].filter(Boolean).map(t=>t.toLowerCase())];
      const source=guides();
      pinned.clear();
      for(const a of source)if(activities.stateFor(a,"Opportunity")?.short||legacy.has(a.url))pinned.set(pinKey(a),a);
      matches=source.filter(a=>Fresh.applies(a.posted)&&!["Closed","Upcoming","Check dates"].includes(Catalog.status(a,day))&&!activities.hidden(a,"Opportunity"))
        .filter(
          (a) =>
            a.cat === "Scholarship" || a.cat==="Research funding" ||
            /scholarship|funding|fellowship|奨学金|奖学金|奖助|资助/i.test(
              a.title + " " + a.desc,
            ),
        )
        .map((a) => {
          const corpus = [a.title, a.desc, a.more, a.org]
            .join(" ")
            .toLowerCase();
          const passed = [],
            unknown = [];
          if (degree[level])
            (degree[level].test(corpus) ? passed : unknown).push(level);
          if (awards[award])
            (awards[award].test(corpus) ? passed : unknown).push(award);
          for(const w of terms)
            (corpus.includes(w) ? passed : unknown).push(w);
          return { a, passed, unknown };
        })
        .sort((a, b) => b.passed.length - a.passed.length);
      const hits=$("cpHits");
      hits.innerHTML='<h3 role="status">'+matches.length+" funding leads</h3>";
      let shown=0;
      function addPage(){
        const start=shown;
        const slice=matches.slice(start,limit);
        const page=document.createElement("div");
        page.innerHTML=slice.map(
            ({ a, passed, unknown }, offset) =>
              "<article><small>" +
              html(a.org) +
              " · " +
              html(a.date ? (a.date<day?"Past listed date · check for changes · ":"")+a.date : a.posted?"Posted "+a.posted+" · Verify dates":"Verify dates") +
              "</small><h3>" +
              html(a.title) +
              "</h3><p>" +
              html(a.desc) +
              "</p><p><b>Mentions</b>　" +
              html(passed.join(", ") || "No direct match yet") +
              "</p><p><b>Check</b>　" +
              html([...unknown, "nationality", "age", "language"].join(", ")) +
              '</p><div class="cp-row">' +
              link(a.url, "Read notice") +
              '<button data-pin="' +
              (start+offset) +
              '" aria-pressed="' +
              pinned.has(pinKey(a)) +
              '">' +
              (legacy.has(a.url) ? "Remove legacy pin" : pinned.has(pinKey(a)) ? "Remove from shortlist" : "Shortlist") +
              '</button></div></article>',
          )
          .join("") +
        (!matches.length
          ? "<p>Check Sources for calls outside the current list.</p>"
          : "");
        page.querySelectorAll("article .cp-row").forEach((row,i)=>row.append(activities.button(slice[i].a,"Opportunity")));
        const first=page.firstElementChild;
        hits.append(...page.childNodes);
        shown+=slice.length;
        if(shown<matches.length){
          const more=document.createElement("button");
          more.type="button";more.id="cpMoreFunding";
          more.textContent="More funding leads · "+shown+" of "+matches.length;
          more.onclick=()=>{more.remove();limit+=18;addPage()};
          hits.append(more);
        }
        if(start && first){first.tabIndex=-1;first.focus({preventScroll:true});first.scrollIntoView({block:"nearest"})}
      }
      addPage();
    }
    $("cpHits").onclick = (e) => {

      if (e.target.dataset.pin == null) return;
      const a=matches[+e.target.dataset.pin].a;
      if(legacy.has(a.url)){
        legacy.delete(a.url);save("awards",[...legacy]);render();return;
      }
      if(pinned.has(pinKey(a)))activities.unshort(a);else activities.shortlist(a);
    };
    const updateHits=()=>{if(valid(id))render()};
    addEventListener("catalog-ready",updateHits);
    dialog.addEventListener("close",()=>removeEventListener("catalog-ready",updateHits),{once:true});
    for(const id of ["cpLevel","cpField","cpFunding","cpNation","cpEligibility"])
      $(id).oninput = e=>{
        limit=18;
        clearTimeout(pending);
        if(e.target.tagName==="SELECT") render();
        else pending=setTimeout(updateHits,130);
      };
    dialog.addEventListener("close",()=>clearTimeout(pending),{once:true});
    $("cpPin").onclick = () => {
      if (save("preferences", state())) note("cpSaved", "Saved on this device");
    };
    $("cpMatches").onclick = () => {
      if (!pinned.size) return note("cpSaved", "Shortlist a lead first.");
      download(
        [...pinned.values()]
          .map((row) => {
            const u=row.url;
            const m = matches.find((x) => x.a === row);
            return m
              ? [
                  m.a.title,
                  u,
                  m.a.date || "Verify dates",
                  "Confirm " +
                    [...m.unknown, "nationality", "age", "language"].join(", "),
                ].join("\n")
              : u + "\nCheck current status";
          })
          .join("\n\n"),
        "funding",
      );
    };
    render();
  }
  function draft() {
    const checks = {
      "Statement of purpose": [
        ["Motivation", /because|motiv|curious|inspir|spark|interest/i],
        ["Prior work", /project|intern|research|experience|studied|built/i],
        [
          "Programme fit",
          /lab\b|curriculum|faculty|module|professor|department/i,
        ],
        ["Future direction", /future|intend|aim|goal|career|plan/i],
      ],
      CV: [
        ["Education", /education|bachelor|degree|school|university/i],
        ["Experience", /experience|intern|work|project/i],
        ["Skills", /skills|languages|tools|proficien/i],
        [
          "Evidence of impact",
          /\d+%|reduced|increased|led |launched|published/i,
        ],
      ],
      "Research proposal": [
        ["Question", /question|\?|hypothes|investigate/i],
        ["Literature or gap", /literature|gap|previous|prior stud|unexplored/i],
        ["Methods", /method|survey|analys|interview|dataset|sampling/i],
        ["Feasibility", /timeline|ethic|months|schedule|feasib/i],
        ["Contribution", /contribution|implication|significance|expected/i],
      ],
    };
    panel.innerHTML =
      '<div class="cp-grid">' +
      select("draftType", "Document", Object.keys(checks)) +
      input("draftLimit", "Optional word limit", "", "number", 'min="1"') +
      "</div>" +
      memo(
        "draftText",
        "Paste an English draft without personal details",
        "",
        6,
      ) +
      memo(
        "draftRules",
        "Required phrases from the call, one per line",
        "",
        2,
      ) +
      '<p>Rules run on your device. This draft is discarded on exit. The checks look for language signals, so confirm every finding yourself.</p><div class="cp-row">' +
      btn("draftRun", "Review draft", true) +
      btn("draftReport", "Export checklist") +
      btn("draftClear", "Clear text") +
      '</div><div id="draftResults" role="status"></div>';
    function review() {
      const text = val("draftText");
      if (!text) {
        note("draftResults", "Add a draft to start.");
        return false;
      }
      const n = text.split(/\s+/).length,
        limit = +val("draftLimit");
      let report = [
        n +
          " words" +
          (limit > 0
            ? " · " +
              (n > limit
                ? n - limit + " over the limit"
                : limit - n + " words left")
            : ""),
      ];
      const tests = checks[val("draftType")].map(([k, re]) => [
        k,
        re.test(text),
      ]);
      for (const item of val("draftRules")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean))
        tests.push([item, text.toLowerCase().includes(item.toLowerCase())]);
      report.push(
        ...tests.map(([k, ok]) => (ok ? "Found a signal · " : "Review · ") + k),
      );
      const long = text
        .split(/[.!?]+/)
        .filter((s) => s.trim().split(/\s+/).length > 35).length;
      report.push(
        long + " sentences over 35 words",
        /\b(TODO|TBD|XXX)\b|\[[^\]]+\]/i.test(text)
          ? "Check unfinished placeholders or bracketed references."
          : "No common placeholders detected.",
      );
      note("draftResults", report.join("\n"));
      return report;
    }
    $("draftRun").onclick = review;
    $("draftClear").onclick = () => {
      $("draftText").value = "";
      $("draftRules").value = "";
      note("draftResults", "");
    };
    $("draftReport").onclick = () => {
      const lines = review();
      if (lines) download(lines.join("\n"), "review");
    };
    panel.oninput = () => note("draftResults", "");
  }

  const people = [
    [
      "CN",
      "Qingan Zhou",
      "Tsinghua University",
      "International communication, politics, health communication",
      "https://www.tsjc.tsinghua.edu.cn/en/info/1029/1278.htm",
    ],
    [
      "CN",
      "Changfeng Chen",
      "Tsinghua University",
      "Media ethics, journalism history, communication technology",
      "https://www.tsjc.tsinghua.edu.cn/en/info/1029/1293.htm",
    ],
    [
      "CN",
      "Jie Tang",
      "Tsinghua University",
      "Machine learning, AI, data mining, knowledge graphs and social networks",
      "https://keg.cs.tsinghua.edu.cn/jietang/",
    ],
    [
      "JP",
      "Yoshiyuki Niwa",
      "University of Tokyo",
      "Journalism, media studies and popular culture",
      "https://www.iii.u-tokyo.ac.jp/faculty/niwa_yoshiyuki",
    ],
    [
      "JP",
      "Jason G. Karlin",
      "University of Tokyo",
      "Digital methods, media and cultural studies, social networks",
      "https://www.iii.u-tokyo.ac.jp/faculty/karlin_jason_g",
    ],
    [
      "JP",
      "Yutaka Matsuo",
      "University of Tokyo",
      "Artificial intelligence, AI, deep learning and engineering",
      "https://weblab.t.u-tokyo.ac.jp/en/member/yutaka-matsuo/",
    ],
  ];
  let db,checked=0;
  async function catalogue() {
    if(db&&Date.now()-checked<300000)return db.data;
    const v=await LiveData.revisions(["monitor"]);
    if(db?.hash&&v.research?.hash===db.hash){checked=Date.now();return db.data}
    const next=await LiveData.publicCopy("research",v.research,d=>d?.articles?.length&&d.journals?.length);
    if(!db||db.at<=next.at)db=next;
    checked=Date.now();return db.data;
  }
  async function faculty(id) {
    const follows = new Set(get("faculty", []));
    panel.innerHTML =
      '<div class="cp-grid">' +
      input(
        "facultySearch",
        "Research interest, name or institute",
        "",
        "search",
      ) +
      select(
        "facultyCountry",
        "Directory",
        ["Both countries", "China", "Japan", "Saved people"],
        country === "JP" ? "Japan" : "China",
      ) +
      "</div><p>Six faculty profiles plus authors from the available journal index. Check appointments and supervision availability on the official page. An author match alone does not confirm a faculty role.</p>" +
      btn("verifiedDirectory","Supervisor evidence & intake") + btn("facultyExport", "Export saved people") +
      '<div id="facultyRows"></div><section id="authorRows"></section>';
    const render = () => {
      const query = words(val("facultySearch")),
        mode = val("facultyCountry");
      const found = people
        .map((p, i) => ({
          p,
          i,
          why: query.filter((w) =>
            p.slice(1, 4).join(" ").toLowerCase().includes(w),
          ),
        }))
        .filter(
          ({ p, why, i }) =>
            (mode === "Saved people"
              ? follows.has(i)
              : mode === "Both countries" ||
                p[0] === (mode === "Japan" ? "JP" : "CN")) &&
            (!query.length || why.length),
        )
        .sort((a, b) => b.why.length - a.why.length);
      $("facultyRows").innerHTML =
        found
          .map(
            ({ p, i, why }) =>
              "<article><small>" +
              html(p[2]) +
              " · " +
              p[0] +
              "</small><h3>" +
              html(p[1]) +
              "</h3><p>" +
              html(p[3]) +
              "</p>" +
              (why.length
                ? "<p>Matched · " + html(why.join(", ")) + "</p>"
                : "") +
              '<div class="cp-row">' +
              link(p[4], "Faculty profile") +
              '<button data-work="' +
              i +
              '">Recent papers</button><button data-keep="' +
              i +
              '" aria-pressed="' +
              follows.has(i) +
              '">' +
              (follows.has(i) ? "Saved ✓" : "Save person") +
              '</button></div><div id="pub' +
              i +
              '" role="status"></div></article>',
          )
          .join("") ||
        info(
          "No faculty match",
          "Try a broader topic or check both countries.",
        );
      if (!db || !query.length || mode === "Saved people") {
        $("authorRows").replaceChildren();
        return;
      }
      const hits = db.data.articles.filter((a) =>
        query.every((w) =>
          (a.title + " " + a.authors.join(" ")).toLowerCase().includes(w),
        ),
      );
      $("authorRows").innerHTML =
        "<h3>Also in the research index · all regions</h3><p>" +
        hits.length +
        " results by title or author. Showing up to 12.</p>" +
        hits
          .slice(0, 12)
          .map(
            (a) =>
              "<article><b>" +
              html(a.authors.join(", ")) +
              "</b><p>" +
              link(a.url, a.title) +
              "</p>" +
              html(a.date) +
              "</article>",
          )
          .join("");
    };
    $("verifiedDirectory").onclick=()=>window.workroom.open("Supervisors");
    $("facultySearch").oninput = $("facultyCountry").onchange = render;
    $("facultyExport").onclick = () => {
      if (!follows.size) {
        note("authorRows", "Save a person first.");
        return;
      }
      download(
        [...follows].map((i) => people[i].join("\n")).join("\n\n"),
        "faculty",
      );
    };
    $("facultyRows").onclick = async (e) => {
      const { keep, work } = e.target.dataset;
      if (keep !== undefined) {
        if (follows.has(+keep)) follows.delete(+keep);
        else follows.add(+keep);
        save("faculty", [...follows]);
        render();
        return;
      }
      if (work == null) return;
      const p = people[+work],
        out = $("pub" + work);
      const query = new URLSearchParams({
        "query.author": p[1],
        "query.affiliation": p[2],
        filter:
          "type:journal-article,from-pub-date:2021-01-01,until-pub-date:" +
          todayKey(),
        rows: "24",
      });
      const ctrl = new AbortController();
      abort?.abort();
      abort = ctrl;
      const timer = setTimeout(() => ctrl.abort(), 9500);
      out.textContent = "Checking Crossref…";
      try {
        const r = await fetch("https://api.crossref.org/works?" + query, {
          signal: ctrl.signal,
        });
        if (!r.ok) throw Error();
        const items = (await r.json()).message.items
          .filter(
            (a) =>
              a.author?.some(
                (n) =>
                  n.family?.toLowerCase() ===
                    p[1].split(" ").at(-1).toLowerCase() &&
                  n.given
                    ?.toLowerCase()
                    .startsWith(p[1].split(" ")[0].toLowerCase()),
              ) &&
              a.title?.[0] &&
              a.DOI,
          )
          .sort(
            (a, b) =>
              b.published["date-parts"][0][0] - a.published["date-parts"][0][0],
          )
          .slice(0, 5);
        if (!items.length) throw Error();
        out.innerHTML =
          "<p>Recent Crossref matches by name. Confirm identity and affiliation before citing.</p>" +
          items
            .map(
              (a) =>
                "<p>" +
                html(a.published["date-parts"][0][0]) +
                " · " +
                link("https://doi.org/" + a.DOI, a.title[0]) +
                "</p>",
            )
            .join("");
      } catch {
        out.innerHTML =
          "<p>No confirmed list available here. " +
          link(
            "https://search.crossref.org/?q=" +
              encodeURIComponent(p[1] + " " + p[2]),
            "Check Crossref by name",
          ) +
          "</p>";
      } finally {
        clearTimeout(timer);
      }
    };
    render();
    try {
      await catalogue();
      if (valid(id)) render();
    } catch {
      if (valid(id))
        note(
          "authorRows",
          "The article index is offline. The six profile links are still available.",
        );
    }
  }
  async function academy(id) {
    const jp = country === "JP",
      levels = jp
        ? ["5", "4", "3", "2", "1"]
        : ["1", "2", "3", "4", "5", "6", "7"];
    const list = await fetch(jp ? "jp.json" : "cn.json").then((r) => r.json());
    if (!valid(id)) return;
    const stats = get("practice", {}),
      opts = get("lesson", { level: levels[0] });
    const prefix = jp ? "JLPT N" : "HSK ";
    panel.innerHTML =
      '<div class="cp-grid">' +
      select(
        "learnLevel",
        jp ? "Japanese" : "Mandarin",
        levels.map((x) => prefix + x),
        prefix + opts.level,
      ) +
      select(
        "learnMode",
        "Exercise",
        ["Meaning", "Reverse", "Listening"],
        opts.mode,
      ) +
      "</div><p>Short practice rounds from " +
      number(list.length) +
      ' entries. Levels are study labels. This is not an official exam. Listening depends on installed voices.</p><div id="learnRound"></div><div class="cp-row">' +
      btn("learnStart", "New round") +
      btn("learnHard", "Review mistakes") +
      btn("fullStudy", "Open language centre") +
      "</div>";
    const shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
    let deck, unit, cursor, right;
    const token = (a) => a[3] + ":" + a[0] + "|" + a[1];
    function speak(a) {
      if (!("speechSynthesis" in window) && $("learnVoice")) {
        note("learnVoice", "Audio unavailable here. Use Meaning or Reverse.");
        return;
      }
      const voice = new SpeechSynthesisUtterance(a[0]);
      voice.lang = jp ? "ja-JP" : "zh-CN";
      voice.rate = 0.78;
      voice.onerror = (e) => {
        if (
          valid(id) &&
          $("learnVoice") &&
          !["canceled", "interrupted"].includes(e.error)
        )
          note("learnVoice", "Voice unavailable. Check installed languages.");
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(voice);
    }
    function start(hard = false) {
      const level = val("learnLevel").slice(-1);
      save("lesson", { level, mode: val("learnMode") });
      unit = list.filter((a) => a[3] === level);
      const due = (a) =>
        !stats[token(a)]?.next || stats[token(a)].next < Date.now();
      const weak = (a) => stats[token(a)]?.mistake;
      deck = shuffle(unit.filter((a) => !hard || weak(a)))
        .sort((a, b) => Number(due(b)) - Number(due(a)))
        .slice(0, 10);
      cursor = right = 0;
      question();
    }
    function question() {
      const area = $("learnRound");
      if (cursor >= deck.length) {
        area.innerHTML = info(
          deck.length
            ? right + " of " + deck.length + " correct"
            : "No mistakes at this level",
          deck.length
            ? "Start a new round or revisit mistakes. Correct cards move back in the queue for 1, 3 or 7 days."
            : "Try a new round to practise more words.",
        );
        return;
      }
      const a = deck[cursor],
        mode = val("learnMode"),
        index = mode === "Reverse" ? 0 : 2;
      const answers = [a],
        seen = new Set([a[index]]);
      for (const other of shuffle(unit.slice())) {
        if (other[0] === a[0] || other[2] === a[2] || seen.has(other[index]))
          continue;
        answers.push(other);
        seen.add(other[index]);
        if (answers.length === 4) break;
      }
      shuffle(answers);
      area.innerHTML =
        '<article class="cp-lesson"><small>Question ' +
        (cursor + 1) +
        " / " +
        deck.length +
        "　·　" +
        right +
        " correct</small><h3>" +
        html(
          mode === "Listening"
            ? "Listen and choose"
            : mode === "Reverse"
              ? a[2]
              : a[0],
        ) +
        "</h3>" +
        btn("learnListen", "Listen  ♪") +
        '<span id="learnVoice" role="status"></span><div class="cp-grid">' +
        answers
          .map(
            (x, i) =>
              '<button data-answer="' + i + '">' + html(x[index]) + "</button>",
          )
          .join("") +
        '</div><p id="learnFeedback" role="status"></p></article>';
      $("learnListen").onclick = () => speak(a);
      for (const b of area.querySelectorAll("[data-answer]"))
        b.onclick = () => {
          const yes = answers[+b.dataset.answer] === a;
          if (yes) right++;
          const k = token(a),
            prior = stats[k]?.streak || 0;
          stats[k] = {
            streak: yes ? prior + 1 : 0,
            mistake: !yes,
            next:
              Date.now() + (yes ? [1, 3, 7][Math.min(prior, 2)] * 86400000 : 0),
          };
          save("practice", stats);
          for (const option of area.querySelectorAll("[data-answer]")) {
            option.disabled = true;
            if (answers[+option.dataset.answer] === a)
              option.classList.add("cp-right");
          }
          note(
            "learnFeedback",
            (yes ? "Correct. " : "Try this one again. ") +
              a[0] +
              " · " +
              a[1] +
              " · " +
              a[2],
          );
          $("learnFeedback").insertAdjacentHTML(
            "afterend",
            btn(
              "learnNext",
              cursor + 1 === deck.length ? "See results" : "Next →",
              true,
            ),
          );
          $("learnNext").onclick = () => {
            cursor++;
            question();
          };
          $("learnNext").focus({ preventScroll: true });
        };
    }
    $("learnLevel").onchange =
      $("learnMode").onchange =
      $("learnStart").onclick =
        () => start();
    $("learnHard").onclick = () => start(true);
    $("fullStudy").onclick = () => {
      dialog.close();
      trip.study();
    };
    start();
  }
  async function papers(id, selection) {
    const data = await catalogue();
    if (!valid(id)) return;
    const work = get("reading", {}),
      index = new Map(data.articles.map((a) => [a.id, a]));
    const selected = Array.isArray(selection)
      ? selection.filter((k) => index.has(k))
      : [];
    function add(k) {
      const a = index.get(k);
      if (!a || Object.hasOwn(work, k)) return;
      work[k] = {
        title: a.title,
        authors: a.authors.join(", "),
        date: a.date,
        url: a.url,
        doi: a.doi || "",
        quote: "",
        page: "",
        method: "",
        critique: "",
        group: "",
      };
    }
    if (selected.length) {
      selected.forEach(add);
      save("reading", work);
    }
    panel.innerHTML =
      '<div class="cp-grid cp-library"><section><h3>Find a paper</h3>' +
      input("paperQuery", "Title, author or DOI", "", "search") +
      '<div id="paperList"></div></section><section><h3>Evidence notebook</h3><div id="workList"></div><div id="workItem"></div></section></div><article>' +
      memo(
        "paperSynthesis",
        "Synthesis · Where do sources disagree or leave a gap?",
        get("synthesis", ""),
        3,
      ) +
      '<div class="cp-row">' +
      btn("paperDownload", "Export literature matrix", true) +
      btn("paperMonitor", "Open Research Monitor") +
      '</div><p id="paperStatus" role="status"></p></article>';
    function search() {
      const q = words(val("paperQuery"));
      const hits = data.articles.filter((a) => Fresh.applies(a.date)&&
        q.every((w) =>
          [a.title, a.authors.join(" "), a.doi]
            .join(" ")
            .toLowerCase()
            .includes(w),
        ),
      );
      $("paperList").innerHTML =
        "<p>" +
        hits.length +
        " results · showing up to 8</p>" +
        hits
          .slice(0, 8)
          .map(
            (a) =>
              '<p><button data-paper="' +
              html(a.id) +
              '">' +
              (Object.hasOwn(work, a.id) ? "Open" : "＋") +
              "　" +
              html(a.title) +
              "</button></p>",
          )
          .join("");
    }
    function pick(k) {
      const keys = Object.keys(work);
      $("workList").innerHTML = keys.length
        ? "<label>Saved papers · " +
          keys.length +
          '<select id="paperSelect">' +
          keys
            .map(
              (x) =>
                '<option value="' +
                html(x) +
                '" ' +
                (x === k ? "selected" : "") +
                ">" +
                html(work[x].title) +
                "</option>",
            )
            .join("") +
          "</select></label>"
        : "<p>Select any title to start a notebook. You can also bring in a reading set from either research tool.</p>";
      if (keys.length)
        $("paperSelect").onchange = () => pick(val("paperSelect"));
      const entry = work[k];
      if (!entry) {
        $("workItem").replaceChildren();
        return;
      }
      $("workItem").innerHTML =
        "<h3>" +
        html(entry.title) +
        "</h3><p>" +
        html(entry.authors) +
        " · " +
        html(entry.date) +
        "</p>" +
        link(entry.url, "Read original") +
        input("wgroup", "Theme", entry.group) +
        memo("wquote", "Claim or short quotation", entry.quote, 2) +
        input("wpage", "Page, section or figure", entry.page) +
        memo("wmethod", "Method and evidence", entry.method, 2) +
        memo("wcritique", "Limitations and connections", entry.critique, 2) +
        btn("wremove", "Remove from notebook");
      $("workItem").oninput = (e) => {
        entry[e.target.id.slice(1)] = e.target.value;
        if (save("reading", work)) note("paperStatus", "Saved on this device");
      };
      $("wremove").onclick = () => {
        if (!confirm("Remove this paper and its local annotations?")) return;
        delete work[k];
        save("reading", work);
        search();
        pick(Object.keys(work)[0]);
      };
    }
    $("paperSynthesis").oninput = () =>
      save("synthesis", $("paperSynthesis").value);
    $("paperList").onclick = (e) => {
      const k = e.target.dataset.paper;
      if (!k) return;
      add(k);
      save("reading", work);
      search();
      pick(k);
      $("workList").scrollIntoView({ block: "nearest" });
    };
    addDates("paperList",search);$("paperQuery").oninput = search;
    $("paperDownload").onclick = () => {
      if (!Object.keys(work).length)
        return note("paperStatus", "Add at least one paper.");
      const cols = [
        "group",
        "title",
        "authors",
        "date",
        "doi",
        "url",
        "quote",
        "page",
        "method",
        "critique",
      ];
      const cell = (x) =>
        '"' +
        (/^[\s]*[=+\-@]/.test(x) ? "'" : "") +
        String(x).replaceAll('"', '""') +
        '"';
      const rows = Object.values(work).map((x) =>
        cols.map((k) => cell(x[k] || "")).join(","),
      );
      rows.push(
        ["Synthesis", val("paperSynthesis"), ...Array(8).fill("")]
          .map(cell)
          .join(","),
      );
      campus.download(
        "\uFEFF" + cols.join(",") + "\r\n" + rows.join("\r\n"),
        "CCTC-literature.csv",
      );
    };
    $("paperMonitor").onclick = () => {
      dialog.close();
      if (
        !document.querySelector('dialog[aria-label="CCTC research desk"][open]')
      )
        document.querySelector('[data-rs="monitor"]').click();
    };
    search();
    pick(selected[0] || Object.keys(work)[0]);
  }
  async function stories(id) {
    panel.innerHTML =
      '<p>Only published accounts from this destination appear here. Editors can mark an author as an alumnus after checking their background. Individual claims still need confirmation.</p><div class="cp-row">' +
      btn("storyShare", "Share an experience", true) +
      btn("storyAsk", "Ask a senior") +
      '</div><div id="storyFeed" role="status"></div>';
    const open = (topic) => {
      dialog.close();
      trip.board(false, topic);
    };
    $("storyShare").onclick = () => open("Student diaries");
    $("storyAsk").onclick = () => open("Ask seniors");
    const feed = $("storyFeed");
    if (!account.uid || !window.cctcDB) {
      feed.innerHTML =
        info(
          "Sign in for the student community",
          "Member posts stay in the community. Write about one decision, what you tried and how the official advice compared. Leave names and IDs out.",
        ) + btn("storyLogin", "Sign in");
      $("storyLogin").onclick = () => {
        dialog.close();
        document.getElementById("login").click();
      };
      return;
    }
    feed.textContent = "Checking published posts…";
    const { data, error } = await window.cctcDB
      .from("cctc_board")
      .select("message,topic,alias,campus,alumni_verified,created")
      .eq("state", "published")
      .eq("country", country)
      .in("topic", [
        "Alumni",
        "Student diaries",
        "Ask seniors",
        "Campus",
        "Internships & jobs",
      ])
      .order("created", { ascending: false })
      .limit(120);
    if (!valid(id)) return;
    if (error) {
      feed.innerHTML = info(
        "Posts unavailable",
        "Retry from Community. No posts are stored on this device.",
      );
      return;
    }
    feed.innerHTML =
      '<div class="cp-grid">' +
      select("storyTrust", "Author check", [
        "Alumni checked",
        "All published",
      ]) +
      input("storyQuery", "Campus, topic or keyword", "", "search") +
      '</div><div id="storyResults"></div>';
    function render() {
      const rows = data.filter(
        (a) =>
          Fresh.applies(a.created?.slice(0,10)) && (a.alumni_verified || val("storyTrust") === "All published") &&
          [a.campus, a.topic, a.message]
            .join(" ")
            .toLowerCase()
            .includes(val("storyQuery").toLowerCase()),
      );
      $("storyResults").innerHTML =
        rows
          .map(
            (a) =>
              "<article><small>" +
              html(a.topic) +
              " · " +
              (a.alumni_verified ? "Alumni checked" : "Published") +
              " · " +
              html(a.created.slice(0, 10)) +
              "</small><h3>" +
              html(a.alias || "Community member") +
              " · " +
              html(a.campus) +
              "</h3><p>" +
              html(a.message) +
              "</p></article>",
          )
          .join("") ||
        info(
          "No matching stories",
          "Try All published or another campus. You can submit a first-hand account for editorial review.",
        );
    }
    addDates("storyResults",render);$("storyTrust").onchange = $("storyQuery").oninput = render;
    render();
  }
  async function health(id) {
    const names = [
      ...new Set([
        ...Object.keys(feed.checks),
        ...(rawFeed.failed || []).filter(
          (x) => japanSources.includes(x) === (country === "JP"),
        ),
        ...feed.items.map((a) => a.org),
      ]),
    ];
    const log = get("log", {}),
      sources = names.map((name) => {
        const notices = feed.items
          .filter((a) => a.org === name)
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
        const checked = feed.checks[name],
          age = Date.now() - Date.parse(checked);
        const status = rawFeed.failed?.includes(name)
          ? "Failed"
          : !Number.isFinite(age)
            ? "No check"
            : age > 86400000
              ? "Over 24h"
              : !notices.length
                ? "Empty"
                : "Recent";
        return {
          name,
          kind: "Notices",
          status,
          checked,
          latest: notices[0]?.date,
          count: notices.length,
          url: notices[0]?.url || guides().find((x) => x.org === name)?.url,
        };
      });
    let catalogueReady = false;
    try {
      const data = await catalogue();
      if (!valid(id)) return;
      for (const j of data.journals) {
        const arts = data.articles.filter((a) => a.journal === j.id),
          status =
            /Retry|Review ISSN|unavailable|No records|failed/i.test(j.status) ||
            !arts.length
              ? "Manual check"
              : "Indexed";
        sources.push({
          name: j.name,
          kind: "Journals",
          status,
          checked: null,
          latest: arts
            .map((a) => a.date)
            .sort()
            .at(-1),
          count: arts.length,
          url: j.home || "https://portal.issn.org/resource/ISSN/" + j.id,
          detail: j.status,
        });
      }
      catalogueReady = true;
    } catch {
      if (!valid(id)) return;
    }
    const issue = (s) => !["Recent", "Indexed"].includes(s.status);
    sources.sort((a, b) => Number(issue(b)) - Number(issue(a)));
    panel.innerHTML =
      "<p>" +
      names.length +
      " notice sources for this destination · " +
      (catalogueReady
        ? sources.length - names.length + " journals across regions"
        : "Journal index unavailable") +
      " · " +
      sources.filter(issue).length +
      ' flagged. A recent fetch can still miss a call.</p><div class="cp-grid">' +
      select("sourceScope", "Show", [
        "All sources",
        "Check first",
        "Notices",
        "Journals",
        "Reviewed by me",
      ]) +
      input("sourceText", "Filter by source", "", "search") +
      '</div><div class="cp-row">' +
      btn("sourceReport", "Export audit", true) +
      btn("nativeSources", "Open source list") +
      '</div><div id="healthRows"></div>';
    function detail(s) {
      return [
        s.kind,
        s.status,
        s.detail,
        s.checked ? "Checked " + new Date(s.checked).toLocaleString() : "",
        s.count + " indexed",
        s.latest ? "Latest record " + s.latest : "",
      ]
        .filter(Boolean)
        .join(" · ");
    }
    const key = (s) => s.kind + " " + s.name;
    const render = () => {
      const mode = val("sourceScope");
      $("healthRows").innerHTML =
        sources
          .map((s, i) => {
            if (
              !s.name.toLowerCase().includes(val("sourceText").toLowerCase()) ||
              !(
                mode === "All sources" ||
                mode === s.kind ||
                (mode === "Check first" && issue(s)) ||
                (mode === "Reviewed by me" && log[key(s)])
              )
            )
              return "";
            return (
              "<article><small>" +
              html(s.status) +
              "</small><h3>" +
              html(s.name) +
              "</h3><p>" +
              html(detail(s)) +
              '</p><div class="cp-row">' +
              link(
                s.url,
                s.kind === "Notices" ? "Source notice" : "Journal record",
              ) +
              '<button data-review="' +
              i +
              '">' +
              (log[key(s)]
                ? "Undo my check · " + html(log[key(s)])
                : "Mark personally checked") +
              "</button></div></article>"
            );
          })
          .join("") || "<p>No results here. Widen the filter.</p>";
    };
    $("sourceScope").onchange = $("sourceText").oninput = render;
    $("healthRows").onclick = (e) => {
      const s = sources[+e.target.dataset.review];
      if (!s) return;
      if (log[key(s)]) delete log[key(s)];
      else log[key(s)] = todayKey();
      save("log", log);
      render();
    };
    $("sourceReport").onclick = () =>
      download(
        sources
          .map((s) =>
            [
              s.name,
              detail(s),
              s.url,
              "My review · " + (log[key(s)] || "Pending"),
            ].join("\n"),
          )
          .join("\n\n"),
        "source-audit",
      );
    $("nativeSources").onclick = () => {
      dialog.close();
      trip.sources();
    };
    render();
  }
})();

// Appearance controls live outside the dock, which is rebuilt on theme changes.
(()=>{
 const themes=
        [
          "Snow white",
          "Ice",
          "Wisteria",
          "Matcha",
          "Rose quartz",
          "Ocean",
          "Coal",
          "Jade",
          "Sakura",
          "Indigo",
          "Night",
          "Contrast",
          "Light",
          "Dark",
          "Sepia",
          "Daylight",
          "Sunlight",
          "Lite",
          "Porcelain",
          "Vermilion",
          "Midnight",
        ], surfaces=["Paper","Glass","Liquid crystal","Ink"];
 const rail=$("rail"), controls=el("div"), auto=btn("Auto theme",toggle), panel=el("div");
 controls.id="appearance";auto.id="cycle";auto.setAttribute("role","switch");
 const manual=btn("Colour & surface",()=>{if(!panel.hidden){closeChoices();return}openChoices()});
 panel.id="styleChoices";manual.setAttribute("aria-controls",panel.id);
 function closeChoices(){
   panel.hidden=toast.hidden=true;manual.setAttribute("aria-expanded","false");clearTimeout(tip);
 }
 controls.append(auto,manual,panel);rail.prepend(controls);
 const toast=el("div");toast.id="styleTip";toast.hidden=true;toast.setAttribute("role","status");document.body.append(toast);
 let owner,running,timer,tip;
 function sync(){
   if(owner===trip.who())return;
   owner=trip.who(); running=trip.pref("rotateStyle",true);
   closeChoices();
   const choice=trip.pref("fixedStyle");
   if(!running&&choice)preview(choice[0],choice[1]);
   schedule();
 }
 function preview(t,f){
   document.body.dataset.theme=t;document.body.dataset.finish=f;
   studioUI.settings.theme=t;
   studioUI.put("prefs",studioUI.settings);
   trip.savePref("finish",f);
 }
 function schedule(){
   manual.hidden=running;clearInterval(timer);auto.setAttribute("aria-checked",String(running));
   if(running)timer=setInterval(()=>{
     if(window.study?.quiet()||document.hidden)return;
     const b=document.body.dataset;
     preview(themes[(themes.indexOf(b.theme)+1)%themes.length],surfaces[(surfaces.indexOf(b.finish)+1)%surfaces.length]);
   },120000);
 }
 function toggle(){
   running=!running;trip.savePref("rotateStyle",running);schedule();
   closeChoices();
   if(running)return;
   openChoices();
 }
 function openChoices(){
   clearTimeout(tip);manual.setAttribute("aria-expanded","true");panel.hidden=toast.hidden=false;
   toast.textContent="Choose a colour or surface. Your other setting stays the same.";
   tip=setTimeout(()=>toast.hidden=true,9000);
   panel.replaceChildren();
   for(const [label,values,key] of [["Colour theme",themes,"theme"],["Surface",surfaces,"finish"]]){
     const group=el("div");panel.append(el("strong",label),group);
     for(const value of values){
       const choose=()=>{const b=document.body.dataset;
         preview(key==="theme"?value:b.theme,key==="finish"?value:b.finish);
         trip.savePref("fixedStyle",[b.theme,b.finish]);
         closeChoices();manual.focus({preventScroll:true});
       };
       const row=el("div"),tick=btn("✓",choose);
       tick.setAttribute("aria-label","Keep "+value);tick.setAttribute("aria-pressed",String(document.body.dataset[key]===value));
       row.classList.toggle("selected",document.body.dataset[key]===value);
       row.append(btn(value,choose),tick);group.append(row);
     }
   }
   controls.scrollIntoView({block:"nearest"});
 }
 document.addEventListener("pointerdown",e=>{
   if(!panel.hidden&&!controls.contains(e.target))closeChoices();
 });
 controls.addEventListener("keydown",e=>{
   if(e.key==="Escape"&&!panel.hidden){closeChoices();manual.focus()}
 });
 // Every explicit choice uses the same per-account preferences and stops rotation.
 window.addEventListener("cctc-style-pick",()=>{
   running=false;trip.savePref("rotateStyle",false);
   trip.savePref("fixedStyle",[document.body.dataset.theme,document.body.dataset.finish||"Paper"]);
   closeChoices();schedule();
 });
 controls.addEventListener("focusout",e=>{
   if(!panel.hidden&&e.relatedTarget&&!controls.contains(e.relatedTarget))closeChoices();
 });
 sync();window.addEventListener("cctc-user-changed",sync);
})();
