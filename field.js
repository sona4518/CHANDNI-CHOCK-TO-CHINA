(() => {
  const anchor = document.getElementById("researchLaunch");
  if (!anchor) return;
  const dialog = document.createElement("dialog");
  dialog.id = "fieldDesk";
  dialog.setAttribute("aria-labelledby", "fdHeading");
  document.body.append(dialog);
  const launch = document.createElement("button");
  launch.id = "fdLaunch";
  launch.innerHTML =
    "<strong>Research desk</strong><span>Daily briefing · Issue gaps · Reading matrix　↗</span>";
  anchor.after(launch);
  const visibility = () => {
    launch.hidden =
      anchor.hidden || getComputedStyle(anchor).display === "none";
  };
  new MutationObserver(visibility).observe(anchor, { attributes: true });
  addEventListener("hashchange", () => {
    visibility();
    if (location.hash === "#field") open();
  });
  visibility();
  document.head.insertAdjacentHTML(
    "beforeend",
    "<style>#fdLaunch{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:22px 26px;width:100%;border:0;border-radius:18px;background:linear-gradient(90deg,#102a39ed,#232445ac),url(fuji.png) center 58%/cover;color:white;margin:12px 0}#fdLaunch[hidden],#researchLaunch[hidden]+#fdLaunch{display:none}#fdLaunch strong,#fdHeading{font:normal 1.8rem Georgia,serif}#fieldDesk{width:min(1030px,96vw);max-width:96vw;height:90dvh;max-height:92vh;box-sizing:border-box;padding:0;background:#fbfaf5;color:#123c40;overflow:auto;border:0;border-radius:20px}#fieldDesk::backdrop{background:#051a26bb}#fieldDesk header{position:relative;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(90deg,#082934,#0829345e),url(jade.png) center 55%/cover;color:white;padding:22px}#fieldDesk section{display:block;padding:16px 22px}#fieldDesk :is(input,textarea,button,select){background:white;color:#114647;border:1px solid #bdcfcb;padding:10px;border-radius:10px;max-width:100%;margin:3px;font:inherit;min-height:40px}#fieldDesk button[aria-pressed=true],#fieldDesk button:hover{background:#075958;color:white}#fieldDesk article{padding:18px 0;border-bottom:1px solid #c7d6d0;overflow-wrap:anywhere}#fieldDesk article a{color:#005ba3;text-decoration:underline}#fieldDesk :is(p,small){color:#405c61}#fieldDesk p{margin:7px 0}#fieldDesk textarea{width:95%}#fieldDesk h2{color:white;margin:0}#fdRows{line-height:1.5}</style>",
  );
  dialog.innerHTML =
    '<header><h2 id="fdHeading">Research desk</h2><button type="button" aria-label="Close research desk">Close ×</button></header><section><div id="fdTabs"></div><p id="fdHint"></p><input type="search" id="fdSearch" placeholder="Topic, author, institution…" aria-label="Find in this view"><button id="fdWatch">Follow search</button><div id="fdTerms"></div><select aria-label="Export format" id="fdFormat"><option>RIS</option><option>BibTeX</option><option>CSV</option><option>APA draft</option><option>MLA draft</option><option>Chicago draft</option><option>Harvard draft</option></select><button id="fdExport">Export results</button><p id="fdCount" role="status"></p><div id="fdRows"></div><button id="fdMore">Show more</button></section>';
  const $ = (s) => dialog.querySelector(s),
    el = (tag, txt, parent) => {
      let n = document.createElement(tag);
      n.textContent = txt;
      parent.append(n);
      return n;
    },
    button = (txt, fn, parent) => {
      let n = el("button", txt, parent);
      n.onclick = fn;
      return n;
    };
  $("header button").onclick = () => dialog.close();
  let data,
    mode = "Briefing",
    limit = 25,
    shown = [],
    terms = [],
    matrix = {};
  const q = $("#fdSearch"),
    rows = $("#fdRows"),
    key = "cctc:field15";
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify({ terms, matrix }));
    } catch {
      $("#fdCount").textContent = "Storage unavailable. Export before closing.";
    }
  };
  function download() {
    const f = $("#fdFormat").value,
      clean = (s) => String(s || "").replace(/[\r\n]/g, " "),
      csv = (s) =>
        '"' +
        clean(s)
          .replace(/^[=+@-]/, "'$&")
          .replaceAll('"', '""') +
        '"';
    const lines = shown.map((x, i) => {
      const a = x.authors?.length ? x.authors : x.editors || [],
        name = a.join(", "),
        year = (x.date || "").slice(0, 4) || "n.d.",
        venue = x.org || x.publisher || "",
        title = clean(x.title),
        url = x.url || "";
      if (f === "CSV")
        return [
          title,
          name,
          x.date,
          venue,
          url,
          x.doi,
          x.isbn?.join(" "),
          x.info,
          ...fields.map((k) => matrix[url]?.[k]),
        ]
          .map(csv)
          .join(",");
      if (f === "RIS")
        return [
          "TY  - " + (x.isbn ? "BOOK" : x.journal ? "JOUR" : "GEN"),
          "TI  - " + title,
          ...a.map(
            (t) => (x.authors?.length ? "AU" : "ED") + "  - " + clean(t),
          ),
          "PY  - " + year,
          "T2  - " + venue,
          "DO  - " + (x.doi || ""),
          "UR  - " + url,
          "ER  - ",
        ].join("\n");
      if (f === "BibTeX")
        return (
          "@" +
          (x.isbn ? "book" : x.journal ? "article" : "misc") +
          "{cctc" +
          i +
          ",\n" +
          Object.entries({
            title,
            [x.authors?.length ? "author" : "editor"]: a.join(" and "),
            year,
            [x.isbn ? "publisher" : "journal"]: venue,
            doi: x.doi,
            url,
          })
            .filter(([, v]) => v)
            .map(([k, v]) => k + " = {" + clean(v).replace(/[{}\\]/g, "") + "}")
            .join(",\n") +
          "\n}"
        );
      if (f === "APA draft")
        return name + " (" + year + "). " + title + ". " + venue + ". " + url;
      if (f === "Harvard draft")
        return name + " " + year + ", ‘" + title + "’, " + venue + ", " + url;
      return (
        name +
        ". “" +
        title +
        ".” " +
        venue +
        (f === "MLA draft" ? ", " + year + ". " : " (" + year + "). ") +
        url
      );
    });
    if (f === "CSV")
      lines.unshift(
        [
          "Title",
          "People",
          "Date",
          "Source",
          "URL",
          "DOI",
          "ISBN",
          "Details",
          ...fields,
        ].join(","),
      );
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([lines.join(f === "CSV" ? "\r\n" : "\n\n")], {
        type: "text/plain;charset=utf-8",
      }),
    );
    a.download =
      "CCTC-" +
      mode +
      "." +
      ({ RIS: "ris", BibTeX: "bib", CSV: "csv" }[f] || "txt");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  const fields = [
    "Question",
    "Theory",
    "Method",
    "Sample",
    "Findings",
    "Limitations",
    "Gap",
    "Quotation and page",
    "Notes",
  ];
  function draw() {
    let needle = q.value.trim().toLowerCase();
    let match = (x, t) =>
      [
        x.title,
        x.org,
        x.publisher,
        x.info,
        x.doi,
        ...(x.isbn || []),
        ...(x.authors || []),
        ...(x.editors || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(t);
    shown = data[mode].filter(
      (x) =>
        match(x, needle) &&
        (mode !== "Briefing" ||
          !terms.length ||
          terms.some((t) => match(x, t))),
    );
    rows.replaceChildren();
    $("#fdCount").textContent =
      shown.length +
      " results · " +
      Math.min(limit, shown.length) +
      " shown. Check citation drafts against originals.";
    $("#fdTerms").replaceChildren();
    for (const t of terms)
      button(
        t + " ×",
        () => {
          terms = terms.filter((k) => k !== t);
          save();
          draw();
        },
        $("#fdTerms"),
      );
    for (const [k, n] of Object.entries(data))
      $("#fdTabs").children[Object.keys(data).indexOf(k)].setAttribute(
        "aria-pressed",
        String(k === mode),
      );
    $("#fdMore").hidden = limit >= shown.length;
    for (let x of shown.slice(0, limit)) {
      const card = el("article", "", rows);
      el(
        "small",
        [x.org || x.publisher, x.date, x.seen && "Found " + x.seen]
          .filter(Boolean)
          .join("   /   "),
        card,
      );
      const link = el(
        /^https:\/\//.test(x.url) ? "a" : "strong",
        x.title,
        el("div", "", card),
      );
      if (link.tagName === "A") {
        link.href = x.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      el(
        "p",
        [x.authors?.join(", ") || x.editors?.join(", "), x.info]
          .filter(Boolean)
          .join(" · "),
        card,
      );
      if (x.candidate && x.candidate >= new Date().toISOString().slice(0, 10)) {
        button(
          "Add a check to calendar",
          () => {
            const a = document.createElement("a"),
              date = x.candidate.replaceAll("-", ""),
              file = [
                "BEGIN:VCALENDAR",
                "VERSION:2.0",
                "PRODID:-//CCTC//Review//EN",
                "BEGIN:VEVENT",
                "UID:" + Date.now() + "@cctc",
                "DTSTAMP:" +
                  new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
                  "Z",
                "DTSTART;VALUE=DATE:" + date,
                "SUMMARY:Verify application date — " +
                  x.title.replace(/[,;\\\r\n]/g, " "),
                "URL:" + x.url.replace(/[\r\n]/g, ""),
                "BEGIN:VALARM",
                "TRIGGER:-P14D",
                "ACTION:DISPLAY",
                "DESCRIPTION:Check the official deadline",
                "END:VALARM",
                "END:VEVENT",
                "END:VCALENDAR",
                "",
              ].join("\r\n");
            a.href = URL.createObjectURL(
              new Blob([file], { type: "text/calendar" }),
            );
            a.download = "CCTC-check.ics";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 3000);
          },
          card,
        );
      }
      if (mode === "Topics") {
        const links = data.Library.filter((y) =>
          y.title.toLowerCase().includes(x.title.toLowerCase()),
        );
        const graph = el("div", "", card);
        for (const topic of data.Topics.filter((t) => t.title !== x.title)) {
          const n = links.filter((y) =>
            y.title.toLowerCase().includes(topic.title.toLowerCase()),
          ).length;
          if (n) {
            const bar = button(
              "↳ " + topic.title + " · " + n,
              () => {
                q.value = topic.title;
                select("Library");
              },
              graph,
            );
            bar.style.borderBottom = "4px solid #bc783d";
            bar.style.background =
              "linear-gradient(90deg,#d3eee9 " +
              (n * 100) / links.length +
              "%,white 0)";
            bar.style.color = "#104544";
          }
        }
      }
      if (x.journal || x.isbn) {
        button(
          matrix[x.url] ? "Remove from matrix" : "Save to matrix",
          () => {
            if (matrix[x.url]) {
              if (
                Object.values(matrix[x.url]).some(Boolean) &&
                !confirm("Remove this record and your notes?")
              )
                return;
              delete matrix[x.url];
            } else matrix[x.url] = {};
            save();
            data.Matrix = data.Library.filter((y) => matrix[y.url]);
            draw();
          },
          card,
        );
        if (mode === "Matrix")
          for (let field of fields) {
            let t = el("textarea", "", el("label", field, card));
            t.value = matrix[x.url][field] || "";
            t.onchange = () => {
              matrix[x.url][field] = t.value;
              save();
            };
          }
      }
      if (mode === "Authors" || mode === "Topics")
        button(
          "Related reading",
          () => {
            q.value = x.title;
            select("Library");
          },
          card,
        );
    }
    if (!shown.length)
      el(
        "p",
        "No matches in this snapshot. Clear filters or check Sources. Save items from Library to populate Matrix.",
        rows,
      );
  }
  const hints = {
    Deadlines:
      "Possible dates from the source text. These are not verified deadlines. Check the route and time zone first.",
    Upcoming:
      "Forthcoming books by catalogue date. Follow a publisher, title or author for new discoveries.",
    Briefing:
      "Last 7 days of discoveries. Follow a keyword to narrow the briefing. All follows and notes are local to this browser profile, shared across sign-ins.",
    Notices:
      "Candidate announcements only. Check application route and deadline on the official page. Dates shown are posting dates.",
    Cycles:
      "Historical posting months are clues only. No opening date or funding is guaranteed.",
    Issues:
      "Number gaps within a volume can reflect combined issues or topic filtering. Check the journal before reporting a missing issue.",
    Sources:
      "Last collection status. No match is different from an inaccessible source. Search HTTP, timeout or No match.",
    Matrix:
      "Use CSV to export notes. Stored in this browser profile across sign-ins. Leave confidential data out.",
    Authors:
      "Names derived from article bylines. Namesakes can overlap. Confirm identity and supervision at the institution.",
    Topics:
      "Select a subject to see connected articles, researchers and books.",
  };
  function select(k) {
    mode = k;
    limit = 25;
    $("#fdHint").textContent =
      hints[k] || "Search words, DOI or ISBN. Follow a term for your briefing.";
    draw();
  }
  $("#fdWatch").onclick = () => {
    let t = q.value.trim().toLowerCase();
    if (t && !terms.includes(t)) {
      terms.push(t);
      save();
      q.value = "";
      select("Briefing");
    } else q.focus();
  };
  q.oninput = () => {
    limit = 25;
    draw();
  };
  $("#fdMore").onclick = () => {
    limit += 25;
    draw();
  };
  $("#fdExport").onclick = download;
  async function open() {
    if (!dialog.open) dialog.showModal();
    if (data) return;
    $("#fdCount").textContent = "Reading catalogues…";
    try {
      let [d, r, f] = await Promise.all(
        ["discovery", "research", "field"].map(async (n) => {
          try {
            let res = await fetch(n + ".json");
            if (res.ok) return await res.json();
          } catch {}
          if (location.protocol === "file:") {
            return await new Promise((resolve, reject) => {
              let req = new XMLHttpRequest();
              req.onload = () => {
                try {
                  resolve(JSON.parse(req.responseText));
                } catch {
                  reject(Error(n));
                }
              };
              req.onerror = reject;
              req.open("GET", n + ".json");
              req.send();
            });
          }
          throw Error(n);
        }),
      );
      try {
        ({ terms = [], matrix = {} } = JSON.parse(
          localStorage.getItem(key) || "{}",
        ));
      } catch {}
      const unique = (a) => [...new Map(a.map((x) => [x.url, x])).values()],
        today = new Date().toISOString().slice(0, 10);
      let authors = new Map(),
        issues = [],
        groups = new Map(),
        names = new Map(r.journals.map((j) => [j.id, j.name]));
      const books = unique([...f.books, ...d.books])
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((b) => ({
          ...b,
          info: [
            b.date > today
              ? "Forthcoming"
              : b.date.length < 10
                ? "Check exact date"
                : Date.parse(today) - Date.parse(b.date) <= 90 * 864e5
                  ? "Recent release"
                  : "Backlist",
            b.isbn.join(" · "),
            b.description,
          ]
            .filter(Boolean)
            .join(" · "),
        }));
      let articles = r.articles.map((x) => {
        for (let n of x.authors) authors.set(n, (authors.get(n) || 0) + 1);
        let k = x.journal + " " + x.volume;
        if (x.volume && /^\d{1,2}$/.test(x.issue)) {
          if (!groups.has(k)) groups.set(k, new Set());
          groups.get(k).add(+x.issue);
        }
        return {
          ...x,
          org: names.get(x.journal),
          seen: x.added?.slice(0, 10),
          info: x.doi,
        };
      });
      for (let j of r.journals) {
        let first = articles.find((x) => x.journal === j.id);
        let gaps = [];
        for (let [k, set] of groups)
          if (k.startsWith(j.id + " "))
            for (let i = Math.min(...set); i < Math.max(...set); i++)
              if (!set.has(i)) gaps.push(k.split(" ")[1] + "/" + i);
        issues.push({
          title: j.name,
          url: j.home,
          org:
            j.scope +
            (j.index?.includes("candidate") ? " · candidate outlet" : ""),
          info:
            (first ? "Latest indexed " + first.date : "No articles") +
            " · " +
            j.status +
            (gaps.length ? " · Check volume/issue " + gaps.join(", ") : ""),
        });
      }
      const notices = unique([...d.notices, ...f.notes]).map((x) => ({
        ...x,
        date: x.posted,
        info: [
          x.type,
          x.candidate
            ? (x.candidate < today ? "Past date" : "Date to confirm") +
              " " +
              x.candidate
            : "",
          x.quote ? "Check deadline text — " + x.quote : "Deadline unconfirmed",
          x.signals?.join(", "),
        ]
          .filter(Boolean)
          .join(" · "),
      }));
      const library = unique([...articles, ...books, ...d.toc, ...f.papers]);
      data = {
        Briefing: [...notices, ...library]
          .filter(
            (x) =>
              x.seen &&
              (!x.candidate || x.candidate >= today) &&
              Date.parse(today) - Date.parse(x.seen) < 7 * 864e5,
          )
          .sort((a, b) => b.seen.localeCompare(a.seen)),
        Notices: notices,
        Cycles: notices
          .filter((x) => x.posted)
          .map((x) => ({
            ...x,
            info:
              "Watch month " +
              x.posted.slice(5, 7) +
              " · based on a past notice",
          })),
        Library: library,
        Books: books,
        Upcoming: books.filter((x) => x.date > today),
        Deadlines: notices
          .filter((x) => x.candidate && x.candidate >= today)
          .sort((a, b) => a.candidate.localeCompare(b.candidate)),
        Issues: issues,
        Authors: [...authors]
          .sort((a, b) => b[1] - a[1])
          .map(([title, n]) => ({
            title,
            info: n + " linked articles",
            url:
              "https://orcid.org/orcid-search/search?searchQuery=" +
              encodeURIComponent(title),
          })),
        Topics: [
          "journalism",
          "Weibo",
          "WeChat",
          "Douyin",
          "China",
          "propaganda",
          "public opinion",
          "censorship",
          "soft power",
          "international communication",
          "platform",
          "AI",
          "新闻",
          "传播",
          "传媒",
          "舆论",
        ].map((title) => ({
          title,
          info:
            library.filter((x) =>
              x.title.toLowerCase().includes(title.toLowerCase()),
            ).length + " title matches",
        })),
        Matrix: library.filter((x) => matrix[x.url]),
        Sources: [...d.checks, ...f.checks].map((x) => ({
          title: x.name || new URL(x.url).hostname,
          url: x.url,
          date: x.attempted || x.date,
          org: x.group || x.kind,
          info: [
            x.issue || x.state || "Matched",
            x.count ?? x.found,
            "last " + (x.last || "unknown"),
          ].join(" · "),
        })),
      };
      for (let k of Object.keys(data))
        button(
          k,
          () => {
            q.value = "";
            select(k);
          },
          $("#fdTabs"),
        );
      select(mode);
    } catch (e) {
      console.error(e);
      $("#fdCount").textContent =
        "Catalogue unavailable. Close and reopen with an internet connection.";
    }
  }
  launch.onclick = open;
  if (location.hash === "#field") open();
})();
