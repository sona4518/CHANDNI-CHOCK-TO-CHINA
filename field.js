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
    if (["#field","#field/alerts"].includes(location.hash)) open();
  });
  visibility();
  document.head.insertAdjacentHTML(
    "beforeend",
    "<style>#fieldDesk summary{cursor:pointer;font-weight:600;padding:6px 0}#fieldDesk summary:focus-visible{outline:2px solid currentColor}#fieldDesk #fdTabs{margin-top:12px}#fieldDesk #fdRows details{margin:6px 0}#fieldDesk #fdRows details[open]{padding:12px 16px;background:#edf5ef;border-radius:14px}#fieldDesk #localFile{padding:12px 16px;margin-bottom:12px;border:1px solid #d2dfd9;background:#edf5ef;border-radius:12px;color:#13423d}#localFile summary{cursor:pointer;font-weight:600}#fieldDesk #fdTabs{display:flex;flex-wrap:wrap;gap:3px;padding:4px 0 12px;border-bottom:1px solid #d4dedc}#fieldDesk #fdTabs button{font-size:.94rem;margin:0}#fieldDesk article{border-left:3px solid #b7914b;padding-left:14px!important;margin:12px 0}#fieldDesk #fdRows article a{font-weight:600}#fdLaunch{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:22px 26px;width:100%;border:0;border-radius:18px;background:linear-gradient(90deg,#102a39ed,#232445ac),url(fuji.webp) center 58%/cover;color:white;margin:12px 0}#fdLaunch[hidden],#researchLaunch[hidden]+#fdLaunch{display:none}#fdLaunch strong,#fdHeading{font:normal 1.8rem Georgia,serif}#fieldDesk{width:min(1030px,96vw);max-width:96vw;height:90dvh;max-height:92vh;box-sizing:border-box;padding:0;background:#fbfaf5;color:#123c40;overflow:auto;border:0;border-radius:20px}#fieldDesk::backdrop{background:#051a26bb}#fieldDesk header{position:relative;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(90deg,#082934,#0829345e),url(jade.webp) center 55%/cover;color:white;padding:22px}#fieldDesk section{display:block;padding:16px 22px}#fieldDesk :is(input,textarea,button,select){background:white;color:#114647;border:1px solid #bdcfcb;padding:10px;border-radius:10px;max-width:100%;margin:3px;font:inherit;min-height:40px}#fieldDesk button[aria-pressed=true],#fieldDesk button:hover{background:#075958;color:white}#fieldDesk article{padding:18px 0;border-bottom:1px solid #c7d6d0;overflow-wrap:anywhere}#fieldDesk article a{color:#005ba3;text-decoration:underline}#fieldDesk :is(p,small){color:#405c61}#fieldDesk p{margin:7px 0}#fieldDesk textarea{width:95%}#fieldDesk h2{color:white;margin:0}#fdRows{line-height:1.5}</style>",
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
    storageKey = () =>
      "cctc:desk16:" +
      ((typeof account !== "undefined" && account.uid) || "guest");
  let key = storageKey(),
    generation = 0;
  function forget() {
    settings.open = false;
    basket.clear();refreshBasket();picks.open=false;
    message.textContent = "";
    generation++;
    dialog.removeAttribute("aria-busy");
    data = null;
    shown = [];
    terms = [];
    matrix = {};
    mode = "Briefing";
    q.value = "";
    rows.replaceChildren();
    $("#fdTerms").replaceChildren();
    showTerms();
    $("#fdTabs").replaceChildren();
    dialog.close();
  }
  addEventListener("radar-out", forget);
  addEventListener("cctc-user-changed", () => {
    if (key === storageKey()) return;
    const resume = dialog.open && account.uid && key.endsWith(":guest");
    if(resume) dialog.addEventListener("close",()=>open(),{once:true});
    forget();
  });
  LocalRefs.attach({ dialog, $, button, el, get: () => data, select });
  const save = () => {
    try {
      if (key !== storageKey()) return;
      localStorage.setItem(key, JSON.stringify({ terms, matrix }));
    } catch {
      $("#fdCount").textContent = "Storage unavailable. Export before closing.";
    }
  };
  function download(selection) {
    const picked=Array.isArray(selection);
    const f = $("#fdFormat").value,
      clean = (s) => String(s || "").replace(/[\r\n]/g, " "),
      csv = (s) =>
        '"' +
        clean(s)
          .replace(/^\s*[=+@-]/, "'$&")
          .replaceAll('"', '""') +
        '"';
    const lines = (picked ? selection : shown).map((x, i) => {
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
          [x.info, ...Object.values(x.evidence?.values || {})]
            .filter(Boolean)
            .join(" | "),
          ...(picked?[]:fields.map((k) => (mode === "Private" ? "" : matrix[url]?.[k]))),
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
          ...(picked ? [] : fields),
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
      (picked ? "Selected" : mode) +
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
  // A temporary bibliography. No private imports or reading-matrix notes.
  const basket=new Map(), picks=el("details","",$("section"));
  picks.id="fdSelected";
  $("#fdCount").before(picks);
  const tally=el("summary","",picks);
  tally.setAttribute("aria-live","polite");
  el("p","Select publications from different searches. Check the source before citing. This selection stays in this tab until you clear it, refresh the index, leave the account or reload.",picks);
  const send=button("Export selected",()=>download([...basket.values()]),picks);
  const clear=button("Clear selection",()=>{
    const old=new Map(basket);
    basket.clear();refreshBasket();
    const undo=button("Undo clear",()=>{
      for(const [key,item] of old)basket.set(key,item);
      refreshBasket();
    },pickedRows);
    undo.focus({preventScroll:true});
  },picks);
  const pickedRows=el("ol","",picks);
  const pickKey=x=>JSON.stringify([x.url,x.doi,x.date,x.title]);
  const controls=new WeakMap();
  function refreshBasket(){
    tally.textContent="Selected references · "+basket.size;
    send.disabled=clear.disabled=!basket.size;
    pickedRows.replaceChildren();
    for(const [key,x] of basket){
      const item=el("li","",pickedRows);
      const source=el("a",x.title,item);
      source.href=x.url;source.target="_blank";source.rel="noopener noreferrer";
      el("small",[x.org||x.publisher,x.date,x.date>new Date().toISOString().slice(0,10)&&"Forthcoming",x.doi,x.flagged&&"Check publisher notice"].filter(Boolean).join(" · "),item);
      const remove=button("Remove",()=>{basket.delete(key);refreshBasket();tally.focus({preventScroll:true})},item);
      remove.setAttribute("aria-label","Remove "+x.title);
    }
    for(const b of rows.querySelectorAll(".fdPick")){
      const on=basket.has(controls.get(b));
      b.setAttribute("aria-pressed",String(on));
      b.textContent=on?"Selected ✓":"Select reference";
      b.nextElementSibling.hidden=!on;
    }
  }
  refreshBasket();
  const canFile=x=>mode!=="Private" && x.title && /^https:\/\//i.test(x.url);
  addEventListener("activities-updated",()=>{if(dialog.open && data?.[mode])draw()});
  const ageContainer=document.createElement("div");$("#fdCount").before(ageContainer);
  Fresh.mount(ageContainer);window.addEventListener("publication-filter",()=>{if(dialog.open&&data){limit=25;draw()}});
  const publisherNotes={
  "10.4324/9781003617259": {
    "note": "Three British television documentaries and the framing of China.",
    "url": "https://www.routledge.com/Images-of-China-in-British-Television-Documentaries-Power-Perception-and-Media-Narrative/Wang/p/book/9781041017073"
  },
  "10.4324/9781003658450": {
    "note": "How journalists in mainland China, Hong Kong and Taiwan adapt to YouTube.",
    "url": "https://www.routledge.com/Chinese-Journalists-Turned-YouTubers-Cases-from-Mainland-China-Hong-K/Luqiu-Zhao/p/book/9781041111344"
  },
  "10.4324/9781003405962": {
    "note": "Digital media and changing social ties in China.",
    "url": "https://www.routledge.com/Chinese-Social-Networks-in-an-Age-of-Digitalization-Liquid-Guanxi/Au/p/book/9781032522913"
  },
  "10.4324/9781003261056": {
    "note": "Short video platforms and the Chinese screen industry.",
    "url": "https://www.routledge.com/Douyin-TikTok-and-Chinas-Online-Screen-Industry-The-Rise-of-Short-Vi/Su/p/book/9781003261056"
  },
  "10.1007/978-3-031-40530-3": {
    "note": "Popular journalism in China across political and cultural change.",
    "url": "https://link.springer.com/book/10.1007/978-3-031-40530-3"
  },
"10.1080/10810730.2026.2777934": {"note":"Online health information seeking in China. The publisher lists Xigang Qin and this DOI.","url":"https://www.tandfonline.com/doi/full/10.1080/10810730.2026.2777934","checked":"28 Dec 2026"},
"10.1177/17504813261515593": {"note":"Patient-initiated conversation in rural consultations. The publisher lists Xin Zhao and this DOI.","url":"https://journals.sagepub.com/doi/10.1177/17504813261515593","checked":"28 Dec 2026"},
"10.1057/s41599-026-10047-4": {"note":"The publisher describes a study of rural household consumption using China Household Finance Survey data.","url":"https://www.nature.com/articles/s41599-026-10047-4","checked":"28 Dec 2026"},
  "10.1075/japc.26042.cai": {
    "note": "Corpus analysis of China Daily coverage of rural elites from 2003 to 2025.",
    "url": "https://www.benjamins.com/catalog/japc.26042.cai"
  },
  "10.18848/2470-9247/cgp/a170": {
    "note": "Survey of 715 respondents on resistance to social media censorship in China.",
    "url": "https://cgscholar.com/publishers/articles/breaking-through-social-media-censorship"
  }
};
  function draw() {
    clearTimeout(pendingSearch);
    if(!data?.[mode])return;
    picks.hidden=mode==="Private" || !(basket.size || ["Library","Books","Citation checks","Upcoming"].includes(mode));
    ageContainer.hidden=!["Briefing","Library","Books","Notices","WeChat","Dossiers"].includes(mode);
    let needle = q.value.trim().toLowerCase();
    let match = (x, t) =>
      [
        x.title,
        x.org,
        x.publisher,
        x.info,
        ...Object.values(x.evidence?.values || {}),
        x.doi,
        x.target,
        ...(x.isbn || []),
        ...(x.authors || []),
        ...(x.editors || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(t);
    const fits = lens.query(needle);
    shown = data[mode].filter(
      (x) =>
        (!canFile(x)||!activities.hidden(x,"Research")) && fits(x) && (ageContainer.hidden||Fresh.applies(x.posted||x.date)) &&
        (!["Briefing","Library","Books","Notices","WeChat","Dossiers","Upcoming"].includes(mode)||window.study?.match(x)!==false) &&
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
    showTerms();
    $("#fdWatch").hidden = mode === "Private";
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
      $("#fdTabs").querySelector(`[data-section="${k}"]`).setAttribute(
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
      const review=publisherNotes[String(x.doi||"").toLowerCase()];
      if(review){
        el("p",review.note,card);
        const source=el("a","Publisher page checked · "+(review.checked||"26 Dec 2026")+" ↗",card);
        source.href=review.url;source.target="_blank";source.rel="noopener noreferrer";
      }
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
        [
          x.authors?.join(", ") || x.editors?.join(", "),
          x.info,
          typeof x.source === "string" && !x.source.startsWith("http")
            ? x.source
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
        card,
      );
      if(canFile(x))card.append(activities.button(x,"Research"));
      if(["Library","Books","Citation checks","Upcoming"].includes(mode)&&canFile(x)){
        const key=pickKey(x),on=basket.has(key);
        const pick=button(on?"Selected ✓":"Select reference",()=>{
          if(basket.has(key))basket.delete(key);else basket.set(key,x);
          refreshBasket();
        },card);
        pick.className="fdPick";controls.set(pick,key);
        const jump=button("View selection ↑",()=>{picks.open=true;tally.focus({preventScroll:true});picks.scrollIntoView({block:"start"})},card);
        jump.hidden=!on;
        pick.setAttribute("aria-pressed",String(on));
      }
      if(x.isbn?.length){
        const bad=x.isbn.filter(code=>!CCTCLens.validISBN(code))
        if(bad.length)el("strong","Check ISBN transcription with the publisher · "+bad.join(", "),card)
      }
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
      if (x.evidence) {
        const block = el("details", "", card);
        el("summary", "Review original clauses · " + x.evidence.day, block);
        for (let [label, text] of Object.entries(x.evidence.values)) {
          el("strong", label, block);
          el("p", text, block);
        }
      }
      if(x.evidence && /^https:\/\//.test(x.url) && ["Dossiers","Funding gaps"].includes(mode)){
        const block=el("details","",card),summary=el("summary","My source check",block)
        el("p","Open the official notice first. Tick only what you confirmed for this intake. Saved in this browser profile.",block)
        const owner=key, name=owner+":review:"+x.url
        const labels=["Deadline","Eligibility","Funding","Documents","Language"]
        const status=el("small","",block)
        status.role="status"
        const controls=[]
        let saved={}
        try{ saved=JSON.parse(localStorage.getItem(name)||"{}")||{} }catch{}
        const update=()=>{
          const n=controls.filter(x=>x.checked).length
          summary.textContent="My source check · "+n+"/5"
        }
        for(const label of labels){
          const clause=x.evidence.values?.[label]||""
          const container=el("div","",block)
          const tick=el("input","",container)
          tick.type="checkbox";tick.ariaLabel="I checked "+label
          tick.style.cssText="width:21px;height:21px;min-height:0;vertical-align:middle;accent-color:#087561"
          controls.push(tick)
          const caption=el("span","",container)
          const drawLabel=()=>{
            const prior=saved[label]
            tick.checked=!!prior && prior.clause===clause
            caption.textContent=label+(tick.checked?" · checked "+prior.day:prior?" · wording changed, check again":clause?"":" · check the full notice")
          }
          drawLabel()
          tick.onchange=()=>{
            if(owner!==storageKey()){dialog.close();return}
            const previous=saved[label]
            if(tick.checked)saved[label]={clause,day:new Date().toISOString().slice(0,10)}
            else delete saved[label]
            try{
              localStorage.setItem(name,JSON.stringify(saved))
              status.textContent="Saved on this device"
            }catch{saved[label]=previous;status.textContent="Storage unavailable. This change was not saved."}
            drawLabel();update()
          }
        }
        update()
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
      for (let a of x.links || [])
        if (/^https:\/\//.test(a.url)) {
          const l = el("a", a.label, card);
          l.href = a.url;
          l.target = "_blank";
          l.rel = "noopener noreferrer";
          l.style.display = "inline-block";
          l.style.margin = "3px 14px 4px 0";
        }
      if (x.works)
        button(
          "Read papers",
          () => {
            q.value = x.title;
            select("Library");
          },
          card,
        );
      if (x.journal || x.isbn) {
        if (x.authors?.length && mode === "Library") {
          const net = el("details", "", card);
          el("summary", "Explore connections", net);
          net.ontoggle = () => {
            if (!net.open || net.childElementCount > 1) return;
            for (const author of x.authors.slice(0, 8)) {
              const works = data.Library.filter((a) =>
                a.authors?.includes(author),
              );
              const peers = new Set(
                works.flatMap((w) => w.authors).filter((k) => k !== author),
              );
              button(
                author + " · " + works.length + " works",
                () => {
                  q.value = author;
                  select("Library");
                },
                net,
              );
              el(
                "p",
                "Shared bylines · " +
                  ([...peers].slice(0, 5).join(" · ") || "None indexed"),
                net,
              );
            }
            el(
              "small",
              "Names may identify different people. Confirm on the original paper.",
              net,
            );
          };
        }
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
            t.oninput = () => {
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
  const lens = CCTCLens.create(q, draw);
  const hints = {
    Access:
      "Choose a database. Directory links open the provider. A search request may still fail or return no matches.",
    Supervisors:
      "Official faculty evidence. A listed doctoral role does not guarantee a funded opening. Check the linked department.",
    Repository:
      "Separate leads for preprints, deposits, datasets and works with uncertain publication type. Verify before citing.",
    Universities:
      "University directory from ROR. Partial means at least one section failed. A readable page does not prove that applications are open.",
    Outlets:
      "Public metadata grouped by outlet. Chinese records are counted by article language. Check ISSN and peer review before submitting.",
    WeChat: "Public references from university notices. Private feeds and subscriber-only posts are outside this index.",
    Dossiers: "Extracted clauses are leads. Always confirm the application year, deadline and funding on the official notice.",
    Profiles:
      "ORCID identifiers from OpenAlex bylines. Verify current role and supervision on the institutional page.",
    Private:
      "Choose Private import to read an authorized file. Clearing the desk removes imported records.",
    Changes:
      "Evidence of changed application wording or publication updates. Verify the source before relying on a new date.",
    Circulars:
      "Public PDF leads and extracted text. Check the original even when OCR finds a possible deadline.",
    Deadlines:
      "Possible dates from the source text. These are not verified deadlines. Check the route and time zone first.",
    Upcoming:
      "Forthcoming books by catalogue date. Follow a publisher, title or author for new discoveries.",
    Briefing:
      "Last 7 days of discoveries. Follow a keyword to narrow the briefing. All follows and notes are local to this browser profile, separate for each account.",
    Notices:
      "Candidate announcements only. Check application route and deadline on the official page. Dates shown are posting dates.",
    Cycles:
      "Historical posting months are clues only. No opening date or funding is guaranteed.",
    Issues:
      "Number gaps within a volume can reflect combined issues or topic filtering. Check the journal before reporting a missing issue.",
    Sources:
      "Last collection status. No match is different from an inaccessible source. Search HTTP, timeout or No match.",
    Matrix:
      "Use CSV to export notes. Stored in this browser profile under the active account. Leave confidential data out.",
    Authors:
      "Names derived from article bylines. Namesakes can overlap. Confirm identity and supervision at the institution.",
    Topics:
      "Select a subject to see connected articles, researchers and books.",
  };
  const across=document.createElement("div")
  across.className="studyCue"
  q.before(across)
  const searchAll=button("Search across collections",()=>{
    const term=q.value.trim().toLowerCase()
    across.replaceChildren(searchAll)
    if(!term||!data){across.append(" Enter your search below once the catalogue loads.");q.focus();return}
    const matches=lens.query(term)
    for(const k of ["Library","Books","Notices","Dossiers","Supervisors"]){
      if(!data[k]) continue
      const n=data[k].filter(matches).length
      const jump=button(k+" · "+n,()=>{
        mode=k;limit=25;$("#fdHint").textContent=hints[k]||"Search this collection."
        draw();$("#fdCount").scrollIntoView({block:"center"})
      },across)
      jump.disabled=!n
    }
  },across)
  function resetAcross(){across.replaceChildren(searchAll)}
  dialog.addEventListener("input",resetAcross)
  function select(k) {
    resetAcross()
    lens.reset();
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
  let pendingSearch;
  q.oninput = () => {
    clearTimeout(pendingSearch);
    if(!data||!data[mode])return;
    limit=25;
    if(data[mode].length<2000)draw();
    else pendingSearch=setTimeout(()=>{if(dialog.open&&data?.[mode])draw()},150);
  };
  $("#fdMore").onclick = () => {
    limit += 25;
    draw();
  };
  $("#fdExport").onclick = download;
  const settings = el("details", "", $("section"));
  $("#fdTabs").before(settings);
  el("summary", "Workspace · back up, restore or refresh", settings);
  el(
    "p",
    "Signed-in users can save a snapshot in their private Notebook. Includes follows and reading notes only. Imported files stay in this tab.",
    settings,
  );
  const message = el("p", "", settings);
  message.role = "status";
  const prefix = "CCTC desk · ";
  function restore(raw) {
    const o = JSON.parse(raw);
    if (
      o.version !== 1 ||
      !Array.isArray(o.terms) ||
      !o.matrix ||
      typeof o.matrix !== "object" ||
      !o.terms.every((t) => typeof t === "string")
    )
      throw Error();
    const valid = Object.entries(o.matrix).filter(
      ([k, v]) =>
        k.startsWith("https://") &&
        v &&
        typeof v === "object" &&
        Object.entries(v).every(
          ([k, t]) => fields.includes(k) && typeof t === "string",
        ),
    );
    if (
      !confirm(
        "Add " +
          valid.length +
          " records and " +
          o.terms.length +
          " follows? Existing local notes take priority.",
      )
    )
      return;
    matrix = { ...Object.fromEntries(valid), ...matrix };
    terms = [...new Set([...terms, ...o.terms])];
    data.Matrix = data.Library.filter((x) => matrix[x.url]);
    q.value = "";
    message.textContent =
      "Merged on this device. Only indexed records appear in Matrix.";
    save();
    select("Matrix");
  }
  function action(label, act) {
    const b = button(
      label,
      async () => {
        if (!data || key !== storageKey()) return;
        b.disabled = true;
        message.textContent = "";
        try {
          await act(key);
        } catch {
          message.textContent =
            "Could not complete that action. Check your account, connection and file.";
        } finally {
          b.disabled = false;
        }
      },
      settings,
    );
  }
  action("Save to Notebook", async (scope) => {
    if (!window.radarStore || !account.uid) {
      message.textContent = "Sign in to use your private Notebook.";
      return;
    }
    const body = JSON.stringify({ version: 1, terms, matrix });
    if (body.length > 12000) {
      message.textContent =
        "This snapshot exceeds the 12,000 character Notebook limit. Export your matrix as CSV.";
      return;
    }
    await window.radarStore.writeNote({
      id: crypto.randomUUID(),
      title: prefix + new Date().toISOString(),
      owner: account.uid,
      body,
    });
    if (scope === storageKey())
      message.textContent =
        "Saved. Open Notebook to review or remove the copy.";
  });
  action("Merge latest backup", async (scope) => {
    if (!window.radarStore || !account.uid) {
      message.textContent = "Sign in to restore a backup.";
      return;
    }
    const n = (await window.radarStore.notes()).find((x) =>
      x.title.startsWith(prefix),
    );
    if (scope !== storageKey() || !dialog.open) return;
    if (n) restore(n.body);
    else message.textContent = "No desk backups found.";
  });
  action("Import v1.5 notes", () => {
    if (
      !confirm(
        "Only continue on your own browser profile. The earlier version shared notes between sign-ins.",
      )
    )
      return;
    const old = localStorage.getItem("cctc:field15");
    if (old) restore(JSON.stringify({ ...JSON.parse(old), version: 1 }));
    else message.textContent = "No earlier notes in this browser.";
  });
  action("Refresh public index", async () => {
    if (
      data?.Private?.length &&
      !confirm("Refresh clears imported private references. Continue?")
    )
      return;
    $("#localFile input").value = "";
    $("#localFile [role=status]").textContent = "";
    data = null;
    rows.replaceChildren();
    $("#fdTabs").replaceChildren();
    q.value = "";
    mode = "Briefing";
    basket.clear();refreshBasket();picks.open=false;
    await open(true);
  });

  action("Daily calendar check", () => {
    const when = new Date();
    when.setDate(when.getDate() + 1);
    const start = [
      when.getFullYear(),
      String(when.getMonth() + 1).padStart(2, "0"),
      String(when.getDate()).padStart(2, "0"),
    ].join("");
    const url = "https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#field";
    const body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//CCTC//Reading//EN",
      "BEGIN:VEVENT",
      "UID:reading-desk-v1@cctc",
      "DTSTAMP:" +
        new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
        "Z",
      "DTSTART:" + start + "T090000",
      "DURATION:PT15M",
      "RRULE:FREQ=DAILY",
      "SUMMARY:CCTC daily research review",
      "URL:" + url,
      "DESCRIPTION:Check your latest matches\\n" + url.slice(0, 22),
      " " + url.slice(22),
      "BEGIN:VALARM",
      "TRIGGER:PT0M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Review CCTC",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    a.download = "CCTC-daily.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    message.textContent =
      "Import once into your calendar. Starts tomorrow at 09:00 local time. Change or remove the reminder in Calendar.";
  });
  const opt = el("details", "", settings);
  opt.id="dailyDesk";
  settings.id="deskBackup";
  settings.before(opt);
  el("summary", "Daily research briefing", opt);
  el(
    "p",
    "Get a daily count of new matches. Push uses devices with News enabled. Only your keywords and delivery choices are saved to your account.",
    opt,
  );
  el("h4","01   Delivery",opt);
  const choices = ["Email", "Push"].map((label) => {
    const l = el("label", label + " ", opt);
    const t = el("input", "", l);
    t.type = "checkbox";
    l.style.cssText="display:inline-flex;align-items:center;gap:10px;margin-right:24px;min-height:44px";
    t.style.cssText="width:22px;height:22px;min-height:0;margin:0;order:-1";
    return t;
  });
  el("h4","02   Keywords",opt);
  const follows=el("p","",opt);
  const received=el("p","",opt);
  received.setAttribute("role","status");
  const signIn = button("Sign in to save briefing", () => {
    dialog.close();
    document.getElementById("login").click();
  }, opt);
  const deliveryActions = [];
  function showTerms(){
    const canSave = !!(window.cctcDB && account.uid);
    signIn.hidden = canSave;
    for(const action of deliveryActions) action.disabled = !canSave;
    if (!canSave) received.textContent = "Local only. Sign in, then reopen Research desk to choose keywords for your account.";
    follows.textContent="No followed searches yet";
    if (terms.length) {
      follows.textContent="Selected on this device · Click × to unfollow ";
      if(terms.length>25) follows.append("Only the first 25 will be sent. ");
      for(const term of terms) button(term+" ×",()=>{
        terms=terms.filter(t=>t!==term);
        save();draw();
        if(account.uid) received.textContent="Unsaved changes";
      },follows).setAttribute("aria-label","Unfollow "+term);
    }
  }
  const addTerm=el("input","",opt);
  addTerm.placeholder="Add a keyword, e.g. journalism";
  addTerm.setAttribute("aria-label","Briefing keyword");
  function addKeyword(){
    const value=addTerm.value.trim().toLowerCase();
    if(!value)return;
    if(!terms.includes(value)){
      if(terms.length>=25){received.textContent="Remove a follow before adding another.";return}
      terms.push(value);save();draw();
      if(account.uid) received.textContent="Unsaved changes";
    }
    addTerm.value="";showTerms();
  }
  button("Add keyword",addKeyword,opt);
  addTerm.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();addKeyword()}};
  opt.ontoggle=()=>{if(opt.open)showTerms()};
  for(const input of choices) input.onchange=()=>{if(account.uid)received.textContent="Unsaved changes";};
  function clearPreferences() {
    received.textContent=follows.textContent=addTerm.value="";
    for (let t of choices) t.checked = false;
    opt.open = false;
  }
  // The native close event can arrive after a hash change reopens the dialog.
  dialog.addEventListener("close", () => { if (!dialog.open) clearPreferences(); });
  async function preference(write) {
    if (!window.cctcDB || !account.uid) {
      received.textContent = "Please sign in first.";
      return;
    }
    if(write && addTerm.value.trim()) {
      addKeyword();
      if(addTerm.value.trim()) return;
    }
    received.textContent=write?"Checking saved preferences…":"Reading server preferences…";
    const scope = storageKey(),
      owner = account.uid;
    const { data: ready, error } = await window.cctcDB
      .from("desk_status")
      .select("last_run,email_ready,push_ready")
      .eq("id", 1)
      .maybeSingle();
    if (scope !== storageKey() || !dialog.open) return;
    const enabled = choices.some((t) => t.checked);
    if (
      (!write || enabled) &&
      (error ||
        !ready ||
        !(Date.parse(ready.last_run) > Date.now() - 36 * 3600000))
    ) {
      received.textContent =
        "Delivery service unavailable. Use Daily calendar check for now.";
      return;
    }
    if (write && enabled && !terms.length) {
      received.textContent = "Follow at least one search before subscribing.";
      return;
    }
    if (
      write &&
      enabled &&
      ((choices[0].checked && !ready.email_ready) ||
        (choices[1].checked && !ready.push_ready))
    ) {
      received.textContent = "That channel is unavailable.";
      return;
    }
    const t = window.cctcDB.from("desk_preferences");
    const expected={email:choices[0].checked,push:choices[1].checked,terms:terms.slice(0,25)};
    const result = await (write
      ? enabled
        ? t.upsert({
            owner,
            terms: terms.slice(0, 25),
            email: choices[0].checked,
            push: choices[1].checked,
          })
        : t.delete().eq("owner", owner)
      : t.select("email,push,terms").eq("owner", owner).maybeSingle());
    if (scope !== storageKey() || !dialog.open) return;
    if (result.error) {
      received.textContent =
        "Delivery service unavailable. Check with the administrator.";
      return;
    }
    const check = write ? await window.cctcDB.from("desk_preferences").select("email,push,terms").eq("owner",owner).maybeSingle() : result;
    if(scope!==storageKey()||!dialog.open)return;
    const row=check.data;
    if(check.error || (write && (enabled ? !row || row.push!==expected.push ||
        row.email!==expected.email || JSON.stringify(row.terms)!==JSON.stringify(expected.terms) : !!row))){
      received.textContent="Could not confirm your changes. Read preferences and check the server list.";
      return;
    }
    choices[0].checked=!!row?.email;
    choices[1].checked=!!row?.push;
    received.textContent=row ? (write?"Saved and checked":"On server")+" · "+row.terms.length+" keywords · "+row.terms.join(", ") : "Daily delivery switched off.";
  }
  for (const [label, v] of [
    ["Read preferences", false],
    ["Save briefing", true],
  ])
    deliveryActions.push(button(
      label,
      () =>
        preference(v).catch(
          () => (received.textContent = "Service unavailable."),
        ),
      opt,
    ));

  opt.append(received);
  const jump=button("Briefing settings",()=>{
    opt.open=true;
    opt.scrollIntoView({block:"start"});
    opt.querySelector("summary").focus({preventScroll:true});
  },$("header"));

  jump.className="deskJump";
  const availability=document.createElement("p");
  availability.id="fdAvailability";
  availability.setAttribute("role","status");
  $("#fdHint").before(availability);
  // Catalogues are independent. Missing sources must stay visible as coverage gaps.
  const defaults={
    discovery:{notices:[],toc:[],books:[],checks:[]},
    research:{journals:[],articles:[]},
    field:{notes:[],papers:[],books:[],checks:[]},
    catalogue:{records:[],checks:[]},
    portals:[], shelf:{records:[],books:[],checks:[]},
    updates16:{changes:[],corrections:[],circulars:[],dossiers:{},history:{}},
    supplement:{records:[],books:[],checks:[],additional:[]},
    access:[], "faculty-checks":[]
  };
  function validFeed(n,value){
    const sample=defaults[n];
    if(Array.isArray(sample))return Array.isArray(value);
    return value && Object.keys(sample).every(key=>Array.isArray(sample[key])
      ? Array.isArray(value[key]) : key==="history" || (value[key] && typeof value[key]==="object"));
  }
  const publishedHashes=new Map();
  const pulse=el("div","",$("section"));
  pulse.className="publicationPulse";
  $("#fdTabs").before(pulse);
  const pulseStatus=el("span","",pulse);
  pulseStatus.setAttribute("role","status");
  const recheck=button("Check for changes",()=>checkEditions(true),pulse);
  let lastCheck=0;
  async function checkEditions(force=false){
    if(!LiveData.published()&&!force)return;
    if(!dialog.open||!data||recheck.disabled||dialog.hasAttribute("aria-busy")||!force&&Date.now()-lastCheck<240000)return;
    recheck.disabled=true;
    const epoch=generation;
    try{
      pulseStatus.textContent="Checking public collections…";
      const versions=await LiveData.revisions(undefined,force);
      if(epoch!==generation||!dialog.open)return;
      const updated=Object.keys(versions).filter(name=>versions[name].hash!==publishedHashes.get(name));
      if(updated.length||force&&!LiveData.published()){
        pulseStatus.textContent="Refreshing changed collections…";
        await open(true,versions);
      }else{
        lastCheck=Date.now();
        pulseStatus.textContent=Object.keys(versions).length<9?"Could not confirm all collection versions. Keeping your current view.":"No newer edition found · "+new Date().toLocaleTimeString();
      }
    }finally{recheck.disabled=false}
  }
  addEventListener("radar-sync",e=>checkEditions(e.detail?.manual));
  async function open(refresh = false,versions) {
    let fallback = 0;
    if (key !== storageKey()) {
      forget();
      key = storageKey();
    }
    if(dialog.open && dialog.hasAttribute("aria-busy") && refresh!==true)return;
    const epoch = ++generation;
    if (!dialog.open) {
      clearPreferences();
      dialog.showModal();
    }
    if(location.hash==="#field/alerts") {opt.open=true; showTerms();}
    if (data && !refresh) {checkEditions();return}
    const prior=data;
    dialog.setAttribute("aria-busy","true");
    const progress=$("#fdCount");
    let completed=0;
    progress.setAttribute("role","status");
    progress.textContent = "Reading catalogues…";
    try {
      const unavailable=[],saved=[],hashes=new Map();
      versions??=await LiveData.revisions(undefined,refresh===true);
      if(epoch!==generation||!dialog.open)return;
      const namesToRead=Object.keys(defaults),loaded=[];
      // Limit simultaneous decompression on low-memory browsers.
      async function readOne(n){
          try {
          try{
            if(n==="access"){
              const r=await fetch("access.json",{signal:AbortSignal.timeout(10000)});
              if(r.ok){const parsed=await r.json();if(validFeed(n,parsed))return parsed}
            }else{
              const result=await LiveData.publicCopy(n,versions[n],value=>validFeed(n,value)&&
                (Array.isArray(value)?value.length:n==="research"?value.articles.length&&value.journals.length:
                 "records" in value?value.records.length:true));
              if(result.saved)saved.push(n);
              hashes.set(n,result.hash);
              return result.data;
            }
          }catch{}
          if(location.protocol==="file:"){
            try{
              const value=await new Promise((resolve,reject)=>{
                const req=new XMLHttpRequest();
                req.onload=()=>resolve(req.response);
                req.onerror=req.ontimeout=reject;
                req.open("GET",n+".json");req.responseType="json";req.timeout=12000;req.send();
              });
              if(validFeed(n,value))return value;
            }catch{}
          }
          unavailable.push(n);
          return defaults[n];
          } finally {if(epoch===generation && dialog.open)progress.textContent="Reading catalogues · "+(++completed)+" / "+Object.keys(defaults).length}
      }
      let cursor=0;
      async function nextFile(){
        while(cursor<namesToRead.length){
          const i=cursor++;
          loaded[i]=await readOne(namesToRead[i]);
          if(epoch!==generation||!dialog.open)return;
          await new Promise(resolve=>setTimeout(resolve,0));
        }
      }
      await Promise.all([nextFile(),nextFile(),nextFile()]);
      if(epoch!==generation||!dialog.open)return;
      if(prior&&(unavailable.length||saved.some(n=>publishedHashes.get(n)&&publishedHashes.get(n)!==hashes.get(n))))throw Error("Incomplete update");
      const [d,r,f,alex,portals,shelf,updates,other,access,facultyChecks]=loaded;
      const copies=[...new Set(saved)].filter(n=>!unavailable.includes(n));
      fallback=copies.length+unavailable.length;
      availability.hidden=!fallback;
      availability.textContent=[
        unavailable.length?"Results incomplete. Missing "+unavailable.join(", ")+".":"",
        copies.length?"Saved data for "+copies.join(", ")+".":"",
        fallback?"Retry in Workspace → Refresh public index.":""
      ].filter(Boolean).join(" ");
      if(unavailable.length===Object.keys(defaults).length)throw Error("No catalogue loaded");
      try {
        if (epoch !== generation || !dialog.open) return;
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
      const people = new Map(),
        outlets = new Map(),
        corrections = new Set(
          updates.corrections.map((x) => x.target.toLowerCase()),
        );
      const norm = (t) =>
        (t || "")
          .normalize("NFKC")
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]/gu, "");
      // Chunk the expensive Unicode and ID comparisons, including on WebKit.
      let resumeAt=performance.now()+12;
      const yieldToView=async()=>{
        await new Promise(resolve=>setTimeout(resolve,0));
        if(epoch!==generation||!dialog.open)throw Error("Closed");
        resumeAt=performance.now()+12;
      };
      async function distinct(records) {
        const seen = new Set();
        const result=[];
        for(const x of records){
          if(performance.now()>=resumeAt)await yieldToView();
          const keys = [
            x.url?.toLowerCase(),
            x.doi?.toLowerCase()||x.url?.toLowerCase().split("doi.org/")[1],
            ...(x.isbn || []).map(t=>t.replace(/[^\dX]/gi,"")),
            "title:" + norm(x.title) + String(x.date || "").slice(0, 4),
          ].filter(Boolean);
          const duplicate=keys.some(k=>seen.has(k));
          keys.forEach((k) => seen.add(k)); if(!duplicate)result.push(x);
        }
        return result;
      }
      const extra = await distinct([
        ...alex.records,
        ...shelf.records,
        ...other.records,
      ]);
      for (let x of extra) {
        if(performance.now()>=resumeAt)await yieldToView();
        for (let [title, url, org] of x.people || [])
          if (/^https:\/\/orcid.org\/\d/.test(url)) {
            const p = people.get(url) || { title, url, org, works: [] };
            p.works.push(x.title);
            if (!p.org) p.org = org;
            people.set(url, p);
          }
        if (x.org && !x.book) {
          const outletKey = norm(x.org);
          let o = outlets.get(outletKey) || {
            title: x.org,
            url: x.url,
            count: 0,
            latest: "",
            zh: 0,
            org: x.issn || "Check ISSN",
          };
          o.count++;
          if (x.lang === "zh") o.zh++;
          if (x.date > o.latest) {
            o.latest = x.date;
            o.url = x.url;
          }
          outlets.set(outletKey, o);
        }
      }
      // Let close, keyboard input and the loading message reach the screen between indexing passes.
      await new Promise(resolve=>setTimeout(resolve,0));
      if(epoch!==generation||!dialog.open)return;
      progress.textContent="Organising books and journals…";
      const books = (await distinct([
        ...d.books,
        ...f.books,
        ...shelf.books,
        ...other.books,
        ...alex.records
          .filter((x) => x.book)
          .map((x) => ({
            ...x,
            publisher: x.org || "Publisher to check",
            isbn: [],
          })),
      ]))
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
      const extraArticles = extra
        .filter((x) => !x.book && x.date <= today)
        .map((x) => ({
          ...x,
          journal: x.issn || x.org,
          doi: x.url.startsWith("https://doi.org/") ? x.url.slice(16) : "",
        }));
      let articles = await distinct([...r.articles, ...extraArticles]);
      for(let i=0;i<articles.length;i++){
        if(performance.now()>=resumeAt)await yieldToView();
        const x=articles[i];
        for (let n of x.authors) authors.set(n, (authors.get(n) || 0) + 1);
        let k = x.journal + " " + x.volume;
        if (x.volume && /^\d{1,2}$/.test(x.issue)) {
          if (!groups.has(k)) groups.set(k, new Set());
          groups.get(k).add(+x.issue);
        }
        articles[i]={
          ...x,
          org: names.get(x.journal) || x.org,
          flagged: corrections.has(x.doi?.toLowerCase()),
          seen: x.seen || x.added?.slice(0, 10),
          info: [
            corrections.has(x.doi?.toLowerCase())
              ? "Publisher update — check the notice"
              : "",
            x.lang,
            x.doi,
          ]
            .filter(Boolean)
            .join(" · "),
        };
      }
      const latestByJournal = new Map();
      for (const x of articles) {
        const latest = latestByJournal.get(x.journal);
        if (!latest || (x.date || "") > (latest.date || "")) latestByJournal.set(x.journal, x);
      }
      for (let j of r.journals) {
        const first = latestByJournal.get(j.id);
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
      await new Promise(resolve=>setTimeout(resolve,0));
      if(epoch!==generation||!dialog.open)return;
      progress.textContent="Connecting sources to application notices…";
      const rowsByEdition = CCTCEditions.merge([
        ...d.notices,
        ...portals.flatMap((p) => p.notices || []),
        ...f.notes,
      ]);
      const editionCounts = new Map();
      for (const x of rowsByEdition) editionCounts.set(x.url, (editionCounts.get(x.url) || 0) + 1);
      const dossierFor=x=>{
        const latest=updates.dossiers[x.url];
        if(latest?.edition===CCTCEditions.key(x))return latest;
        if(latest&&!latest.edition&&editionCounts.get(x.url)===1)return latest;
        return updates.history?.[x.url]?.findLast(v=>v.edition===CCTCEditions.key(x));
      };
      const notices=rowsByEdition.map((x) => {
        const evidence = CCTCEditions.checkedGuide(x,dossierFor(x));
        return {
        ...x,
        editionKey: CCTCEditions.key(x), date: x.posted,
        evidence,
        links: evidence?.links,
        info: [
          x.type,
          x.candidate
            ? (x.candidate < today ? "Past date" : "Date to confirm") +
              " " +
              x.candidate
            : "",
          evidence?.reviewedDate || (x.quote ? "Check deadline text — " + x.quote : "Deadline unconfirmed"),
          x.signals?.join(", "),
        ]
          .filter(Boolean)
          .join(" · "),
        };
      });
      const library = unique([...articles, ...books, ...d.toc, ...f.papers]);
      const warning = new Map()
      for (const c of updates.corrections){
        const id=c.target?.trim().toLowerCase()
        if(!id)continue
        if(!warning.has(id))warning.set(id,[])
        warning.get(id).push(c)
      }
      progress.textContent="Indexing library…";
      const topicTitles = [];
      let nextYield=performance.now()+16;
      for (const x of library) {
        if(performance.now()>=nextYield){
          await new Promise(resolve=>setTimeout(resolve,0));
          if(epoch!==generation||!dialog.open)return;
          nextYield=performance.now()+24;
        }
        topicTitles.push((x.title||"").toLowerCase());
        const c = warning.get(
          (x.doi || x.url?.replace("https://doi.org/", "") || "").toLowerCase(),
        );
        if (c) {
          x.flagged = true;
          x.info = [...new Set(c.map(n=>n.org))].join(" · ") + " · " + (x.info || "");
          x.links = [...(x.links||[]),...c.map(n=>({ label: "Read publisher notice · "+n.org, url: n.url }))];
        }
      }
      // The latest crawl and historical evidence answer different questions.
      const lastFull=p=>(p.history||[]).findLast(h=>["Matched","No match"].includes(h.state))?.date;
      const university = portals.map((p) => ({
        title: p.org + " · " + p.zh,
        url: p.url,
        org: p.state,
        date: p.date,
        info: [
          p.last ? "Last readable " + p.last : "No successful check",
          (!p.read||p.state==="Partial")&&lastFull(p) ? "Last complete scan "+lastFull(p) : "",
          !p.read&&p.notices?.length ? p.notices.length+" retained notices · recheck at source" : "",
          p.sectionFailure,
          p.readPages?.length ? p.readPages.length+" individual pages read" : "",
          p.failedPages?.length ? p.failedPages.length+" unresolved pages" : "",
          p.links.map((x) => x.label).join(" · "),
        ]
          .filter(Boolean)
          .join(" · "),
        links: [{ label: "ROR", url: p.ror }, ...p.links,...(p.failedPages||[]).map((url,i)=>({url,label:"Check unresolved page "+(i+1)}))],
      }));
      const venues = [...outlets.values()]
        .map((o) => ({
          ...o,
          date: o.latest,
          info:
            o.count +
            " indexed · " +
            o.zh +
            " Chinese records · sample publication",
        }))
        .sort((a, b) => b.zh - a.zh || b.count - a.count);
      const profiles = [...people.values()].map((p) => ({
        ...p,
        info:
          p.works.length +
          " matching works · " +
          p.works.slice(0, 2).join(" / "),
      }));
      const partial=portals.filter(p=>p.read&&p.state==="Partial").length;
      const unread=portals.filter(p=>!p.read).length;
      const previouslyRead=portals.filter(p=>!p.read&&p.last).length;
      const batchDate=portals.reduce((d,p)=>p.date>d?p.date:d,"");
      const coverage=portals.length
        ? "Checks through "+batchDate+" · "+(portals.length-unread)+" of "+portals.length+" campuses readable on their latest check, including "+partial+" partial. "+unread+" unavailable. "+
          (unread ? previouslyRead+" of those have an earlier successful read. "+(unread-previouslyRead)+" have no successful read on record. " : "")
        : "Campus data unavailable. ";
      Object.assign(hints,{
        Universities:coverage+"Check the official page for deadlines. A readable page may have no relevant notices.",
        "Citation checks":"Library records with a linked correction, concern or withdrawal. Read the notice before citing. "+(updates.watch?"Retraction Watch last checked "+updates.watch.checked+" across "+updates.watch.identifiers+" source identifiers.":""),
        "Campus gaps":coverage+"Some pages could not be read. Check the university links directly. A failed check does not mean that applications are closed.",
        "Funding gaps":"These notices lack an extracted funding amount or closing date. Check the source before planning. An empty field does not imply zero funding."
      })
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
        WeChat: CCTCEditions.merge(notices.flatMap(n=>(n.links||[]).filter(a=>a.url?.startsWith("https://mp.weixin.qq.com/s")).map(a=>({
          url:a.url,title:n.title,org:n.org,date:n.posted,
          info:"Linked by the institution. The heading and date describe the referring notice. Check the post for changes.",
          links:[{label:"University notice",url:n.url}]
        })))),
        Dossiers: notices.filter(n=>n.evidence).map(n=>{
          const missing=["Deadline","Eligibility","Documents","Funding","Language"].filter(k=>!n.evidence.values?.[k]);
          return {...n,info:"Extracted "+n.evidence.day+" · "+(missing.length?"Check manually: "+missing.join(", "):"All five fields found. Confirm the wording.")+" · "+n.info};
        }),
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
        Supervisors: unique([...CCTCLens.faculty, ...facultyChecks]),
        Access: access.map(([title, path, org, info]) => ({
          title,
          url: "https://" + path,
          org,
          info,
        })),
        Repository: other.additional.map((x) => ({
          ...x,
          info: x.source + " · " + x.kind,
        })),
        Universities: university,
        Outlets: venues,
        Profiles: profiles,
        Changes: [...updates.corrections, ...updates.changes],
        "Citation checks": library.filter(x=>x.flagged),
        "Campus gaps": university.filter(x=>!["Matched","No match"].includes(x.org)),
        "Funding gaps": notices.filter(x=>x.evidence && (!x.evidence.values?.Funding||!x.evidence.values?.Deadline)).map(x=>({...x,info:"Confirm "+["Funding","Deadline","Eligibility","Documents","Language"].filter(k=>!x.evidence.values?.[k]).join(", ")+" on the institution page. "+x.info})),
        Circulars: updates.circulars,
        Private: prior?.Private||[],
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
            topicTitles.reduce((count,t)=>count+Number(t.includes(title.toLowerCase())),0) + " title matches",
        })),
        Matrix: library.filter((x) => matrix[x.url]),
        Sources: [
          ...other.checks.map((x) => ({
            title: x.q,
            org: x.source,
            date: other.day,
            info:
              x.failed ||
              x.retrieved +
                " retrieved · " +
                x.matched +
                " candidates before deduplication",
          })),
          ...university,
          ...[
            ...shelf.checks.map((x) => ({
              title: x.term || x.query || "Catalogue search",
              org: "Crossref",
              info: x.failed || x.count + " results",
              date: shelf.day,
            })),
            ...alex.checks.map((x) => ({
              title: x.q,
              org: "OpenAlex · page " + x.page,
              info: x.failed || x.found + " results",
              date: alex.day,
            })),
          ],
          ...[...d.checks, ...f.checks].map((x) => ({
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
        ],
      };
      $("#fdTabs").replaceChildren();
      const sections = {
        "My research": ["Briefing","Matrix","Private"],
        "Applications": ["Notices","Deadlines","Dossiers","Cycles","WeChat","Circulars"],
        "Reading": ["Library","Books","Upcoming","Outlets","Issues","Repository"],
        "People & places": ["Universities","Supervisors","Profiles","Authors","Topics"],
        "Verification": ["Citation checks","Campus gaps","Funding gaps","Changes","Sources","Access"]
      };
      const remaining = new Set(Object.keys(data));
      for(const [group,names] of Object.entries(sections)){
        const row=el("div","",$("#fdTabs"));
        row.setAttribute("role","group");
        row.setAttribute("aria-label",group);
        el("strong",group,row);
        for(const k of names){
          if(!remaining.delete(k)) continue;
          button(k,()=>{q.value="";select(k)},row).dataset.section=k;
        }
      }
      for(const k of remaining) button(k,()=>{q.value="";select(k)},$("#fdTabs")).dataset.section=k;
      if(prior){
        const y=dialog.scrollTop;
        draw();dialog.scrollTop=y;
      }else select(mode);
      publishedHashes.clear();
      for(const [name,hash] of hashes)publishedHashes.set(name,hash);
      lastCheck=Date.now();
      pulseStatus.textContent=(fallback?"Using saved or partial data":"Public index")+" · research "+(r.logs?.[0]?.time?.slice(0,10)||"unknown")+" · campuses "+(batchDate||"unknown");
      if (refresh === true || fallback)
        message.textContent = fallback
          ? fallback + " files unavailable or using bundled copies."
          : "Public index refreshed.";
    } catch (e) {
      if(epoch!==generation)return;
      console.warn("Public index could not be refreshed",e?.name);
      if(prior){
        data=prior;
        pulseStatus.textContent="Refresh incomplete. Previous results kept.";
        draw();return;
      }
      data=null;
      $("#fdCount").textContent =
        "Catalogue unavailable. Check your connection and choose Refresh public index in Workspace.";
    } finally {if(epoch===generation)dialog.removeAttribute("aria-busy")}
  }
  function rememberDesk(){
    if(!dialog.open||!data?.[mode]||["Private","Matrix"].includes(mode))return;
    study.save({mode:"desk",label:"Research desk · "+mode,section:mode,term:q.value,limit,y:dialog.scrollTop,
      lens:[...dialog.querySelectorAll("#fdLens select,#fdLens input")].map(n=>n.value)});
  }
  let pause;
  dialog.addEventListener("scroll",()=>{clearTimeout(pause);pause=setTimeout(rememberDesk,180)},{passive:true});
  dialog.addEventListener("input",()=>queueMicrotask(rememberDesk));
  dialog.addEventListener("click",()=>queueMicrotask(rememberDesk));
  addEventListener("pagehide",rememberDesk);
  addEventListener("study-filter",()=>{if(dialog.open && data?.[mode])draw()});
  window.resumeDesk=async s=>{
    await open();
    if(!data||!Object.hasOwn(data,s.section)||["Private","Matrix"].includes(s.section))return;
    select(s.section); q.value=s.term;limit=Math.min(2500,s.limit);
    dialog.querySelectorAll("#fdLens select,#fdLens input").forEach((n,i)=>n.value=s.lens[i]||"");
    draw();dialog.scrollTop=s.y;
  };
  launch.onclick = () => open();
  window.cctcAfterOpening(() => {
    if (["#field","#field/alerts"].includes(location.hash)) open();
  });
})();
